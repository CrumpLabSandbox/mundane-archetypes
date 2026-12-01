// props/street.js — see dev/STUDIO.md §3 and the header of js/props.js.
// Street furniture, small vehicles, transit odds, parks and beaches, sport, weather.
// Units: a standing adult is 100 tall. Origin bottom-centre, y negative upward.
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, mix, el, sw } from '../ink.js';

// ---- helpers ------------------------------------------------------------
const ln = (x1, y1, x2, y2, w = 0.8, stroke, op, dash) => line(x1, y1, x2, y2, { sw: w, stroke, op, dash });
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rot = (deg, cx, cy, inner) => `<g transform="rotate(${deg} ${cx} ${cy})">${inner}</g>`;
const mv = (dx, dy, inner) => `<g transform="translate(${dx} ${dy})">${inner}</g>`;
const flipX = inner => `<g transform="scale(-1 1)">${inner}</g>`;
const arc = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [+(cx + rx * Math.cos(a)).toFixed(2), +(cy + ry * Math.sin(a)).toFixed(2)];
});
// regular polygon (nuts, bolts, stop signs)
const ngon = (cx, cy, r, n, fill, o = {}, a0 = -90) => poly(Array.from({ length: n }, (_, i) => {
  const a = (a0 + i * 360 / n) * Math.PI / 180;
  return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)];
}), fill, o);
// a ring whose thickness t is in prop units (tyres, hoops), inked both sides
const ring = (cx, cy, r, t, col, rx) => {
  const ry = r, rxx = rx ?? r;
  const shape = (strokeW, stroke) => el('ellipse', { cx, cy, rx: rxx, ry, fill: 'none', stroke, 'stroke-width': strokeW });
  return shape(t + sw(3.2), INK) + shape(t, col);
};
// a spoked wheel: tyre, rim, spokes, hub
const wheel = (cx, cy, r, o = {}) => {
  const t = o.tyre ?? Math.max(1, r * 0.14), n = o.spokes ?? 0;
  let s = ring(cx, cy, r - t / 2, t, o.col || P.dark);
  if (n) s += rep(n, i => { const a = i * Math.PI / n; return ln(cx + (r - t) * Math.cos(a), cy + (r - t) * Math.sin(a), cx - (r - t) * Math.cos(a), cy - (r - t) * Math.sin(a), 0.4); });
  if (o.disc) s = circle(cx, cy, r, o.col || P.dark) + circle(cx, cy, r * 0.55, o.disc, { sw: 0.9 });
  return s + circle(cx, cy, o.hub ?? Math.max(0.6, r * 0.14), o.hubC || P.steel, { sw: 0.8 });
};
// a sign post: steel pipe from the ground to top
const post = (top, w = 2.4, col = P.steel, x = 0) => rect(x - w / 2, top, w, -top, col, { sw: 1.2 }) + ln(x - w / 4, top + 2, x - w / 4, -2, 0.5, P.white, 0.5);
// straight lines u = v + k across a quad [bl, br, tr, tl] (mesh, hatching)
const quadPt = (q, u, v) => {
  const [bl, br, tr, tl] = q, b = [bl[0] + (br[0] - bl[0]) * u, bl[1] + (br[1] - bl[1]) * u], t = [tl[0] + (tr[0] - tl[0]) * u, tl[1] + (tr[1] - tl[1]) * u];
  return [+(b[0] + (t[0] - b[0]) * v).toFixed(2), +(b[1] + (t[1] - b[1]) * v).toFixed(2)];
};
const mesh = (q, n, w = 0.5, stroke, op) => {
  let s = '';
  for (let k = -n; k <= n; k++) for (const d of [1, -1]) {
    // u = d*v + k/n, clipped to 0..1
    const pts = [];
    for (let i = 0; i <= 12; i++) { const v = i / 12, u = (d > 0 ? v : 1 - v) + k / n; if (u >= -1e-6 && u <= 1 + 1e-6) pts.push(quadPt(q, u, v)); }
    if (pts.length > 1) s += path('M' + pts.map(p => p.join(' ')).join('L'), 'none', { sw: w, stroke, op });
  }
  return s;
};
// horizontal stripes on a trapezoid from y0 (bottom) to y1 (top), half-widths hw0, hw1
const band = (y0, y1, hw0, hw1, ya, yb, fill, o = {}) => {
  const hw = y => hw0 + (hw1 - hw0) * (y - y0) / (y1 - y0);
  return poly([[-hw(ya), ya], [hw(ya), ya], [hw(yb), yb], [-hw(yb), yb]], fill, o);
};
const bloomR = (x, y, col, r = 2) => circle(x, y, r, col, { sw: 0.8 }) + path(`M${x - r * 0.5} ${y}Q${x} ${y - r * 0.7} ${x + r * 0.5} ${y}Q${x} ${y + r * 0.4} ${x - r * 0.2} ${y - r * 0.1}`, 'none', { sw: 0.5, op: 0.6 });
// a diamond-frame bicycle facing right: rear hub at x=-30, front at x=32, wheel radius r
// o: { tyre, step: step-through frame, extras drawn between wheels and frame }
const bike = (c, o = {}) => {
  const r = o.r || 20.5, y = -r, R = [-30, y], F = [32, y], BB = [0, -17], ST = [-8, -45], HT = [24, -48], HB = [26, -40], SP = [-10, -52];
  const tube = (a, b, w = 1.5) => capsule([a, b], w, c);
  const tyre = o.tyre || Math.max(1.6, r * 0.09);
  return wheel(R[0], R[1], r, { spokes: 9, tyre }) + wheel(F[0], F[1], r, { spokes: 9, tyre })
    + (o.back || '')
    + tube(BB, R, 1.2) + tube(ST, R, 1.1) + tube(BB, ST) + (o.step ? tube([2, -18], [22, -40.6], 1.8) : tube(ST, [24, -45.6]) + tube(BB, HB, 1.7))
    + tube(HB, F, 1.3) + tube(HB, HT, 2) + capsule([ST, SP], 1, P.steel)
    + path(`M${SP[0] - 6} ${SP[1] - 1}Q${SP[0] - 6} ${SP[1] - 3.4} ${SP[0] - 2} ${SP[1] - 3}L${SP[0] + 4} ${SP[1] - 1.8}Q${SP[0] + 4.4} ${SP[1] - 0.4} ${SP[0] + 2} ${SP[1]}L${SP[0] - 4} ${SP[1]}Z`, P.dark, { sw: 1 })
    + capsule([HT, [25, -54], [19, -56]], 1, P.steel) + capsule([[19, -56], [16.6, -56.2]], 1.8, P.dark)
    + circle(BB[0], BB[1], 4.4, P.steel, { sw: 0.9 }) + circle(BB[0], BB[1], 3.2, 'none', { sw: 0.5, dash: '0.5 0.5' })
    + path(`M${BB[0]} ${BB[1] - 4.4}L${R[0]} ${R[1] - 2.2}M${BB[0]} ${BB[1] + 4.4}L${R[0]} ${R[1] + 2.2}`, 'none', { sw: 0.5, dash: '0.6 0.4' }) + circle(R[0], R[1], 2.2, P.steel, { sw: 0.7 })
    + capsule([BB, [4, -10]], 0.9, P.dark) + rect(2.4, -10.6, 4, 1.4, P.dark, { sw: 0.6, rx: 0.4 })
    + (o.front || '');
};
const legs = (xs, top, w = 1.2, col = P.dark) => xs.map(x => capsule([[x, top], [x, -0.6]], w, col)).join('');
// a rectangular wire grid across a quad: nu verticals, nv horizontals
const grid = (q, nu, nv, w = 0.5, stroke, op) => rep(nu - 1, i => { const u = (i + 1) / nu; return path(`M${quadPt(q, u, 0).join(' ')}L${quadPt(q, u, 1).join(' ')}`, 'none', { sw: w, stroke, op }); })
  + rep(nv - 1, i => { const v = (i + 1) / nv; return path(`M${quadPt(q, 0, v).join(' ')}L${quadPt(q, 1, v).join(' ')}`, 'none', { sw: w, stroke, op }); });
// a striped market umbrella canopy, apex at (cx, top), rim at top + h, half-width rw
const canopy = (cx, top, rw, h, cols, n = 8) => {
  const xs = Array.from({ length: n + 1 }, (_, i) => cx - rw + i * 2 * rw / n), ry = top + h;
  return rep(n, i => {
    const a = xs[i], b = xs[i + 1], ca = cx + (a - cx) * 0.55, cb = cx + (b - cx) * 0.55;
    return path(`M${cx} ${top}Q${ca} ${top + h * 0.12} ${a} ${ry}Q${(a + b) / 2} ${ry - h * 0.16} ${b} ${ry}Q${cb} ${top + h * 0.12} ${cx} ${top}Z`, cols[i % cols.length], { sw: 1 });
  }) + circle(cx, top - 0.8, 1.2, P.steel, { sw: 0.7 });
};
// a pile of round fruit in rows (x centre, base y, row count, radius, colour)
const fruitPile = (x, y, rows, r, col, leaf) => {
  let s = '';
  for (let j = 0; j < rows; j++) for (let i = 0; i < rows - j; i++) {
    const fx = x + (i - (rows - j - 1) / 2) * r * 2, fy = y - r - j * r * 1.7;
    s += circle(fx, fy, r, col, { sw: 0.8 }) + (leaf ? ln(fx, fy - r, fx + 0.4, fy - r - 0.8, 0.5, P.woodDark) : circle(fx - r * 0.35, fy - r * 0.35, r * 0.22, P.white, { sw: 0, op: 0.5 }));
  }
  return s;
};

export default {
  // ======================================================================
  // ---- street furniture -------------------------------------------------
  'fire-hydrant': {
    w: 34, h: 45, grip: [0, -40], ground: true, label: 'Fire hydrant',
    draw: (o = {}) => {
      const c = o.color || P.red, dk = mix(c, INK, 0.22), lt = mix(c, P.white, 0.25);
      const noz = x => rect(x - 3.5, -25.5, 7, 7.4, c, { rx: 1 }) + rect(x + Math.sign(x) * 3.2 - 1.3, -26.8, 2.6, 10, dk, { rx: 0.6 })
        + ngon(x + Math.sign(x) * 3.2, -21.8, 1.2, 5, dk, { sw: 0.6 });
      return rect(-12, -3, 24, 3, dk, { rx: 0.8 }) + rep(4, i => circle(-9.5 + i * 6.33, -1.5, 0.5, P.steel, { sw: 0.4 }))
        + noz(-12) + noz(12)
        + path('M-15 -18Q-14 -11 -8 -12M15 -18Q14 -11 8 -12', 'none', { sw: 0.8, dash: '0.7 0.6' })
        + rect(-7.6, -32, 15.2, 28, c) + rect(-9.6, -7.4, 19.2, 4.4, c, { rx: 0.8 })
        + ln(-5, -29.5, -5, -9, 1.4, P.white, 0.45)
        + circle(0, -19, 5, c) + circle(0, -19, 3.6, dk, { sw: 0.9 }) + ngon(0, -19, 2.2, 5, c, { sw: 0.8 })
        + rect(-9.8, -34.4, 19.6, 3.2, lt, { rx: 0.8 }) + rep(5, i => circle(-7.6 + i * 3.8, -32.8, 0.45, P.steel, { sw: 0.3 }))
        + path('M-8.2 -34.4Q-8.2 -42.6 0 -43Q8.2 -42.6 8.2 -34.4Z', c) + path('M-5 -37Q-4.4 -40.6 -1 -41.4', 'none', { sw: 1, stroke: P.white, op: 0.45 })
        + rect(-1.3, -44.4, 2.6, 1.8, dk, { sw: 0.8 }) + ngon(0, -44.6, 1.8, 5, dk, { sw: 0.8 });
    },
  },
  standpipe: {
    w: 30, h: 26, grip: [0, -20], ground: true, label: 'Sidewalk standpipe',
    draw: (o = {}) => {
      const c = o.color || P.steel, cap = P.red;
      const outlet = d => rot(d * 38, 0, -14, rect(-2.6, -26, 5.2, 12, c, { rx: 0.6 }) + rect(-3.6, -28.4, 7.2, 3, cap, { rx: 0.7 })
        + ngon(0, -29, 1.4, 6, cap, { sw: 0.7 }) + ln(-2.4, -27, 2.4, -27, 0.4, P.white, 0.6));
      return ellipse(0, -1, 9, 1.8, P.concrete, { sw: 1 }) + rect(-4, -12, 8, 11.5, c) + rect(-5, -4, 10, 2, c, { rx: 0.5 })
        + outlet(-1) + outlet(1) + circle(0, -14, 5.4, c) + circle(0, -14, 3, mix(c, INK, 0.15), { sw: 0.7 })
        + ln(-2.5, -11, -2.5, -2, 0.8, P.white, 0.5) + rect(-4.6, -9.6, 9.2, 2.6, P.white, { sw: 0.6, rx: 0.3 })
        + text(0, -7.75, 'STANDPIPE', { size: 1.25, weight: 'bold' })
        + path('M-11 -26Q-13 -18 -6 -16', 'none', { sw: 0.7, dash: '0.6 0.5' });
    },
  },
  'corner-trash-basket': {
    w: 30, h: 46, grip: [0, -44], ground: true, label: 'Corner trash basket',
    draw: (o = {}) => {
      const c = o.color || P.green, dk = mix(c, INK, 0.35);
      const q = [[-11, -1], [11, -1], [14, -42], [-14, -42]];
      return poly([[-13.4, -42], [-10, -44.6], [-6, -42.6], [-2, -45.6], [3, -42.8], [8, -45], [13.4, -42]], P.dark, { sw: 1 })
        + poly(q, mix(P.dark, c, 0.25)) + mesh(q, 7, 0.9, c) + poly(q, 'none')
        + rect(-14.6, -43.4, 29.2, 2.6, c, { rx: 1 }) + band(-1, -42, 11, 14, -22, -24, c, { sw: 1 }) + band(-1, -42, 11, 14, -2, -4.4, c, { sw: 1 })
        + rect(-11.5, -1.4, 23, 1.4, dk, { rx: 0.5 }) + ellipse(-4, -40, 2, 1, P.white, { sw: 0.6 }) + rect(3, -44.8, 3, 3.2, P.red, { sw: 0.6, rx: 0.4 })
        + rect(-5, -16.6, 10, 4.4, P.white, { sw: 0.7, rx: 0.3 }) + text(0, -13.7, 'LITTER', { size: 2.2, weight: 'bold', fill: c });
    },
  },
  'recycling-bin': {
    w: 26, h: 48, grip: [0, -46], ground: true, label: 'Public recycling bin',
    draw: (o = {}) => {
      const c = o.color || P.blue, dk = mix(c, INK, 0.3), lt = mix(c, P.white, 0.2);
      const arrow = a => rot(a, 0, -21, path('M-1.4 -25.4L2.4 -25.4L3.6 -23.6L4.6 -24.2L3.6 -21.2L0.8 -22.6L1.8 -23L1 -24L-0.6 -24Z', P.white, { sw: 0.5 }));
      return rect(-11, -40, 22, 40, c, { rx: 1.2 }) + ln(-7.6, -37, -7.6, -3, 1.4, P.white, 0.35)
        + rep(5, i => ln(-11, -32 + i * 7, 11, -32 + i * 7, 0.4, undefined, 0.25))
        + rect(-11, -2, 22, 2, dk, { rx: 0.5 }) + path('M-12 -40Q-12 -47.6 0 -47.6Q12 -47.6 12 -40Z', lt)
        + rect(-12.4, -41.2, 24.8, 2.2, dk, { rx: 1 }) + ellipse(0, -44.2, 5, 1.8, INK, { sw: 0.9 })
        + circle(0, -21, 6.6, mix(c, P.white, 0.15), { sw: 0.8 }) + arrow(0) + arrow(120) + arrow(240)
        + rect(-8, -11.6, 16, 4.2, P.white, { sw: 0.7, rx: 0.4 }) + text(0, -8.6, 'BOTTLES · CANS', { size: 1.8, weight: 'bold', fill: dk });
    },
  },
  mailbox: {
    w: 30, h: 72, grip: [0, -60], ground: true, label: 'Mailbox',
    draw: (o = {}) => {
      const c = o.color || P.navy, dk = mix(c, INK, 0.3), lt = mix(c, P.white, 0.18);
      return legs([-11, 11], -14, 1.8, dk) + rect(-12.4, -0.8, 4, 0.8, dk, { sw: 0.7 }) + rect(8.4, -0.8, 4, 0.8, dk, { sw: 0.7 })
        + path('M-13 -14L-13 -56Q-13 -71 0 -71Q13 -71 13 -56L13 -14Z', c) + path('M-10 -58Q-9.6 -68 -1 -68.6', 'none', { sw: 1.2, stroke: P.white, op: 0.3 })
        + rect(-13.6, -16, 27.2, 2.4, dk, { rx: 0.8 })
        + rect(-11, -63, 22, 10, lt, { rx: 1 }) + rect(-9, -58, 18, 1.8, INK, { sw: 0, rx: 0.6 }) + rect(-5, -62, 10, 2, mix(c, P.steel, 0.5), { sw: 0.8, rx: 0.8 })
        + rect(-8.6, -46, 17.2, 7.4, P.white, { sw: 0.8, rx: 0.4 }) + text(0, -40.8, 'MAIL', { size: 5, fill: c, ls: 0.3 })
        + rect(-8, -34, 16, 5, P.white, { sw: 0.6, rx: 0.3 }) + rep(3, i => ln(-6.6, -32.6 + i * 1.2, 6.6 - (i % 2) * 3, -32.6 + i * 1.2, 0.4))
        + rect(-11, -26, 22, 8, lt, { sw: 0.8, rx: 0.6 }) + rect(-1.4, -24.4, 2.8, 2.2, P.steel, { sw: 0.6, rx: 0.3 })
        + ln(13, -52, 13, -20, 0.6, P.white, 0.2);
    },
  },
  'newspaper-box': {
    w: 22, h: 54, grip: [0, -50], ground: true, label: 'Coin newspaper box',
    draw: (o = {}) => {
      const c = o.color || P.yellow, dk = mix(c, INK, 0.3), np = mix(P.white, P.gray, 0.2);
      return rect(-3, -22, 6, 21, P.dark, { sw: 1.2 }) + rect(-8, -1.6, 16, 1.6, P.dark, { rx: 0.4 })
        + rect(-10.5, -50, 21, 28, c, { rx: 1 }) + rect(-11, -53.6, 22, 4, dk, { rx: 1 })
        + rect(-8.4, -46.6, 16.8, 14.6, mix(P.sky, P.white, 0.5), { sw: 1 })
        + rect(-6.6, -45, 13.2, 13, np, { sw: 0.7 }) + text(0, -42.4, 'DAILY NEWS', { size: 2, weight: 'bold' }) + ln(-6, -41.4, 6, -41.4, 0.5)
        + rect(-6, -40.6, 5.4, 5.6, P.gray, { sw: 0.5 }) + rep(5, i => ln(0.2, -40.2 + i * 1.1, 6, -40.2 + i * 1.1, 0.4))
        + ln(-7.6, -46, -2, -38, 1.2, P.white, 0.55) + rect(-8.4, -30.4, 16.8, 2.8, dk, { sw: 0.8, rx: 1.4 })
        + rect(4, -49, 4, 2.2, P.steel, { sw: 0.6, rx: 0.3 }) + ln(5, -48.1, 7, -48.1, 0.6) + text(-3, -47.3, '$2.50', { size: 1.6, weight: 'bold' })
        + rect(-6, -26.6, 12, 3.6, P.white, { sw: 0.6, rx: 0.3 }) + text(0, -24.2, 'NEWS', { size: 2.4, weight: 'bold', fill: dk });
    },
  },
  'free-paper-rack': {
    w: 24, h: 52, grip: [0, -48], ground: true, label: 'Free-paper rack',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      const papers = (y, col, title) => rot(-4, 0, y, rect(-8.6, y - 9.4, 17.2, 9.4, mix(P.white, P.gray, 0.2), { sw: 0.8 })
        + rect(-8.6, y - 9.4, 17.2, 2.6, col, { sw: 0.6 }) + text(0, y - 7.4, title, { size: 2, weight: 'bold', fill: P.white })
        + rect(-7.6, y - 5.8, 6, 4, P.gray, { sw: 0.5 }) + rep(3, i => ln(-0.6, y - 5.2 + i * 1.3, 7.4, y - 5.2 + i * 1.3, 0.4)));
      return legs([-9, 9], -46, 1, c) + rect(-11, -1.4, 22, 1.4, c, { rx: 0.5 })
        + rect(-8.6, -51, 17.2, 6.4, P.red, { sw: 1, rx: 0.4 }) + text(0, -46.6, 'FREE', { size: 4.6, weight: 'bold', fill: P.white })
        + papers(-32, P.teal, 'WEEKLY') + capsule([[-9.6, -31], [9.6, -31]], 0.6, c) + capsule([[-9.6, -35], [-9.6, -31], [9.6, -31], [9.6, -35]], 0.4, c)
        + papers(-17, P.plum, 'LISTINGS') + capsule([[-9.6, -16], [9.6, -16]], 0.6, c) + capsule([[-9.6, -20], [-9.6, -16], [9.6, -16], [9.6, -20]], 0.4, c)
        + papers(-3, P.orange, 'JOBS') + capsule([[-9.6, -2], [9.6, -2]], 0.6, c);
    },
  },
  'parking-meter': {
    w: 14, h: 75, grip: [0, -56], ground: true, label: 'Parking meter',
    draw: (o = {}) => {
      const c = o.color || P.steel, dk = mix(c, INK, 0.35);
      return post(-56, 2.6, P.dark) + rect(-2.6, -57, 5.2, 3, P.dark, { rx: 0.6 })
        + rect(-6, -70, 12, 14, c, { rx: 2 }) + path('M-5.6 -66Q-5.6 -74.6 0 -74.6Q5.6 -74.6 5.6 -66Z', c)
        + path('M-4.2 -66.4Q-4.2 -72.6 0 -72.6Q4.2 -72.6 4.2 -66.4Z', mix(P.sky, P.white, 0.55), { sw: 0.9 })
        + poly([[-3.4, -66.6], [-0.2, -70.8], [1.2, -69.6], [-1.6, -66.6]], P.red, { sw: 0.6 }) + text(1.8, -67.2, '0', { size: 1.6, weight: 'bold' })
        + ln(-3.8, -71, -1.6, -72.2, 0.7, P.white, 0.7)
        + rect(-1.6, -63.4, 3.2, 1, INK, { sw: 0, rx: 0.4 }) + circle(3.4, -60.6, 1.1, dk, { sw: 0.7 }) + ln(3.4, -61.4, 3.4, -59.8, 0.5, P.white)
        + rect(-4, -61.4, 4.4, 2.6, P.white, { sw: 0.5, rx: 0.3 }) + text(-1.8, -59.6, '1 HR', { size: 1.2, weight: 'bold' })
        + ln(-4.4, -68, -4.4, -58, 0.7, P.white, 0.4);
    },
  },
  'muni-meter': {
    w: 22, h: 86, grip: [0, -50], ground: true, label: 'Muni-meter pay station',
    draw: (o = {}) => {
      const c = o.color || P.slate, dk = mix(c, INK, 0.35), lt = mix(c, P.white, 0.2);
      return post(-40, 3.4, P.dark) + rect(-5, -2, 10, 2, P.dark, { rx: 0.5 })
        + poly([[-10, -80], [10, -80], [11, -84], [-11, -84]], mix(P.navy, P.sky, 0.3)) + rep(4, i => ln(-8 + i * 5.4, -80, -8.6 + i * 5.8, -84, 0.4, P.white, 0.6))
        + rect(-0.8, -80, 1.6, 2, P.dark, { sw: 0.6 })
        + rect(-9, -78, 18, 40, c, { rx: 1.2 }) + rect(-9, -78, 18, 7, P.navy, { rx: 1.2 })
        + circle(-5, -74.5, 2.4, P.white, { sw: 0.7 }) + text(-5, -73.4, 'P', { size: 3.2, weight: 'bold', fill: P.navy })
        + text(2.4, -73.6, 'PAY HERE', { size: 2, weight: 'bold', fill: P.white })
        + rect(-6.6, -69, 13.2, 7.4, INK, { rx: 0.5, sw: 1 }) + rect(-5.8, -68.2, 11.6, 5.8, P.sea, { sw: 0 })
        + text(0, -65.8, '1:00 HR', { size: 1.8, fill: INK }) + text(0, -63.6, '$4.50', { size: 1.6, fill: INK })
        + rep(12, i => rect(-5.4 + (i % 3) * 2.2, -59.6 + Math.floor(i / 3) * 2.1, 1.6, 1.5, lt, { sw: 0.4, rx: 0.3 }))
        + rect(2.2, -59.8, 4.2, 2.8, P.dark, { sw: 0.6, rx: 0.3 }) + ln(2.8, -58.4, 5.8, -58.4, 0.5, P.white)
        + rect(2.6, -55.2, 3.4, 1, INK, { sw: 0, rx: 0.4 }) + rect(-4.6, -48.4, 9.2, 4.4, dk, { sw: 0.8, rx: 0.4 }) + ln(-3.4, -46.2, 3.4, -46.2, 0.6, P.white)
        + text(0, -41.2, 'RECEIPT', { size: 1.3, fill: P.white });
    },
  },
  'bike-rack': {
    w: 34, h: 52, grip: [0, -50], ground: true, label: 'Hoop bike rack',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return capsule([[0, -18], [0, -0.5]], 2.4, c) + rect(-4, -1.2, 8, 1.2, c, { sw: 0.8 }) + ring(0, -34, 15.4, 2.2, c)
        + path('M-11.4 -42Q-6 -48 2 -48.6', 'none', { sw: 0.7, stroke: P.white, op: 0.45 });
    },
  },
  bench: {
    w: 100, h: 46, grip: [0, -26], ground: true, label: 'Park bench',
    draw: (o = {}) => {
      const c = o.color || P.green, iron = P.dark, W = P.wood, D = P.woodDark;
      const end = x => capsule([[x, -0.6], [x, -26], [x - 0.6, -44]], 2.2, iron) + capsule([[x - 0.4, -27.6], [x + Math.sign(x) * 3, -28.4], [x + Math.sign(x) * 3.6, -31], [x + Math.sign(x) * 2, -32]], 1.4, iron)
        + rect(x - 2.4, -1.4, 4.8, 1.4, iron, { sw: 0.8 });
      return end(-45) + end(45) + capsule([[-20, -0.6], [-20, -25]], 1.6, iron) + capsule([[20, -0.6], [20, -25]], 1.6, iron)
        + rep(4, i => rect(-48, -45 + i * 4.2, 96, 3, i % 2 ? c : mix(c, P.white, 0.1), { rx: 0.5 }))
        + poly([[-48, -26], [48, -26], [46, -29.6], [-46, -29.6]], mix(W, P.white, 0.15)) + rep(3, i => ln(-46.6 + i * 0.4, -28.8 + i * 0.0, 46.6, -28.8 + i * 0, 0.4, undefined, 0.35))
        + ln(-47, -27.8, 47, -27.8, 0.5, undefined, 0.4) + rect(-48.6, -26, 97.2, 3, W, { rx: 0.6 }) + ln(-46, -24.6, 46, -24.6, 0.4, D, 0.5)
        + [-44, -16, 16, 44].map(x => circle(x, -24.5, 0.5, P.steel, { sw: 0.4 })).join('')
        + rect(-1.4, -42, 2.8, 4, P.cream, { sw: 0.6, rx: 0.3 }) + ln(-0.8, -40.8, 0.8, -40.8, 0.4) + ln(-0.8, -39.6, 0.8, -39.6, 0.4);
    },
  },
  'street-sign': {
    w: 46, h: 172, grip: [0, -90], ground: true, label: 'Street sign on pole',
    draw: (o = {}) => {
      const c = o.color || P.green, t = o.text || 'W 4 ST', t2 = o.text2 || '6 AV';
      return post(-160, 3, P.slate) + rect(-3, -2.4, 6, 2.4, P.slate, { sw: 1, rx: 0.4 }) + rect(-2.2, -32, 4.4, 2.2, P.slate, { sw: 0.8 })
        + rect(-21, -162, 42, 8.6, c, { rx: 0.8 }) + rect(-20.2, -161.2, 40.4, 7, 'none', { sw: 0.5, stroke: P.white, rx: 0.5 })
        + text(0, -155.6, t, { size: 5.8, fill: P.white, weight: 'bold' })
        + rect(-2.4, -163.6, 4.8, 12, P.slate, { sw: 1, rx: 0.4 })
        + poly([[2.4, -152], [9, -147.6], [9, -141], [2.4, -145.6]], c) + poly([[2.4, -152], [-4.2, -147.6], [-4.2, -141], [2.4, -145.6]], mix(c, INK, 0.25))
        + text(5.6, -145.5, t2, { size: 3.4, fill: P.white, weight: 'bold', rot: 34 }) + text(-1, -145.5, t2, { size: 3.4, fill: P.white, weight: 'bold', rot: -34 })
        + circle(0, -166, 2.4, P.slate, { sw: 1 }) + circle(0, -169.4, 1.2, P.slate, { sw: 0.8 });
    },
  },
  'one-way-sign': {
    w: 46, h: 150, grip: [0, -90], ground: true, label: 'One-way sign',
    draw: (o = {}) => {
      const dir = o.flip ? -1 : 1;
      return post(-144, 2.6) + rect(-2.4, -2, 4.8, 2, P.steel, { sw: 0.8 })
        + rect(-22, -145, 44, 14, INK, { rx: 0.8 }) + rect(-21, -144, 42, 12, 'none', { sw: 0.6, stroke: P.white, rx: 0.5 })
        + mv(0, 0, `<g transform="scale(${dir} 1)">` + poly([[-18, -140.6], [8, -140.6], [8, -142.6], [18.6, -138], [8, -133.4], [8, -135.4], [-18, -135.4]], P.white, { sw: 0 }) + '</g>')
        + text(-3, -136.4, 'ONE WAY', { size: 4.4, weight: 'bold' })
        + rect(-1.4, -141, 2.8, 1.4, P.steel, { sw: 0.5 }) + rect(-1.4, -134, 2.8, 1.4, P.steel, { sw: 0.5 });
    },
  },
  'no-parking-sign': {
    w: 28, h: 152, grip: [0, -90], ground: true, label: 'No-parking sign',
    draw: () => post(-140, 2.6) + rect(-2.4, -2, 4.8, 2, P.steel, { sw: 0.8 })
      + rect(-12, -152, 24, 32, P.white, { rx: 0.8 }) + rect(-11, -151, 22, 30, 'none', { sw: 0.7, stroke: P.red, rx: 0.5 })
      + text(0, -146.8, 'NO', { size: 4.6, weight: 'bold', fill: P.red }) + text(0, -142.2, 'PARKING', { size: 3.8, weight: 'bold', fill: P.red })
      + circle(0, -134.6, 5, P.white, { sw: 1.4, stroke: P.red }) + text(0, -132.4, 'P', { size: 7, weight: 'bold' }) + ln(-3.5, -138.1, 3.5, -131.1, 1.4, P.red)
      + text(0, -126.4, '8AM-6PM', { size: 2.8, weight: 'bold', fill: P.red })
      + path('M-9 -123.4H-3M-7.6 -124.6L-9 -123.4L-7.6 -122.2M3 -123.4H9M7.6 -124.6L9 -123.4L7.6 -122.2', 'none', { sw: 0.8, stroke: P.red }),
  },
  'bus-stop-pole': {
    w: 28, h: 162, grip: [0, -90], ground: true, label: 'Bus stop pole',
    draw: (o = {}) => {
      const c = o.color || P.blue, route = o.text || 'B63';
      const bus = (x, y) => rect(x - 4, y - 3.4, 8, 5, P.white, { sw: 0, rx: 0.8 }) + rect(x - 3.2, y - 2.6, 6.4, 1.8, c, { sw: 0 }) + circle(x - 2.2, y + 1.8, 0.9, P.white, { sw: 0 }) + circle(x + 2.2, y + 1.8, 0.9, P.white, { sw: 0 });
      return post(-150, 3, P.dark) + rect(-3, -2.4, 6, 2.4, P.dark, { sw: 1, rx: 0.4 })
        + rect(-11, -160, 22, 22, c, { rx: 1 }) + bus(0, -153) + text(0, -142.2, 'BUS STOP', { size: 3.2, weight: 'bold', fill: P.white })
        + rect(-9, -136, 18, 7, P.white, { sw: 0.8, rx: 0.4 }) + circle(-5.4, -132.5, 2.8, P.green, { sw: 0.6 }) + text(-5.4, -131.5, route[0], { size: 2.8, fill: P.white, weight: 'bold' })
        + text(2.2, -131.4, route, { size: 3.6, weight: 'bold', fill: P.navy })
        + rect(-6.4, -126, 12.8, 26, mix(P.steel, P.white, 0.3), { rx: 1 }) + rect(-4.8, -123, 9.6, 20, P.white, { sw: 0.6 })
        + rect(-4.8, -123, 9.6, 2.4, c, { sw: 0.5 }) + rep(8, i => ln(-3.8, -119 + i * 2, -0.4 - (i % 3) * 0.5, -119 + i * 2, 0.4) + ln(0.8, -119 + i * 2, 3.8, -119 + i * 2, 0.4))
        + ln(-5.4, -124, -5.4, -102, 0.7, P.white, 0.6);
    },
  },
  'phone-kiosk': {
    w: 22, h: 160, grip: [0, -90], ground: true, label: 'Street Wi-Fi kiosk',
    draw: (o = {}) => {
      const c = o.color || P.slate, dk = mix(c, INK, 0.4);
      return rect(-9, -2, 18, 2, dk, { rx: 0.5 }) + path('M-8 -2L-9.4 -158Q0 -160.6 9.4 -158L8 -2Z', c)
        + rect(-6.8, -150, 13.6, 48, P.navy, { rx: 0.8, sw: 1.2 }) + rect(-6, -149.2, 12.2, 46.4, mix(P.sky, P.navy, 0.3), { sw: 0 })
        + text(0, -138, 'FREE', { size: 4.2, fill: P.white, weight: 'bold' }) + text(0, -133, 'WI-FI', { size: 4.2, fill: P.white, weight: 'bold' })
        + path('M-3.6 -124Q0 -127.6 3.6 -124M-2.4 -122.2Q0 -124.4 2.4 -122.2', 'none', { sw: 0.9, stroke: P.white }) + circle(0, -120.4, 0.8, P.white, { sw: 0 })
        + rect(-5, -114, 10, 7, P.glow, { sw: 0.5, rx: 0.4 }) + text(0, -109.6, '72°  SUNNY', { size: 1.8 })
        + rect(-5, -92, 10, 14, INK, { rx: 0.8, sw: 1 }) + rect(-4.2, -91.2, 8.4, 12.4, P.sky, { sw: 0 }) + rep(4, i => rect(-3.4 + (i % 2) * 3.6, -89.6 + Math.floor(i / 2) * 4.4, 3, 3.4, P.white, { sw: 0, rx: 0.5, op: 0.8 }))
        + circle(-4, -72, 1.1, INK, { sw: 0.6 }) + circle(4, -72, 1.1, INK, { sw: 0.6 }) + rect(-1.6, -66, 3.2, 1.2, INK, { sw: 0, rx: 0.4 })
        + ln(-7.6, -98, -6.4, -6, 0.6, P.white, 0.35);
    },
  },
  payphone: {
    w: 30, h: 120, grip: [0, -76], ground: true, label: 'Payphone',
    draw: (o = {}) => {
      const c = o.color || P.steel, dk = mix(c, INK, 0.35);
      return post(-60, 4, P.dark) + rect(-6, -2, 12, 2, P.dark, { rx: 0.5 })
        + path('M-14 -120L14 -120L14 -112L12 -112L12 -66L-12 -66L-12 -112L-14 -112Z', mix(c, P.white, 0.2)) + rect(-14, -120, 28, 7, P.blue, { rx: 0.6 })
        + text(0, -114.8, 'PHONE', { size: 4.4, fill: P.white, weight: 'bold' })
        + rect(-8, -108, 16, 40, c, { rx: 1.2 })
        + rect(-5.6, -105, 11.2, 4, INK, { rx: 0.4, sw: 0.8 }) + text(0, -102.2, '25¢', { size: 2.4, fill: P.glow })
        + rep(12, i => rect(-3.6 + (i % 3) * 2.6, -98 + Math.floor(i / 3) * 2.6, 2, 2, P.white, { sw: 0.5, rx: 0.4 }))
        + rect(3.4, -103, 2.6, 0.8, INK, { sw: 0, rx: 0.3 }) + rect(-2, -84, 4, 3, dk, { sw: 0.6, rx: 0.4 })
        + capsule([[-9.2, -104], [-10.2, -86]], 2.4, P.dark) + rect(-11.6, -106.6, 4.4, 4, P.dark, { rx: 1.2 }) + rect(-11.8, -88.2, 4.4, 4, P.dark, { rx: 1.2 })
        + path('M-9 -84.4Q-6 -78 -3 -80Q0 -82 3 -78', 'none', { sw: 1, stroke: P.dark })
        + rect(-6, -74, 12, 5, P.dark, { sw: 0.8, rx: 0.4 });
    },
  },
  lamppost: {
    w: 46, h: 240, grip: [0, -100], ground: true, label: 'Lamppost (bishop crook)',
    draw: (o = {}) => {
      const c = o.color || P.dark, lt = mix(c, P.white, 0.15);
      return path('M-8 0L-6.4 -14L-3.6 -20L3.6 -20L6.4 -14L8 0Z', c) + rep(4, i => ln(-4.4 + i * 2.9, -2, -2.8 + i * 1.9, -18, 0.5, P.white, 0.35))
        + rect(-9, -2.4, 18, 2.4, c, { rx: 0.6 }) + rect(-4.6, -24, 9.2, 4, lt, { rx: 0.8 })
        + capsule([[0, -24], [0, -206], ...arc(10, -206, 10, 14, 180, 300, 8).slice(1), [17, -218], [20, -214]], 2.6, c)
        + capsule([[1.4, -186], [7, -196], [14, -202]], 0.9, c) + circle(10, -196, 2, 'none', { sw: 0.8 })
        + rect(-2.4, -120, 4.8, 3, lt, { sw: 0.8, rx: 0.5 }) + rect(-2.6, -60, 5.2, 3, lt, { sw: 0.8, rx: 0.5 })
        + ln(20, -214, 20, -210, 1) + poly([[17, -210], [23, -210], [24.6, -206], [15.4, -206]], c)
        + poly([[16, -206], [24, -206], [22.6, -192], [17.4, -192]], P.glow) + ln(20, -206, 20, -192, 0.5, undefined, 0.5)
        + rect(16.6, -192, 6.8, 2, c, { rx: 0.6 }) + circle(20, -189, 1, c, { sw: 0.8 })
        + rect(-6, -100, 3.2, 10, P.white, { sw: 0.6, rx: 0.3, tf: 'rotate(-3 -4.4 -95)' }) + ln(-5.4, -97, -3.4, -97, 0.4) + ln(-5.4, -95.6, -3.6, -95.6, 0.4);
    },
  },
  'tree-guard': {
    w: 66, h: 26, grip: [0, -20], ground: true, label: 'Tree guard',
    draw: (o = {}) => {
      const c = o.color || P.dark, soil = mix(P.woodDark, INK, 0.25);
      return ellipse(0, -4, 31, 4.6, soil, { sw: 1 }) + rep(9, i => circle(-24 + i * 6, -4.4 + (i % 2) * 1.4, 1.2, P.woodDark, { sw: 0.4 }))
        + [[-18, P.red], [-8, P.yellow], [6, P.plum], [17, P.orange]].map(([x, col]) => ln(x, -4, x, -10, 0.8, P.green) + ellipse(x - 1.4, -8, 1.6, 0.8, P.green, { sw: 0.4 }) + circle(x, -11.4, 1.8, col, { sw: 0.7 }) + circle(x, -11.4, 0.6, P.yellow, { sw: 0 })).join('')
        + capsule([[-32, -20], [32, -20]], 1.2, c) + capsule([[-32, -9], [32, -9]], 0.8, c)
        + rep(12, i => { const x = -30 + i * 5.45; return capsule([[x, -0.4], [x, -22]], 0.9, c) + ngon(x, -23.4, 1.2, 3, c, { sw: 0.6 }); })
        + rect(-6, -18.6, 12, 6.4, P.white, { sw: 0.7, rx: 0.4 }) + text(0, -16.2, 'CURB', { size: 2.2, weight: 'bold' }) + text(0, -13.6, 'YOUR DOG', { size: 1.8, weight: 'bold' });
    },
  },
  planter: {
    w: 50, h: 36, grip: [0, -16], ground: true, label: 'Concrete planter',
    draw: (o = {}) => {
      const c = o.color || P.concrete, dk = mix(c, INK, 0.2);
      const shrub = (x, y, r, col) => circle(x, y, r, col, { sw: 1 }) + path(`M${x - r * 0.5} ${y}Q${x} ${y - r * 0.6} ${x + r * 0.5} ${y - 0.2}`, 'none', { sw: 0.5, op: 0.5 });
      return shrub(-14, -22, 7, P.green) + shrub(12, -23, 7.6, P.green) + shrub(-2, -27, 8.4, mix(P.green, P.olive, 0.4))
        + shrub(-20, -19, 4.6, mix(P.green, P.sage, 0.3)) + shrub(20, -19, 4.6, mix(P.green, P.sage, 0.3)) + rep(5, i => circle(-12 + i * 6, -30 + (i % 2) * 5, 1.1, P.rose, { sw: 0.5 }))
        + poly([[-22, 0], [22, 0], [24, -18], [-24, -18]], c) + rect(-25, -20.4, 50, 3, mix(c, P.white, 0.2), { rx: 0.5 })
        + ln(-20, -15.4, 20, -15.4, 0.5, undefined, 0.3) + rect(-22.4, -1.4, 44.8, 1.4, dk, { sw: 0.6 })
        + rep(7, i => circle(-18 + i * 6.2, -9 + ((i * 7) % 5) - 2, 0.35, dk, { sw: 0 })) + path('M8 -12L10 -9L9 -6', 'none', { sw: 0.5, op: 0.5 });
    },
  },
  'sandwich-board': {
    w: 30, h: 46, grip: [0, -44], ground: true, label: 'Sandwich-board sign',
    draw: (o = {}) => {
      const c = o.color || P.red, W = P.wood;
      return capsule([[-11, -0.4], [-8, -44]], 1.2, P.woodDark) + capsule([[11, -0.4], [8, -44]], 1.2, P.woodDark)
        + poly([[-13, 0], [13, 0], [9.6, -44], [-9.6, -44]], W) + poly([[-11.4, -2.2], [11.4, -2.2], [8.6, -41.6], [-8.6, -41.6]], P.cream, { sw: 0.9 })
        + text(0, -34.6, 'OPEN', { size: 7, weight: 'bold', fill: c }) + ln(-7.4, -32, 7.4, -32, 0.8, c)
        + text(0, -27, 'HOT COFFEE', { size: 3, weight: 'bold' }) + text(0, -23, 'EGG & CHEESE', { size: 3, weight: 'bold' })
        + text(0, -19, 'BAGELS', { size: 3, weight: 'bold' })
        + poly([[-6, -11.4], [3, -11.4], [3, -14], [7.4, -9.6], [3, -5.2], [3, -7.8], [-6, -7.8]], c, { sw: 0.9 })
        + circle(0, -42.6, 0.6, P.steel, { sw: 0.4 });
    },
  },
  'chalkboard-menu': {
    w: 28, h: 50, grip: [0, -48], ground: true, label: 'A-frame chalkboard menu',
    draw: () => {
      const ch = P.white;
      return capsule([[-11, -0.4], [-10, -48]], 1.4, P.wood) + capsule([[11, -0.4], [10, -48]], 1.4, P.wood)
        + capsule([[-10, -48.4], [10, -48.4]], 1.4, P.wood) + capsule([[-10.6, -16], [10.6, -16]], 1.2, P.wood)
        + rect(-9.4, -46.8, 18.8, 29.6, mix(INK, P.green, 0.15), { sw: 1 })
        + text(0, -41.6, 'Today', { size: 3.6, fill: ch, font: "'Patrick Hand',cursive" }) + path('M-5 -40.4Q0 -39.4 5 -40.6', 'none', { sw: 0.5, stroke: ch })
        + rep(5, i => text(-7.6, -36.4 + i * 3.4, ['soup', 'panini', 'latte', 'iced tea', 'cookie'][i], { size: 2.2, fill: ch, anchor: 'start', font: "'Patrick Hand',cursive" })
          + text(7.6, -36.4 + i * 3.4, ['4', '9', '5', '3', '2'][i], { size: 2.2, fill: P.yellow, anchor: 'end', font: "'Patrick Hand',cursive" }))
        + path('M-6 -20.4L-5.4 -18.4L-2.6 -18.4L-2 -20.4Z', 'none', { sw: 0.5, stroke: ch }) + path('M-2.2 -20Q-1 -20 -1.4 -19', 'none', { sw: 0.5, stroke: ch })
        + path('M3 -21Q4.2 -22.6 6 -21.4', 'none', { sw: 0.5, stroke: P.rose }) + ln(-9.4, -17.6, 9.4, -17.6, 0.6, P.wood)
        + ln(-1.6, -20, 1.6, -20, 0.9, P.white, 0.8);
    },
  },
  'police-barricade': {
    w: 110, h: 44, grip: [-40, -40], ground: true, label: 'Police sawhorse barricade',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      const horse = x => capsule([[x - 6, -0.6], [x, -36]], 1.8, c) + capsule([[x + 6, -0.6], [x, -36]], 1.8, mix(c, INK, 0.2))
        + capsule([[x - 4, -12], [x + 4, -12]], 1, c) + rect(x - 3, -40, 6, 4.4, mix(c, INK, 0.3), { sw: 0.8 });
      return horse(-42) + horse(42) + rect(-54, -44, 108, 9, c, { rx: 0.6 }) + ln(-53, -42.6, 53, -42.6, 0.5, P.white, 0.5)
        + text(0, -37.4, 'POLICE LINE  DO NOT CROSS', { size: 5.4, fill: P.white, weight: 'bold', ls: 0.3 })
        + [-48, 48].map(x => circle(x, -39.5, 0.8, P.steel, { sw: 0.5 })).join('');
    },
  },
  'steel-barricade': {
    w: 100, h: 46, grip: [-40, -42], ground: true, label: 'Steel crowd barricade',
    draw: (o = {}) => {
      const c = o.color || P.steel, dk = mix(c, INK, 0.3);
      const foot = x => capsule([[x - 7, -0.8], [x, -6], [x + 7, -0.8]], 1.6, dk);
      return foot(-44) + foot(44) + capsule([[-44, -2], [-44, -44], [44, -44], [44, -2]], 1.8, c) + capsule([[-44, -8], [44, -8]], 1.6, c)
        + rep(17, i => capsule([[-39 + i * 4.875, -8.5], [-39 + i * 4.875, -43.5]], 0.7, c))
        + capsule([[-48, -38], [-44, -38]], 1.2, dk) + capsule([[44, -18], [48.6, -18]], 1.2, dk)
        + ln(-42.6, -43.6, 40, -43.6, 0.5, P.white, 0.5);
    },
  },
  'traffic-cone': {
    w: 18, h: 27, grip: [0, -25], ground: true, label: 'Traffic cone',
    draw: (o = {}) => {
      const c = o.color || P.orange, dk = mix(c, INK, 0.3);
      return poly([[-9, 0], [9, 0], [9, -2.2], [-9, -2.2]], mix(INK, P.dark, 0.5)) + poly([[-6.4, -2.2], [6.4, -2.2], [1.6, -26], [-1.6, -26]], c)
        + band(-2.2, -26, 6.4, 1.6, -13, -17.6, P.white, { sw: 0.7 }) + band(-2.2, -26, 6.4, 1.6, -7, -10, P.white, { sw: 0.7 })
        + ellipse(0, -26, 1.6, 0.5, dk, { sw: 0.7 }) + ln(-4, -4, -0.8, -23, 0.9, P.white, 0.4) + ln(-9, -1.1, 9, -1.1, 0.4, P.gray, 0.6);
    },
  },
  'construction-barrel': {
    w: 26, h: 54, grip: [0, -50], ground: true, label: 'Construction barrel',
    draw: (o = {}) => {
      const c = o.color || P.orange;
      return rect(-12.6, -4, 25.2, 4, INK, { rx: 1 }) + ln(-11, -2, 11, -2, 0.5, P.gray, 0.6)
        + path('M-11 -4L-11.6 -44Q-11.6 -48 0 -48Q11.6 -48 11.6 -44L11 -4Z', c)
        + rep(4, i => rect(-11.4, -40 + i * 9, 22.8, 4.4, i % 2 ? P.white : P.white, { sw: 0.8 }))
        + rep(5, i => path(`M-11.3 ${-44.2 + i * 9}Q0 ${-42.6 + i * 9} 11.3 ${-44.2 + i * 9}`, 'none', { sw: 0.5, op: 0.4 }))
        + ln(-8, -46, -8, -5, 1, P.white, 0.3) + ellipse(0, -48, 6.4, 1.4, mix(c, INK, 0.25), { sw: 0.8 })
        + rect(-1.2, -50.6, 2.4, 2.6, P.dark, { sw: 0.6 }) + rect(-3, -54, 6, 3.6, P.yellow, { rx: 1.4, sw: 0.9 }) + circle(0, -52.2, 1, P.glow, { sw: 0.5 });
    },
  },
  'jersey-barrier': {
    w: 104, h: 38, grip: [0, -34], ground: true, label: 'Jersey barrier',
    draw: (o = {}) => {
      const c = o.color || P.concrete, dk = mix(c, INK, 0.18), lt = mix(c, P.white, 0.3);
      const pj = (x, y, z) => [+(x + z * 0.5).toFixed(2), +(y - z * 0.35).toFixed(2)];
      const prof = [[0, 0], [-6, 0], [-12, 3], [-32, 9], [-32, 15], [-12, 21], [-6, 24], [0, 24]];
      const face = (a, b, fill) => poly([pj(-52, a[0], a[1]), pj(40, a[0], a[1]), pj(40, b[0], b[1]), pj(-52, b[0], b[1])], fill);
      return face(prof[0], prof[1], dk) + face(prof[1], prof[2], c) + face(prof[2], prof[3], lt) + face(prof[3], prof[4], mix(lt, P.white, 0.3))
        + poly(prof.map(([y, z]) => pj(40, y, z)), mix(c, INK, 0.3))
        + rect(-36, -4.6, 8, 3, INK, { sw: 0.6, rx: 0.4 }) + rect(14, -4.6, 8, 3, INK, { sw: 0.6, rx: 0.4 })
        + path('M-28 -22Q-22 -28 -16 -22Q-10 -17 -4 -24', 'none', { sw: 1.2, stroke: P.plum }) + path('M-24 -18Q-18 -15 -10 -19', 'none', { sw: 0.8, stroke: P.plum })
        + path('M8 -16L13 -30M24 -24L27 -15', 'none', { sw: 0.5, op: 0.4 });
    },
  },
  'fire-escape-ladder': {
    w: 24, h: 92, grip: [-9, -60], ground: true, label: 'Fire-escape ladder (drop section)',
    draw: (o = {}) => {
      const c = o.color || P.dark, rust = P.rust;
      return rep(12, i => { const y = -6 - i * 7.4; return capsule([[-9, y], [9, y]], 1, c) + ln(-8, y - 0.2, 8, y - 0.2, 0.4, P.gray, 0.5); })
        + capsule([[-9, -0.5], [-9, -88]], 1.8, c) + capsule([[9, -0.5], [9, -88]], 1.8, c)
        + capsule([[-9, -88], [-9, -91], [-12, -91], [-12, -88.4]], 1.2, c) + capsule([[9, -88], [9, -91], [12, -91], [12, -88.4]], 1.2, c)
        + ellipse(-9, -40, 1, 2, rust, { sw: 0, op: 0.8 }) + ellipse(9, -64, 1, 2.6, rust, { sw: 0, op: 0.8 }) + ellipse(2, -50.6, 1.6, 0.5, rust, { sw: 0, op: 0.8 })
        + rect(-11, -1.2, 4, 1.2, c, { sw: 0.6 }) + rect(7, -1.2, 4, 1.2, c, { sw: 0.6 });
    },
  },
  'milk-crate': {
    w: 24, h: 19, grip: [0, -15], ground: true, label: 'Milk crate',
    draw: (o = {}) => {
      const c = o.color || P.blue, dk = mix(c, INK, 0.4), lt = mix(c, P.white, 0.15);
      return poly([[-11, -15], [11, -15], [13, -18.4], [-9, -18.4]], lt) + poly([[-9.6, -15.4], [10.2, -15.4], [11.6, -17.8], [-8, -17.8]], mix(c, INK, 0.55), { sw: 0.7 }) + rep(5, i => ln(-6 + i * 4, -15.6, -4.6 + i * 4, -17.6, 0.5, c, 0.7)) + poly([[11, 0], [13, -3.4], [13, -18.4], [11, -15]], mix(c, INK, 0.2))
        + rect(-11, -15, 22, 15, c, { rx: 0.4 }) + rect(-11, -15, 22, 2.2, lt, { sw: 0.7 })
        + rect(-4, -12.2, 8, 2.2, dk, { sw: 0.6, rx: 1.1 })
        + rep(15, i => rect(-9.4 + (i % 5) * 3.9, -8.8 + Math.floor(i / 5) * 2.8, 2.8, 1.8, dk, { sw: 0, rx: 0.4 }))
        + rect(-11, -1, 22, 1, mix(c, INK, 0.2), { sw: 0.6 }) + rep(4, i => ln(11.5 + i * 0.5, -4 - i * 0.8 - 2, 11.5 + i * 0.5, -13 - i * 0.8, 0.5, dk, 0.6));
    },
  },
  'vendor-table': {
    w: 64, h: 46, grip: [-28, -28], ground: true, label: 'Folding table with goods',
    draw: (o = {}) => {
      const c = o.color || P.navy;
      const shades = (x, y) => circle(x - 1.1, y, 1, INK, { sw: 0.5 }) + circle(x + 1.1, y, 1, INK, { sw: 0.5 }) + ln(x - 0.2, y - 0.3, x + 0.2, y - 0.3, 0.5);
      return capsule([[-24, -16], [-18, -0.6]], 0.8, P.steel) + capsule([[-18, -16], [-24, -0.6]], 0.8, P.steel) + capsule([[24, -16], [18, -0.6]], 0.8, P.steel) + capsule([[18, -16], [24, -0.6]], 0.8, P.steel)
        + rect(-28, -44, 18, 15, P.white, { sw: 1, rx: 0.4 }) + rep(9, i => shades(-23.6 + (i % 3) * 4.6, -40.6 + Math.floor(i / 3) * 4.2))
        + capsule([[-24, -29], [-26, -26.6]], 0.5, P.steel) + capsule([[-14, -29], [-12, -26.6]], 0.5, P.steel)
        + rep(3, j => rep(3, i => rect(-6 + i * 5, -33.4 - j * 2.2, 4.4, 2.2, [P.white, P.gray, P.dark, P.rose, P.white, P.sky, P.dark, P.white, P.sage][(i + j * 3)], { sw: 0.6, rx: 0.4 })))
        + rep(6, i => rect(11 + (i % 3) * 4.4, -33.4 + Math.floor(i / 3) * -5, 3.4, 4.6, [P.red, P.teal, P.yellow, P.plum, P.dark, P.pink][i], { sw: 0.6, rx: 0.7 }) + rect(12.8 + (i % 3) * 4.4, -32.4 + Math.floor(i / 3) * -5, 1, 1, INK, { sw: 0, rx: 0.4 }))
        + rot(-6, 4, -38, rect(0, -42, 9, 4.6, P.yellow, { sw: 0.7 }) + text(4.5, -38.8, '3 / $10', { size: 2.2, weight: 'bold' }))
        + rect(-30, -29, 60, 2.6, P.white, { rx: 0.4 }) + path('M-30 -26.4L30 -26.4L31 -14Q26 -12.6 22 -14Q16 -12.6 10 -14Q4 -12.6 -2 -14Q-8 -12.6 -14 -14Q-20 -12.6 -26 -14Q-29 -12.6 -31 -14Z', c)
        + path('M-20 -26L-21 -14.4M-6 -26L-6.4 -13.6M8 -26L8.4 -13.6M22 -26L23 -14.2', 'none', { sw: 0.5, op: 0.4 });
    },
  },
  'umbrella-vendor': {
    w: 26, h: 54, grip: [0, -22], ground: true, label: 'Umbrella vendor box',
    draw: () => {
      const K = mix(P.wood, P.sand, 0.55), cols = [P.navy, P.red, INK, P.teal, P.plum, P.dark, P.mustard];
      const umb = (x, i) => { const top = -38 - (i * 7) % 12, c = cols[i]; return capsule([[x, -20], [x, top - 6], [x + 0.4, top - 8.6], [x + 2, top - 9.2], [x + 3, top - 8]], 0.8, i % 2 ? P.woodDark : INK)
        + path(`M${x - 2.2} -20L${x - 1.8} ${top + 3}Q${x} ${top - 1.4} ${x + 1.8} ${top + 3}L${x + 2.2} -20Z`, c, { sw: 1 }) + ln(x - 0.4, -21, x - 0.2, top + 2, 0.5, P.white, 0.4) + rect(x - 2, -27.6, 4, 1.2, c, { sw: 0.6 }); };
      return rep(7, i => umb(-8.4 + i * 2.8, i))
        + rect(-11, -22, 22, 22, K) + poly([[-11, -22], [11, -22], [12.6, -24.4], [-9.4, -24.4]], mix(K, INK, 0.3), { sw: 0.8 })
        + rect(-6.4, -17, 12.8, 8, P.white, { sw: 0.8, rx: 0.3 }) + text(0, -12.4, 'UMBRELLA', { size: 2.2, weight: 'bold' }) + text(0, -9.8, '$5', { size: 3, weight: 'bold', fill: P.red })
        + ln(-11, -3, 11, -3, 0.5, undefined, 0.3) + path('M-11 -22L-14 -24M11 -22L14 -24.6', 'none', { sw: 1 });
    },
  },
  'fruit-cart': {
    w: 120, h: 132, grip: [-56, -40], ground: true, label: 'Fruit stand cart',
    draw: (o = {}) => {
      const c = o.color || P.green, dk = mix(c, INK, 0.3), W = P.wood;
      const banana = (x, y) => rep(4, i => path(`M${x - 4 + i * 1.6} ${y}Q${x - 2 + i * 1.6} ${y - 6} ${x + 3 + i * 1.6} ${y - 6.4}Q${x - 0.6 + i * 1.6} ${y - 4.6} ${x - 2.6 + i * 1.6} ${y}Z`, P.yellow, { sw: 0.8 }));
      const grapes = (x, y) => rep(10, i => { const r = Math.floor(i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3), k = [0, 4, 7, 9][r]; return circle(x - (3 - r) * 1 + (i - k) * 2, y - 1.4 - r * 1.8, 1.1, P.plum, { sw: 0.6 }); });
      const tag = (x, y, t) => rect(x - 3, y - 3, 6, 3.4, P.white, { sw: 0.6 }) + text(x, y - 0.6, t, { size: 2, weight: 'bold', fill: P.red });
      return capsule([[0, -58], [0, -128]], 1.1, P.steel)
        + canopy(0, -130, 58, 22, [P.red, P.white, P.yellow, P.white, P.blue, P.white])
        + wheel(-42, -8, 8, { spokes: 6 }) + wheel(42, -8, 8, { spokes: 6 })
        + capsule([[-54, -40], [-60, -42]], 1.2, P.steel)
        + rect(-54, -40, 108, 24, c) + rect(-54, -40, 108, 3, dk, { sw: 0.8 }) + rep(5, i => ln(-44 + i * 22, -37, -44 + i * 22, -16, 0.5, undefined, 0.35))
        + rect(-30, -33, 60, 10, P.white, { sw: 0.8, rx: 0.4 }) + text(0, -25.6, 'FRESH FRUIT', { size: 6.6, weight: 'bold', fill: P.red })
        + poly([[-54, -40], [54, -40], [52, -48], [-52, -48]], W) + poly([[-50, -48], [50, -48], [48, -56], [-48, -56]], mix(W, P.white, 0.15))
        + fruitPile(-42, -40, 3, 2, P.orange) + fruitPile(-26, -40, 3, 2, P.red, true) + banana(-10, -40) + banana(-4, -41) + fruitPile(14, -40, 3, 1.8, P.yellow)
        + fruitPile(30, -40, 3, 2, P.green, true) + grapes(44, -40)
        + fruitPile(-34, -48, 3, 1.8, P.rose) + grapes(-16, -48) + fruitPile(2, -48, 3, 2, P.orange) + banana(20, -48) + fruitPile(36, -48, 2, 2.4, mix(P.orange, P.red, 0.5))
        + tag(-42, -50, '4/$1') + tag(-6, -50, '25¢') + tag(30, -51, '$1') + tag(22, -57, '3/$2');
    },
  },
  'hot-dog-cart': {
    w: 98, h: 124, grip: [-46, -48], ground: true, label: 'Hot dog cart',
    draw: (o = {}) => {
      const c = o.color || P.steel, lt = mix(c, P.white, 0.35);
      return capsule([[0, -56], [0, -112]], 1, P.steel) + canopy(0, -122, 48, 16, [P.blue, P.yellow])
        + capsule([[34, -16], [36, -0.6]], 1.6, P.dark) + rect(-42, -52, 84, 36, c) + ln(-38, -49, -38, -19, 1.2, P.white, 0.5)
        + rect(-36, -48, 72, 11, P.yellow, { sw: 0.9 }) + text(0, -40, 'HOT DOGS', { size: 8.4, weight: 'bold', fill: P.red })
        + rect(-36, -34, 72, 7, P.red, { sw: 0.9 }) + text(0, -29, 'PRETZELS · SODA · KNISH', { size: 4.2, weight: 'bold', fill: P.white })
        + rect(-36, -24, 72, 5, lt, { sw: 0.6 }) + rep(9, i => circle(-32 + i * 8, -21.5, 0.6, P.dark, { sw: 0 }))
        + rect(-44, -56, 88, 4.4, lt, { rx: 0.8 }) + rect(-34, -60, 18, 4, lt, { sw: 0.8, rx: 1 }) + rect(-12, -60, 18, 4, lt, { sw: 0.8, rx: 1 })
        + rect(-28, -61.2, 6, 1.4, P.dark, { sw: 0.5, rx: 0.6 }) + rect(-6, -61.2, 6, 1.4, P.dark, { sw: 0.5, rx: 0.6 })
        + path('M-25 -63Q-27 -66 -25 -69Q-23 -72 -25 -75M-3 -63Q-5 -67 -3 -70', 'none', { sw: 0.8, op: 0.45 })
        + rect(10, -66, 4, 10, P.red, { rx: 1 }) + rect(10.8, -68, 2.4, 2.2, P.red, { sw: 0.7 }) + rect(15.4, -66, 4, 10, P.yellow, { rx: 1 }) + rect(16.2, -68, 2.4, 2.2, P.yellow, { sw: 0.7 })
        + rect(22, -72, 18, 16, mix(P.sky, P.white, 0.55), { sw: 1 }) + rep(3, i => ellipse(26 + i * 5, -61 - (i % 2) * 4, 2.2, 1.8, 'none', { sw: 1.4, stroke: P.woodDark }) + ellipse(26 + i * 5, -61 - (i % 2) * 4, 2.2, 1.8, 'none', { sw: 0.6, stroke: P.wood }))
        + capsule([[-42, -50], [-48, -50]], 1.4, P.dark) + wheel(-24, -10, 10, { spokes: 8 }) + wheel(18, -10, 10, { spokes: 8 });
    },
  },
  'halal-cart': {
    w: 130, h: 104, grip: [-62, -36], ground: true, label: 'Halal food cart',
    draw: (o = {}) => {
      const c = o.color || P.steel, lt = mix(c, P.white, 0.35), y = P.yellow;
      const photo = (x, yy, col) => rect(x, yy, 9, 7, P.white, { sw: 0.6 }) + ellipse(x + 4.5, yy + 4, 3.6, 2.2, mix(P.sand, P.white, 0.3), { sw: 0.4 }) + circle(x + 3.4, yy + 3.4, 1.3, col, { sw: 0 }) + circle(x + 5.8, yy + 4.2, 1.1, P.green, { sw: 0 });
      return capsule([[-56, -24], [-64, -26]], 1.2, P.dark) + rect(52, -40, 9, 22, P.white, { rx: 3 }) + ln(53.4, -36, 59.6, -36, 0.5)
        + rect(-56, -84, 108, 66, c) + ln(-52, -80, -52, -22, 1.2, P.white, 0.5)
        + rect(-50, -78, 56, 24, INK, { sw: 1.2 }) + rect(-48, -76, 52, 18, mix(P.dark, P.rust, 0.2), { sw: 0 })
        + rect(-48, -60, 52, 3, P.steel, { sw: 0.6 }) + rep(5, i => ellipse(-42 + i * 10, -61, 3, 1, i % 2 ? P.sand : P.brick, { sw: 0.5 }))
        + rect(-46, -74, 8, 6, P.red, { sw: 0.5 }) + rect(-36, -74, 8, 6, P.white, { sw: 0.5 })
        + path('M-30 -62Q-34 -70 -28 -76M-12 -62Q-16 -72 -10 -80M4 -62Q0 -70 6 -76', 'none', { sw: 1, stroke: P.white, op: 0.55 })
        + rect(12, -80, 36, 36, y, { sw: 1 }) + rep(6, i => photo(14 + (i % 3) * 11.4, -78 + Math.floor(i / 3) * 9, [P.brick, P.orange, P.red, P.rust, P.mustard, P.brick][i]))
        + text(30, -55, 'CHICKEN OVER RICE', { size: 2.7, weight: 'bold', fill: P.red }) + text(30, -50.4, '$8', { size: 3.4, weight: 'bold' })
        + rect(-56, -46, 108, 14, y, { sw: 1 }) + text(-2, -35.6, 'HALAL FOOD', { size: 11, weight: 'bold', fill: P.red })
        + rect(-56, -32, 108, 5, P.green, { sw: 0.8 }) + text(-2, -28.4, 'CHICKEN · LAMB · GYRO · FALAFEL', { size: 3.6, weight: 'bold', fill: P.white })
        + path('M-60 -84L56 -84L56 -88Q50 -84 44 -88Q38 -84 32 -88Q26 -84 20 -88Q14 -84 8 -88Q2 -84 -4 -88Q-10 -84 -16 -88Q-22 -84 -28 -88Q-34 -84 -40 -88Q-46 -84 -52 -88Q-56 -85 -60 -88Z', P.red)
        + rect(-60, -96, 116, 8, P.red, { sw: 1 }) + rep(10, i => rect(-58 + i * 11.6, -96, 5.8, 8, P.white, { sw: 0 })) + rect(-60, -96, 116, 8, 'none', { sw: 1 })
        + rep(8, i => circle(-54 + i * 15, -100, 1.4, [P.red, P.yellow, P.green, P.blue][i % 4], { sw: 0.6 })) + path('M-58 -98Q-30 -103 0 -100Q30 -103 58 -98', 'none', { sw: 0.5 })
        + wheel(-34, -9, 9, { spokes: 0, disc: P.steel }) + wheel(30, -9, 9, { spokes: 0, disc: P.steel })
        + rect(-56, -18, 108, 3, lt, { sw: 0.8 });
    },
  },
  'flower-bucket': {
    w: 22, h: 38, grip: [0, -15], ground: true, label: 'Bodega flower bucket',
    draw: (o = {}) => {
      const c = o.color || P.green;
      const tulip = (x, y, col) => path(`M${x - 1.6} ${y}Q${x - 1.8} ${y - 3.4} ${x - 0.8} ${y - 3.6}L${x} ${y - 2.4}L${x + 0.8} ${y - 3.6}Q${x + 1.8} ${y - 3.4} ${x + 1.6} ${y}Z`, col, { sw: 0.7 });
      const stems = [[-6, -29], [-3, -33], [0, -36], [3, -32], [6, -28], [-1.5, -30], [1.5, -27]];
      return stems.map(([x, yy]) => ln(x * 0.5, -14, x, yy, 0.7, P.green)).join('')
        + poly([[-8.6, -14], [-10, -30], [-4, -26], [-2, -14]], mix(P.white, P.sky, 0.25), { sw: 0.8, op: 0.9 }) + poly([[2, -14], [5, -24], [10.4, -28], [8.6, -14]], mix(P.white, P.pink, 0.3), { sw: 0.8, op: 0.9 })
        + tulip(-6, -28.4, P.red) + tulip(-3, -32.4, P.yellow) + bloomR(0, -36, P.rose) + tulip(3, -31.4, P.orange) + bloomR(6, -28, P.plum)
        + tulip(-1.5, -29.4, P.pink) + bloomR(1.5, -27, P.white) + rep(6, i => circle(-8 + i * 3.2, -24 - (i % 3) * 3, 0.6, P.white, { sw: 0.4 }))
        + poly([[-7.4, 0], [7.4, 0], [9, -16], [-9, -16]], c) + rect(-9.6, -17, 19.2, 2, mix(c, P.white, 0.15), { rx: 0.8 })
        + ln(-6.6, -14, -6, -2, 0.8, P.white, 0.4) + rect(-3.4, -10.4, 6.8, 4, P.white, { sw: 0.6, rx: 0.3 }) + text(0, -7.4, '$12', { size: 2.6, weight: 'bold', fill: P.red });
    },
  },
  'foam-cooler': {
    w: 32, h: 28, grip: [0, -16], ground: true, label: 'Foam cooler of cold water',
    draw: () => {
      const f = P.white, ice = mix(P.sky, P.white, 0.5);
      return poly([[-14, -16], [14, -16], [12, -27], [-12, -27]], mix(f, P.gray, 0.2)) + poly([[-12, -17], [12, -17], [10.6, -25], [-10.6, -25]], mix(f, P.gray, 0.4), { sw: 0.6 })
        + rect(-13, -18.4, 26, 3, ice, { sw: 0.8, rx: 1 }) + rep(7, i => rect(-11 + i * 3.4, -20.6 - (i % 2), 2.4, 3.6, mix(P.sky, P.white, 0.3), { sw: 0.6, rx: 0.6 }) + rect(-10.6 + i * 3.4, -22 - (i % 2), 1.6, 1.4, P.blue, { sw: 0.5, rx: 0.3 }))
        + rect(-14, -16, 28, 16, f, { rx: 1 }) + ln(-14, -13.6, 14, -13.6, 0.5, undefined, 0.35) + rep(10, i => circle(-12 + i * 2.6, -5 + (i % 3) * 3, 0.25, P.gray, { sw: 0 }))
        + rot(-5, 0, -8, rect(-8, -11, 16, 8, mix(P.wood, P.sand, 0.55), { sw: 0.8 }) + text(0, -7.6, 'COLD WATER', { size: 2.4, weight: 'bold' }) + text(0, -4.4, '$1', { size: 2.6, weight: 'bold', fill: P.red }));
    },
  },
  'shopping-cart': {
    w: 62, h: 62, grip: [-30, -60], ground: true, label: 'Shopping cart',
    draw: (o = {}) => {
      const c = o.color || P.steel, q = [[-18, -30], [24, -30], [28, -56], [-24, -56]];
      return poly(q, c, { sw: 0, op: 0.18 }) + grid(q, 12, 6, 0.6, mix(c, INK, 0.3))
        + capsule([q[0], q[1], q[2], q[3], q[0]], 0.8, c) + capsule([[-22, -14], [20, -14]], 0.8, c) + grid([[-22, -14], [20, -14], [20, -12], [-22, -12]], 10, 1, 0.5, c)
        + capsule([[-24, -56], [-16, -5]], 1, c) + capsule([[24, -30], [20, -5]], 1, c) + capsule([[-18, -5], [22, -5]], 1, c)
        + capsule([[-24, -56], [-30, -60]], 1, c) + capsule([[-30, -60.6], [-32, -59.6]], 2.2, P.red)
        + poly([[-24, -56], [-20, -52], [-18.4, -38], [-21.6, -40]], mix(P.red, P.white, 0.15), { sw: 0.8 })
        + circle(-16, -2.6, 2.6, P.dark, { sw: 1 }) + circle(20, -2.6, 2.6, P.dark, { sw: 1 }) + circle(-16, -2.6, 0.8, P.gray, { sw: 0 }) + circle(20, -2.6, 0.8, P.gray, { sw: 0 });
    },
  },
  'laundry-cart': {
    w: 40, h: 74, grip: [-16, -70], ground: true, label: 'Laundromat cart',
    draw: (o = {}) => {
      const c = o.color || P.steel, q = [[-17, -22], [17, -22], [18, -44], [-18, -44]];
      return capsule([[-16, -22], [-16, -70], [16, -70], [16, -22]], 1, c)
        + [-12, -6, 0, 8].map((x, i) => capsule([[x, -68], [x, -70.6], [x + 1.4, -71.6]], 0.4, P.gray) + path(`M${x - 4} -64L${x} -68L${x + 4} -64Z`, 'none', { sw: 0.7 })).join('')
        + path('M-6 -64Q-8 -56 -9 -50L-3 -50Q-2 -58 -2 -64Z', P.rose, { sw: 0.8 })
        + path('M-14 -45Q-16 -50 -8 -50Q0 -54 6 -49Q14 -52 16 -45Z', P.sky, { sw: 0.9 }) + ellipse(4, -47, 5, 2.4, P.white, { sw: 0.8 }) + ellipse(-8, -47, 4, 2, P.mustard, { sw: 0.8 })
        + poly(q, c, { sw: 0, op: 0.2 }) + grid(q, 10, 5, 0.6, mix(c, INK, 0.3)) + capsule([q[0], q[1], q[2], q[3], q[0]], 0.9, c)
        + capsule([[-16, -22], [-16, -5]], 1, c) + capsule([[16, -22], [16, -5]], 1, c) + capsule([[-17, -5], [17, -5]], 0.9, c)
        + rect(-17.6, -4.6, 3.2, 1.4, P.dark, { sw: 0.6 }) + rect(14.4, -4.6, 3.2, 1.4, P.dark, { sw: 0.6 })
        + circle(-16, -2.2, 2.2, P.dark, { sw: 0.9 }) + circle(16, -2.2, 2.2, P.dark, { sw: 0.9 }) + rect(-4, -40, 8, 3.6, P.white, { sw: 0.6, rx: 0.3 }) + text(0, -37.6, 'No. 7', { size: 2.2, weight: 'bold' });
    },
  },
  'fire-alarm-box': {
    w: 22, h: 104, grip: [0, -76], ground: true, label: 'Fire alarm call box',
    draw: (o = {}) => {
      const c = o.color || P.red, dk = mix(c, INK, 0.25);
      return path('M-9 0L-7.6 -8L-4 -12L-3 -60L3 -60L4 -12L7.6 -8L9 0Z', c) + rect(-10, -2.4, 20, 2.4, dk, { rx: 0.5 })
        + ln(-1.4, -58, -1.6, -14, 1, P.white, 0.4) + rect(-4.6, -64, 9.2, 4, dk, { rx: 0.8 })
        + rect(-8, -86, 16, 22, c, { rx: 1 }) + rect(-6, -84, 12, 18, 'none', { sw: 0.6 })
        + rect(-5, -82, 10, 4.4, P.white, { sw: 0.6 }) + text(0, -78.8, 'FIRE', { size: 3.4, weight: 'bold', fill: c })
        + rect(-3.6, -75, 7.2, 4.6, P.white, { sw: 0.6 }) + text(0, -72.8, 'PULL', { size: 1.8, weight: 'bold' }) + text(0, -71, 'HOOK', { size: 1.4 })
        + capsule([[3, -69], [5, -69]], 0.9, P.steel) + rect(-9, -88, 18, 3, dk, { rx: 0.8 })
        + rect(-2.4, -92, 4.8, 4, dk, { sw: 0.8 }) + circle(0, -97, 5, mix(P.orange, P.glow, 0.4)) + path('M-2.8 -99Q-1.6 -101 0 -101.4', 'none', { sw: 0.8, stroke: P.white, op: 0.7 })
        + path('M-5 -97L5 -97', 'none', { sw: 0.5, op: 0.5 }) + rect(-2, -103.6, 4, 2, dk, { sw: 0.8, rx: 0.5 });
    },
  },
  'subway-globe': {
    w: 18, h: 124, grip: [0, -60], ground: true, label: 'Subway entrance lamp',
    draw: (o = {}) => {
      const c = o.color || P.green, dk = mix(c, INK, 0.35), glass = mix(c, P.glow, 0.55);
      return path('M-8 0L-6 -10L-2.6 -14L2.6 -14L6 -10L8 0Z', dk) + rect(-8.6, -2, 17.2, 2, dk, { rx: 0.5 })
        + rect(-2.4, -104, 4.8, 90, dk, { sw: 1.2 }) + rep(3, i => ln(-1.2 + i * 1.2, -100, -1.2 + i * 1.2, -18, 0.4, P.white, 0.35))
        + rect(-3.6, -60, 7.2, 3, dk, { rx: 0.8 }) + rect(-4, -106, 8, 3, dk, { rx: 0.8 })
        + circle(0, -113, 8.2, glass, { sw: 1.4 }) + path('M-5 -116Q-3.4 -119.6 0 -120', 'none', { sw: 1.2, stroke: P.white, op: 0.7 })
        + ellipse(0, -113, 8.2, 2, 'none', { sw: 0.5, op: 0.4 }) + rect(-2.4, -123.4, 4.8, 2.4, dk, { sw: 0.8, rx: 0.6 }) + circle(0, -124, 0.8, dk, { sw: 0.6 });
    },
  },
  'trash-pile': {
    w: 66, h: 30, grip: [0, -26], ground: true, label: 'Pile of trash bags',
    draw: () => {
      const bag = (x, w, h, col, op) => path(`M${x - w / 2} 0Q${x - w / 2 - w * 0.14} ${-h * 0.66} ${x - w * 0.12} ${-h * 0.9}L${x + w * 0.12} ${-h * 0.9}Q${x + w / 2 + w * 0.14} ${-h * 0.66} ${x + w / 2} 0Z`, col, { op })
        + poly([[x - 1, -h * 0.9], [x - 3.6, -h - 2.6], [x - 0.6, -h - 1.4], [x + 0.6, -h - 3.4], [x + 1.6, -h - 1.2], [x + 3.4, -h - 2.2], [x + 1, -h * 0.9]], col, { sw: 1 })
        + path(`M${x - w * 0.24} ${-h * 0.7}Q${x - w * 0.3} ${-h * 0.4} ${x - w * 0.2} ${-h * 0.15}M${x + w * 0.1} ${-h * 0.78}Q${x + w * 0.2} ${-h * 0.5} ${x + w * 0.1} ${-h * 0.2}`, 'none', { sw: 0.8, stroke: P.gray, op: 0.7 });
      const clear = mix(P.sky, P.white, 0.4);
      return bag(-18, 22, 24, P.dark) + bag(16, 20, 26, P.dark)
        + mv(0, 0, rect(-6, -14, 3, 7, P.green, { sw: 0.6, rx: 0.6 }) + rect(-1, -16, 3, 9, P.sky, { sw: 0.6, rx: 0.6 }) + rect(3, -11, 4, 6, P.red, { sw: 0.6, rx: 1 }) + ellipse(-3, -4, 3.4, 1.6, P.steel, { sw: 0.6 }))
        + bag(0, 22, 21, clear, 0.75) + bag(-28, 14, 15, P.dark) + bag(30, 14, 13, mix(P.dark, P.green, 0.3))
        + rect(-6, -2, 12, 2, mix(P.wood, P.sand, 0.5), { sw: 0.7 }) + ellipse(24, -1, 2.4, 1, P.white, { sw: 0.6 });
    },
  },
  dumpster: {
    w: 112, h: 66, grip: [-50, -50], ground: true, label: 'Dumpster',
    draw: (o = {}) => {
      const c = o.color || P.green, dk = mix(c, INK, 0.3);
      return poly([[-52, -52], [0, -52], [-2, -64], [-50, -58]], P.dark) + poly([[0, -52], [52, -52], [52, -57], [2, -57]], P.dark)
        + poly([[-48, -4], [48, -4], [54, -52], [-54, -52]], c) + rep(7, i => ln(-40 + i * 13.4, -6, -44 + i * 14.6, -50, 0.6, dk, 0.8))
        + rect(-55, -54, 110, 3.4, dk, { rx: 0.6 }) + rect(-56, -38, 6, 8, dk, { sw: 0.8 }) + rect(50, -38, 6, 8, dk, { sw: 0.8 })
        + rect(-30, -34, 60, 14, P.white, { sw: 0, op: 0.9, rx: 0.6 }) + text(0, -27.2, 'RENT ME', { size: 7, weight: 'bold', fill: dk }) + text(0, -22, '555-0199', { size: 4.4, weight: 'bold', fill: dk })
        + path('M-36 -14Q-30 -18 -24 -12', 'none', { sw: 1, stroke: P.rust, op: 0.7 }) + rect(-46, -6, 92, 3, dk, { sw: 0.8 })
        + circle(-40, -2, 2.6, P.dark, { sw: 0.9 }) + circle(40, -2, 2.6, P.dark, { sw: 0.9 });
    },
  },
  'water-fountain': {
    w: 24, h: 50, grip: [0, -40], ground: true, label: 'Park drinking fountain',
    draw: (o = {}) => {
      const c = o.color || mix(P.green, INK, 0.35), lt = mix(c, P.white, 0.25);
      return path('M-8 0L-6 -6L-4.4 -36L4.4 -36L6 -6L8 0Z', c) + rect(-9, -2, 18, 2, c, { rx: 0.5 }) + rep(3, i => ln(-2 + i * 2, -34, -2.4 + i * 2.4, -7, 0.5, P.white, 0.3))
        + path('M-11 -42L11 -42Q10 -35 0 -35Q-10 -35 -11 -42Z', lt) + ellipse(0, -42, 11, 2.4, c) + ellipse(0, -42, 8.6, 1.6, P.steel, { sw: 0.7 })
        + rect(-1, -45, 2, 3, P.steel, { sw: 0.7 }) + path('M0 -45Q3 -50 6 -43', 'none', { sw: 0.8, stroke: P.sky }) + path('M0 -45Q3 -50 6 -43', 'none', { sw: 0.4, stroke: P.white })
        + rect(6, -37.4, 3, 2, P.steel, { sw: 0.6, rx: 0.5 }) + ellipse(0, -1, 10, 1.2, P.sky, { sw: 0, op: 0.6 });
    },
  },
  bollard: {
    w: 12, h: 44, grip: [0, -40], ground: true, label: 'Steel bollard',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return rect(-5.4, -40, 10.8, 40, c) + path('M-5.4 -40Q-5.4 -44 0 -44Q5.4 -44 5.4 -40Z', c) + rect(-5.4, -36, 10.8, 3, P.yellow, { sw: 0.8 }) + rect(-5.4, -31, 10.8, 1.2, P.yellow, { sw: 0.6 })
        + ln(-3, -38, -3, -2, 1, P.white, 0.3) + rect(-6, -1.4, 12, 1.4, c, { rx: 0.4 });
    },
  },
  'sidewalk-grate': {
    w: 62, h: 8, grip: [0, -4], ground: true, label: 'Subway sidewalk grate',
    draw: () => poly([[-30, 0], [30, 0], [26, -7], [-26, -7]], P.dark) + rep(28, i => { const t = (i + 1) / 29; return ln(-30 + t * 60, -0.4, -26 + t * 52, -6.6, 0.6, P.steel); })
      + ln(-28, -3.5, 28, -3.5, 0.9, P.steel) + poly([[-30, 0], [30, 0], [26, -7], [-26, -7]], 'none', { sw: 1.4 }) + ellipse(6, -3.5, 8, 1.6, P.white, { sw: 0, op: 0.15 }),
  },
  'manhole-cover': {
    w: 40, h: 11, grip: [0, -5], ground: true, label: 'Manhole cover',
    draw: () => ellipse(0, -5, 20, 5.4, mix(P.dark, P.concrete, 0.3)) + ellipse(0, -5, 17.4, 4.4, P.dark, { sw: 1 }) + ellipse(0, -5, 12, 3, 'none', { sw: 0.6, stroke: P.steel })
      + ellipse(0, -5, 6, 1.5, 'none', { sw: 0.6, stroke: P.steel }) + rep(16, i => { const a = i * Math.PI / 8; return ln(6.6 * Math.cos(a), -5 + 1.65 * Math.sin(a), 11.4 * Math.cos(a), -5 + 2.85 * Math.sin(a), 0.5, P.steel); })
      + rep(20, i => { const a = i * Math.PI / 10; return circle(14.6 * Math.cos(a), -5 + 3.7 * Math.sin(a), 0.5, P.steel, { sw: 0 }); })
      + ellipse(-3, -5, 0.9, 0.4, INK, { sw: 0 }) + ellipse(3, -5, 0.9, 0.4, INK, { sw: 0 }),
  },
  'steam-stack': {
    w: 22, h: 70, grip: [0, -30], ground: true, label: 'Street steam stack',
    draw: () => {
      const stripe = (y0, y1, col) => band(-2, -36, 7, 5, y0, y1, col, { sw: 0.9 });
      return rect(-9, -2, 18, 2, P.orange, { rx: 0.5 }) + stripe(-2, -9, P.orange) + stripe(-9, -16, P.white) + stripe(-16, -23, P.orange) + stripe(-23, -30, P.white) + stripe(-30, -36, P.orange)
        + ln(-4, -4, -3, -34, 1, P.white, 0.4) + ellipse(0, -36, 5, 1.2, INK, { sw: 0.8 })
        + [[0, -41, 5], [-3, -47, 6], [3, -53, 7], [-2, -60, 7.4], [3, -65, 5.6]].map(([x, y, r]) => circle(x, y, r, P.white, { sw: 0.8, op: 0.9 })).join('')
        + path('M-1 -44Q2 -48 0 -52M1 -58Q-2 -62 2 -66', 'none', { sw: 0.5, op: 0.3 });
    },
  },
  'fire-hose': {
    w: 32, h: 20, grip: [0, -18], label: 'Rolled fire hose',
    draw: (o = {}) => {
      const c = o.color || P.cream;
      return circle(-4, -10, 9.6, c) + rep(5, i => circle(-4, -10, 8.2 - i * 1.5, 'none', { sw: 0.6 })) + circle(-4, -10, 1.6, P.mustard, { sw: 0.8 })
        + capsule([[-4, -0.6], [8, -0.6]], 2, c) + rect(7, -2.4, 4, 3.6, P.mustard, { sw: 0.8, rx: 0.5 }) + poly([[11, -2], [16, -1.4], [16, -0.6], [11, 0]], P.mustard, { sw: 0.8 })
        + rect(14.6, -1.8, 1.4, 1.6, P.dark, { sw: 0.5 }) + ln(-10, -16, -6, -18.4, 0.8, P.white, 0.6) + ln(-3, -19.6, -3, -18, 0.5, undefined, 0.5);
    },
  },
  'sidewalk-shed-post': {
    w: 40, h: 124, grip: [0, -60], ground: true, label: 'Sidewalk shed post',
    draw: (o = {}) => {
      const c = o.color || mix(P.green, INK, 0.25), W = mix(P.wood, P.sand, 0.4);
      return rect(-6, -1.6, 12, 1.6, c, { sw: 1 }) + circle(-4.4, -0.8, 0.4, P.steel, { sw: 0 }) + circle(4.4, -0.8, 0.4, P.steel, { sw: 0 })
        + rect(-2.2, -112, 4.4, 110.4, c) + capsule([[0, -88], [14, -110]], 1.2, c)
        + rect(-20, -116, 40, 4, c) + rect(-20, -124, 40, 8, W) + ln(-20, -120, 20, -120, 0.4, undefined, 0.4) + ln(-4, -124, -4, -116, 0.4, undefined, 0.4)
        + rect(-6, -112, 12, 3, P.white, { sw: 0.7, rx: 0.5 }) + rect(-5, -109, 10, 1.4, P.glow, { sw: 0.5, rx: 0.5 })
        + rect(-3.6, -60, 7.2, 9.4, P.yellow, { sw: 0.6, tf: 'rotate(4 0 -55)' }) + text(0.2, -56.4, 'ROOM', { size: 1.8, weight: 'bold' }) + rep(4, i => ln(-2.4, -53 + i * 0.4, 2.6, -53 + i * 0.4, 0.4))
        + rect(-3.4, -72, 6.8, 8, P.pink, { sw: 0.6, tf: 'rotate(-6 0 -68)' }) + text(0, -68, 'LOST', { size: 1.8, weight: 'bold', fill: P.red }) + rect(-1.6, -67, 3.2, 2.2, P.gray, { sw: 0.4 })
        + text(0, -36, 'POST NO BILLS', { size: 1.7, fill: P.white, rot: -90 });
    },
  },
  'cellar-doors': {
    w: 52, h: 12, grip: [0, -6], ground: true, label: 'Sidewalk cellar doors',
    draw: (o = {}) => {
      const c = o.color || P.steel;
      return poly([[-25, 0], [25, 0], [21, -11], [-21, -11]], c) + rep(40, i => { const x = -20 + (i % 8) * 5.2 + (Math.floor(i / 8) % 2) * 2.6, y = -1.6 - Math.floor(i / 8) * 2.1, k = x * (1 - (-y) / 30); return ln(k - 0.6, y, k + 0.6, y - 0.6, 0.5, mix(c, INK, 0.4)); })
        + ln(0, 0, 0, -11, 1.2) + rect(-14, -1.6, 4, 1.2, P.dark, { sw: 0.5 }) + rect(10, -1.6, 4, 1.2, P.dark, { sw: 0.5 })
        + capsule([[-3, -5.6], [-1.4, -5.6]], 0.6, P.dark) + capsule([[1.4, -5.6], [3, -5.6]], 0.6, P.dark);
    },
  },
  'newspaper-bundle': {
    w: 20, h: 12, grip: [0, -11], label: 'Bundle of newspapers',
    draw: () => {
      const np = mix(P.white, P.gray, 0.2);
      return rep(5, i => rect(-9.6 + (i % 2) * 0.4, -2.2 * (i + 1), 19.2, 2.2, np, { sw: 0.7, rx: 0.3 })) + poly([[-9.6, -11], [9.6, -11], [8, -12], [-8, -12]], np, { sw: 0.7 })
        + text(-3, -11.3, 'CITY NEWS', { size: 0.9, weight: 'bold' }) + ln(-3, -12, -3, 0, 0.9, P.blue) + ln(4, -12, 4, 0, 0.9, P.blue) + ln(-9.6, -6, 9.8, -6, 0.9, P.blue);
    },
  },
  // ======================================================================
  // ---- small vehicles and mobility --------------------------------------
  bicycle: {
    w: 102, h: 60, grip: [18, -56], ground: true, label: 'Bicycle',
    draw: (o = {}) => bike(o.color || P.teal, {
      front: rect(25.4, -51, 3.4, 2.6, P.white, { sw: 0.7, rx: 0.8 }) + capsule([[-30, -40], [-36, -36]], 0.6, P.steel)
        + path('M8 -42L8 -40', 'none', { sw: 0.6 }) + text(4, -40.8, 'ride', { size: 2.6, fill: P.white, rot: -4 })
        + path('M-46 -22Q-42 -40 -24 -42', 'none', { sw: 1.2, stroke: P.dark }) + path('M14 -36Q24 -44 44 -30', 'none', { sw: 1.2, stroke: P.dark }),
    }),
  },
  'delivery-ebike': {
    w: 104, h: 66, grip: [18, -56], ground: true, label: 'Delivery e-bike with box',
    draw: (o = {}) => {
      const c = o.color || P.dark, box = P.teal;
      return bike(c, {
        tyre: 3.4, step: true,
        back: capsule([[-36, -36], [-14, -36]], 0.9, P.steel) + capsule([[-30, -20.5], [-30, -36]], 0.7, P.steel)
          + path('M-50 -18Q-46 -38 -28 -38', 'none', { sw: 1.4, stroke: P.dark }),
        front: rect(-44, -64, 30, 27, box, { rx: 1.6 }) + rect(-44, -64, 30, 5, mix(box, INK, 0.3), { rx: 1.6 }) + ln(-44, -50, -14, -50, 0.5, undefined, 0.4)
          + rect(-38, -56, 18, 7, P.white, { sw: 0.7, rx: 0.4 }) + text(-29, -51.2, 'FAST FOOD', { size: 3, weight: 'bold', fill: box })
          + capsule([[2, -20.6], [18, -36.4]], 3.6, P.slate) + circle(16, -34.6, 0.6, P.glow, { sw: 0 }) + rect(-2, -16, 4, 4.4, P.dark, { sw: 0.7, rx: 0.6 })
          + rect(18.4, -62, 4, 6.6, INK, { rx: 0.6, sw: 0.8 }) + rect(19, -61.4, 2.8, 5.4, P.sky, { sw: 0 }) + ln(20.4, -55.4, 22, -55, 0.6)
          + rect(25.2, -52, 4, 3, P.white, { sw: 0.8, rx: 1 }) + circle(29.2, -50.5, 0.7, P.glow, { sw: 0.4 }),
      });
    },
  },
  'cargo-bike': {
    w: 142, h: 60, grip: [-6, -56], ground: true, label: 'Cargo bike (box in front)',
    draw: (o = {}) => {
      const c = o.color || P.red, W = P.wood;
      const tube = (a, b, w = 1.6) => capsule([a, b], w, c);
      return wheel(-50, -20.5, 20.5, { spokes: 9 }) + wheel(54, -12, 12, { spokes: 7 })
        + tube([-24, -17], [-50, -20.5], 1.2) + tube([-30, -45], [-50, -20.5], 1.1) + tube([-24, -17], [-30, -45]) + tube([-24, -17], [44, -12], 2) + tube([44, -12], [54, -12], 1.2)
        + tube([-30, -44], [-6, -48]) + tube([-6, -48], [-10, -18], 1.6) + capsule([[-32, -45], [-32, -52]], 1, P.steel)
        + path('M-38 -53Q-38 -55.4 -34 -55L-28 -53.8Q-27.6 -52.4 -30 -52L-36 -52Z', P.dark, { sw: 1 })
        + capsule([[-6, -48], [-5, -54], [-11, -56]], 1, P.steel) + capsule([[-11, -56], [-13.4, -56.2]], 1.8, P.dark)
        + capsule([[-6, -40], [10, -30]], 0.5, P.steel) + capsule([[44, -24], [54, -12]], 1.2, c)
        + poly([[0, -14], [44, -14], [48, -40], [-2, -40]], W) + rep(4, i => ln(-1, -20 - i * 5.4, 45.6, -20 - i * 5.4, 0.6, P.woodDark, 0.7))
        + rect(-3, -42, 52, 2.6, mix(W, INK, 0.25), { rx: 0.8 })
        + circle(10, -45, 3.6, P.orange, { sw: 0.8 }) + path('M16 -42L18 -52L24 -50L22 -42Z', P.green, { sw: 0.8 }) + rect(28, -50, 10, 8, P.white, { sw: 0.8 }) + text(33, -45, 'BREAD', { size: 1.8 })
        + circle(-24, -17, 4.4, P.steel, { sw: 0.9 }) + capsule([[-24, -17], [-20, -10]], 0.9, P.dark) + rect(-21.6, -10.6, 4, 1.4, P.dark, { sw: 0.6, rx: 0.4 })
        + path('M-24 -21.4L-50 -22.6M-24 -12.6L-50 -18.4', 'none', { sw: 0.5, dash: '0.6 0.4' });
    },
  },
  moped: {
    w: 100, h: 66, grip: [20, -60], ground: true, label: 'Delivery moped',
    draw: (o = {}) => {
      const c = o.color || P.sea, dk = mix(c, INK, 0.3);
      return wheel(-30, -11, 11, { tyre: 3.6, disc: P.steel }) + wheel(34, -11, 11, { tyre: 3.6, disc: P.steel })
        + rect(-44, -64, 22, 18, P.red, { rx: 2 }) + rect(-44, -64, 22, 4, mix(P.red, INK, 0.3), { rx: 2 }) + text(-33, -51, 'FOOD', { size: 4, weight: 'bold', fill: P.white })
        + capsule([[-36, -46], [-30, -40]], 1, P.dark)
        + path('M-44 -22Q-46 -36 -36 -40L-6 -40Q-2 -30 -8 -18L-20 -16Q-30 -24 -44 -22Z', c) + path('M-40 -30Q-30 -36 -14 -34', 'none', { sw: 0.6, stroke: P.white, op: 0.6 })
        + path('M-38 -40Q-36 -45 -30 -45L-8 -44Q-4 -43 -5 -40Z', P.dark)
        + poly([[-10, -16], [18, -16], [18, -12], [-10, -12]], P.dark) + path('M16 -14Q14 -40 24 -54L30 -52Q24 -34 26 -16Z', c)
        + path('M24 -40Q36 -36 40 -18Q34 -23 28 -22Z', dk) + capsule([[27, -50], [34, -11]], 1.2, P.steel)
        + capsule([[26, -54], [28, -60], [20, -60]], 1, P.dark) + rect(16.6, -61, 4, 2, P.dark, { rx: 0.8 })
        + circle(30.4, -55, 2.8, P.white, { sw: 1 }) + circle(30.4, -55, 1.6, P.glow, { sw: 0.5 }) + capsule([[24, -58], [22, -64]], 0.4, P.dark) + ellipse(21.6, -65.4, 1.8, 1.2, P.steel, { sw: 0.7 })
        + capsule([[-42, -16], [-46, -12]], 1.2, P.steel) + rect(-46, -27, 3, 3, P.red, { sw: 0.6 });
    },
  },
  'kick-scooter': {
    w: 40, h: 54, grip: [12, -52], ground: true, label: 'Kick scooter',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return capsule([[14, -6], [11, -50]], 1.3, P.steel) + capsule([[6, -51], [17, -51]], 1, P.steel) + capsule([[4, -51], [7, -51]], 1.8, P.dark) + capsule([[16, -51], [19, -51]], 1.8, P.dark)
        + rect(-17, -7, 30, 2.8, c, { rx: 1 }) + rect(-15, -7.6, 26, 0.8, P.dark, { sw: 0.4 }) + capsule([[11, -5], [15.6, -3]], 0.8, P.steel)
        + path('M-18 -6Q-20 -6 -20 -3', 'none', { sw: 1.2 }) + circle(-16.6, -2.8, 2.8, P.white, { sw: 1 }) + circle(15.6, -2.8, 2.8, P.white, { sw: 1 })
        + circle(-16.6, -2.8, 0.7, P.steel, { sw: 0 }) + circle(15.6, -2.8, 0.7, P.steel, { sw: 0 }) + rect(11.4, -36, 2, 4, c, { sw: 0.6 });
    },
  },
  'electric-scooter': {
    w: 50, h: 58, grip: [16, -56], ground: true, label: 'Electric scooter',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return capsule([[18, -8], [15, -54]], 1.8, c) + capsule([[9, -55], [21, -55]], 1, c) + capsule([[7, -55], [10, -55]], 2, INK) + capsule([[20, -55], [23, -55]], 2, INK)
        + rect(12.6, -56.6, 4.4, 2.4, INK, { rx: 0.5, sw: 0.7 }) + rect(13.2, -56.1, 3.2, 1.4, P.sea, { sw: 0 })
        + circle(17.6, -46, 1.6, P.white, { sw: 0.8 }) + circle(17.6, -46, 0.9, P.glow, { sw: 0 })
        + rect(-20, -11, 34, 5, c, { rx: 1.6 }) + rect(-17, -10.4, 26, 1, P.dark, { sw: 0, op: 0.6 }) + ln(-14, -8, 6, -8, 0.6, P.sea)
        + path('M-24 -10Q-24 -16 -18 -16L-16 -11Z', c, { sw: 1 }) + path('M14 -12Q20 -16 25 -10', 'none', { sw: 1.4, stroke: c })
        + wheel(-20, -5, 5, { tyre: 2, disc: P.steel }) + wheel(20, -5, 5, { tyre: 2, disc: P.steel }) + capsule([[6, -6], [9, -1]], 0.5, P.steel)
        + circle(-22.6, -14, 0.8, P.red, { sw: 0.4 });
    },
  },
  skateboard: {
    w: 36, h: 9, grip: [0, -6], label: 'Skateboard',
    draw: (o = {}) => {
      const c = o.color || P.mustard;
      return path('M-15 -7Q-18 -7 -18 -9L-17 -9Q-16 -8 -14 -8L14 -8Q16 -8 17 -9L18 -9Q18 -7 15 -7Z', INK, { sw: 0.8 })
        + path('M-15 -5.6Q-18.6 -5.6 -18 -9.4L-17 -9.2Q-16.4 -7 -14 -7L14 -7Q16.4 -7 17 -9.2L18 -9.4Q18.6 -5.6 15 -5.6Z', c)
        + ln(-14, -6.3, 14, -6.3, 0.5, mix(c, INK, 0.3)) + [-10, 10].map(x => poly([[x - 2.6, -5.6], [x + 2.6, -5.6], [x + 1.4, -3.4], [x - 1.4, -3.4]], P.steel, { sw: 0.8 })
          + circle(x - 2.4, -2.2, 2.2, P.white, { sw: 0.9 }) + circle(x - 2.4, -2.2, 0.7, P.gray, { sw: 0 }) + circle(x + 2.4, -2.2, 2.2, P.cream, { sw: 0.9 })).join('');
    },
  },
  'roller-skates': {
    w: 24, h: 16, grip: [-5, -15], label: 'Roller skates (pair)',
    draw: (o = {}) => {
      const c = o.color || P.white, acc = P.rose;
      const skate = (dx, col) => mv(dx, 0, path('M-8 -4.6L-8 -14.6Q-5 -15.8 -3 -14.6L-2.6 -9Q0 -8.4 2.6 -7.4Q4 -6.6 4 -4.6Z', col)
        + ln(-3, -14, -1.6, -9, 0.4) + rep(4, i => ln(-3.4 + i * 0.6, -13 + i * 1.3, -1.8 + i * 0.7, -12.4 + i * 1.3, 0.6, acc))
        + rect(-8.6, -4.8, 13, 1.6, P.dark, { rx: 0.6, sw: 0.8 }) + ellipse(4.8, -3.6, 1.2, 1, acc, { sw: 0.7 })
        + [-6.6, -4, -0.4, 2.2].map(x => circle(x, -1.6, 1.6, acc, { sw: 0.8 }) + circle(x, -1.6, 0.5, P.white, { sw: 0 })).join(''));
      return skate(-4, mix(c, P.gray, 0.25)) + skate(5, c);
    },
  },
  tricycle: {
    w: 40, h: 34, grip: [8, -32], ground: true, label: "Child's tricycle",
    draw: (o = {}) => {
      const c = o.color || P.red;
      return wheel(-12, -5, 5, { tyre: 1.4, spokes: 0, disc: P.white }) + capsule([[-16, -6], [10, -15]], 1.6, c)
        + wheel(12, -9, 9, { tyre: 1.8, spokes: 6 }) + capsule([[12, -9], [9, -28]], 1.4, c) + capsule([[9, -28], [10, -31], [6, -32]], 0.9, P.steel)
        + capsule([[6, -32], [4.6, -32]], 1.6, P.white) + path('M4.4 -32Q2 -30 1 -27M4.4 -32Q3 -29 3.4 -26', 'none', { sw: 0.6, stroke: P.sky })
        + rect(-10, -19, 9, 4, P.dark, { rx: 1.8 }) + capsule([[-6, -15], [-8, -10]], 1, c)
        + capsule([[12, -9], [15, -6]], 0.6, P.dark) + rect(14, -6.8, 3, 1.2, P.dark, { sw: 0.5 }) + wheel(-7, -5, 5, { tyre: 1.4, spokes: 0, disc: P.white });
    },
  },
  rollator: {
    w: 34, h: 52, grip: [-8, -50], ground: true, label: 'Rollator walker',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return capsule([[-12, -3.4], [-6, -48], [-9, -50]], 1.2, c) + capsule([[12, -3.4], [6, -46]], 1.2, c) + capsule([[-6, -46], [6, -46]], 1, c)
        + capsule([[-10, -50], [-14, -50]], 2, P.dark) + capsule([[-6, -46], [-2, -42], [-8, -40]], 0.4, P.dark)
        + rect(-10, -30, 20, 2.6, P.dark, { rx: 1 }) + path('M-8 -26L8 -26L7 -16L-7 -16Z', P.navy, { sw: 1 }) + ln(-7, -21, 7, -21, 0.5, undefined, 0.4)
        + circle(-12, -3.4, 3.4, P.dark, { sw: 0.9 }) + circle(12, -3.4, 3.4, P.dark, { sw: 0.9 }) + circle(-12, -3.4, 1, P.gray, { sw: 0 }) + circle(12, -3.4, 1, P.gray, { sw: 0 });
    },
  },
  wagon: {
    w: 60, h: 34, grip: [40, -32], ground: true, label: "Child's pull wagon",
    draw: (o = {}) => {
      const c = o.color || P.red;
      return capsule([[18, -6], [40, -32]], 0.9, P.dark) + capsule([[38, -33], [42, -31]], 1.6, P.dark)
        + poly([[-20, -18], [20, -18], [18, -7], [-18, -7]], c) + rect(-21, -19.4, 42, 2, mix(c, P.white, 0.2), { rx: 0.8 }) + ln(-16, -10, 16, -10, 0.5, undefined, 0.35)
        + text(0, -11.8, 'FLYER', { size: 3.6, weight: 'bold', fill: P.white }) + circle(4, -22, 3, P.orange, { sw: 0.8 }) + rect(-12, -24, 8, 5, P.white, { sw: 0.7 })
        + wheel(-12, -4, 4, { tyre: 1.4, disc: P.white }) + wheel(12, -4, 4, { tyre: 1.4, disc: P.white });
    },
  },
  'car-tire': {
    w: 30, h: 30, grip: [0, -28], ground: true, label: 'Car tyre',
    draw: () => circle(0, -15, 15, P.dark, { sw: 1.4 }) + rep(20, i => rot(i * 18, 0, -15, rect(-1.3, -30, 2.6, 2.4, mix(P.dark, INK, 0.5), { sw: 0 })))
      + circle(0, -15, 12, 'none', { sw: 0.5, stroke: P.gray }) + circle(0, -15, 8.2, P.concrete, { sw: 1.2 }) + circle(0, -15, 8.2, mix(P.dark, P.concrete, 0.3), { sw: 0 })
      + circle(0, -15, 8.2, 'none', { sw: 1.2 }) + path('M-10 -22Q-6 -27 0 -27', 'none', { sw: 1, stroke: P.white, op: 0.3 }),
  },
  'motorcycle-helmet': {
    w: 14, h: 14, grip: [1, -1], label: 'Motorcycle helmet',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return path('M-6.6 -2Q-7.6 -13 0.6 -13.4Q7 -13.4 7 -6L6.6 -1.4Q3 -0.4 -1 -0.6Q-5 -0.6 -6.6 -2Z', c)
        + path('M-1 -9.4Q3 -10.4 6.8 -9L7 -5Q3 -4.4 -0.6 -5.2Z', mix(P.navy, INK, 0.3)) + path('M0.6 -8.8Q3 -9.4 5 -9', 'none', { sw: 0.6, stroke: P.white, op: 0.6 })
        + rect(1.6, -4.4, 4.6, 1.6, P.dark, { sw: 0.6, rx: 0.5 }) + rep(3, i => ln(2.4 + i * 1.3, -4, 2.4 + i * 1.3, -3.2, 0.4, P.gray))
        + path('M-6 -6Q-3 -6.4 -1 -5.2', 'none', { sw: 0.6 }) + path('M-4.6 -10.6Q-2 -12.6 1.6 -12.6', 'none', { sw: 1, stroke: P.white, op: 0.45 })
        + circle(-1, -7.4, 0.5, P.steel, { sw: 0.4 });
    },
  },
  'u-lock': {
    w: 9, h: 15, grip: [0, -2.4], label: 'Bike U-lock',
    draw: (o = {}) => {
      const c = o.color || P.yellow;
      return capsule([[-3, -4], [-3, -11.4], ...arc(0, -11.4, 3, 3, 180, 360, 8).slice(1), [3, -4]], 1.3, P.steel)
        + rect(-4.4, -4.6, 8.8, 4, c, { rx: 1.6 }) + rect(-4.4, -2, 8.8, 1.4, mix(c, INK, 0.3), { sw: 0.6, rx: 0.6 }) + circle(2.4, -2.8, 0.6, P.steel, { sw: 0.4 }) + ln(2.4, -3.1, 2.4, -2.5, 0.4)
        + capsule([[-3, -8], [-3, -11]], 1.3, mix(c, P.white, 0.2));
    },
  },
  'chain-lock': {
    w: 16, h: 12, grip: [0, -10], label: 'Bike chain lock',
    draw: (o = {}) => {
      const c = o.color || P.dark, loop = [[-3.4, -3.6], ...arc(1, -6, 6.6, 4.6, 160, 380, 14), [-0.6, -2]];
      return capsule(loop, 1.1, c) + loop.slice(1, -1).map(([x, y], i) => i % 2 ? ellipse(x, y, 0.5, 0.3, P.gray, { sw: 0 }) : '').join('')
        + capsule(arc(-2, -3.6, 1.5, 1.8, 180, 360, 6), 0.6, P.steel) + rect(-4, -3.8, 4, 3.8, P.steel, { rx: 0.7, sw: 0.9 }) + circle(-2, -1.9, 0.45, INK, { sw: 0 })
        + ln(-3.4, -3.2, -3.4, -0.6, 0.6, P.white, 0.5);
    },
  },
  'bike-pump': {
    w: 12, h: 36, grip: [0, -34], label: 'Floor bike pump',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      return capsule([[-4.6, -35], [4.6, -35]], 1.4, P.dark) + capsule([[0, -35], [0, -28]], 0.5, P.steel)
        + rect(-1.8, -28, 3.6, 25, c, { rx: 0.8 }) + circle(0, -8, 2.4, P.white, { sw: 0.8 }) + ln(0, -8, 1.2, -9.2, 0.5, P.red)
        + path('M1.8 -26Q6 -24 5 -14Q4 -6 3 -2', 'none', { sw: 0.9 }) + rect(-6, -2, 12, 2, P.dark, { rx: 0.5 })
        + ln(-1, -26, -1, -12, 0.6, P.white, 0.5);
    },
  },
  // ======================================================================
  // ---- transit odds -----------------------------------------------------
  'transit-map': {
    w: 40, h: 52, grip: [0, -26], label: 'Framed transit map poster',
    draw: () => {
      const lines = [[P.red, 'M-6 -46L-6 -30Q-6 -24 -2 -20L-2 -6'], [P.blue, 'M-14 -40L-8 -34Q-4 -30 4 -30L14 -30'], [P.green, 'M8 -46L8 -36Q8 -30 4 -26L-10 -12'],
        [P.orange, 'M-14 -16L0 -16Q6 -16 10 -12L14 -8'], [P.yellow, 'M2 -46L2 -38Q2 -32 -4 -28L-12 -24'], [P.plum, 'M14 -40Q8 -40 6 -34']];
      return rect(-19, -51, 38, 50, P.dark, { rx: 0.6 }) + rect(-17, -49, 34, 46, P.white, { sw: 0.8 })
        + path('M-17 -49L-12 -49Q-10 -40 -13 -30Q-15 -20 -12 -12L-17 -3Z', mix(P.sky, P.white, 0.3), { sw: 0 }) + path('M10 -49L17 -49L17 -3L13 -3Q8 -14 12 -26Q16 -38 10 -49Z', mix(P.sky, P.white, 0.3), { sw: 0 })
        + rect(-4, -46, 6, 10, mix(P.sage, P.white, 0.3), { sw: 0.4 })
        + lines.map(([c, d]) => path(d, 'none', { sw: 1.4, stroke: c })).join('')
        + [[-6, -40], [-2, -20], [-2, -10], [-8, -34], [4, -30], [8, -40], [-4, -18], [0, -16], [10, -12], [2, -42], [-12, -24]].map(([x, y]) => circle(x, y, 0.7, P.white, { sw: 0.5 })).join('')
        + rect(-17, -7, 34, 4, P.dark, { sw: 0 }) + text(0, -4.3, 'SUBWAY MAP', { size: 2.6, fill: P.white, weight: 'bold' });
    },
  },
  'bus-schedule': {
    w: 9, h: 12, grip: [0, -3], label: 'Bus timetable card',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      return poly([[-4.4, 0], [4.4, 0], [4.4, -11.4], [-4.4, -11.4]], P.white) + rect(-4.4, -11.4, 8.8, 2.8, c, { sw: 0.7 })
        + text(0, -9.4, 'BUS M15', { size: 1.4, fill: P.white, weight: 'bold' }) + rep(6, i => ln(-3.8, -7.4 + i * 1.1, 3.8, -7.4 + i * 1.1, 0.3, undefined, 0.6))
        + ln(-1.2, -8, -1.2, -1, 0.3) + ln(1.4, -8, 1.4, -1, 0.3) + rep(6, i => ln(-3.4, -6.8 + i * 1.1, -1.8, -6.8 + i * 1.1, 0.35) + ln(-0.6, -6.8 + i * 1.1, 0.8, -6.8 + i * 1.1, 0.35) + ln(2, -6.8 + i * 1.1, 3.6, -6.8 + i * 1.1, 0.35))
        + ln(0, -11.4, 0, 0, 0.4, undefined, 0.4);
    },
  },
  'platform-bench': {
    w: 92, h: 36, grip: [0, -20], ground: true, label: 'Subway platform bench',
    draw: () => {
      const W = mix(P.wood, P.mustard, 0.25), D = P.woodDark, st = P.steel;
      return [-38, 0, 38].map(x => capsule([[x - 4, -0.6], [x, -18], [x + 4, -0.6]], 1.4, P.dark)).join('')
        + rect(-46, -34, 92, 10, W, { rx: 1 }) + ln(-44, -29, 44, -29, 0.5, D, 0.6) + rep(5, i => path(`M${-40 + i * 18} -32Q${-36 + i * 18} -30 ${-32 + i * 18} -32`, 'none', { sw: 0.4, stroke: D, op: 0.6 }))
        + rect(-46, -21, 92, 4, mix(W, P.white, 0.2), { rx: 0.8 }) + rect(-46, -18, 92, 2.4, W, { rx: 0.6 })
        + [-15, 15].map(x => capsule([[x, -18], [x, -26], [x + 3, -26]], 1.3, st)).join('')
        + text(0, -27.2, 'NO LYING DOWN', { size: 2.6, fill: D }) + rep(6, i => circle(-42 + i * 16.8, -19, 0.5, P.steel, { sw: 0.3 }));
    },
  },
  'fare-machine': {
    w: 32, h: 70, grip: [0, -40], ground: true, label: 'Fare card vending machine',
    draw: (o = {}) => {
      const c = o.color || P.steel, dk = mix(c, INK, 0.35), lt = mix(c, P.white, 0.3);
      return rect(-15, -64, 30, 64, c, { rx: 1 }) + rect(-15, -70, 30, 7, P.dark, { rx: 1 }) + text(0, -65, 'FARES', { size: 4.4, fill: P.white, weight: 'bold' })
        + rect(-11, -60, 22, 16, INK, { rx: 0.8, sw: 1 }) + rect(-10, -59, 20, 14, P.sky, { sw: 0 })
        + text(0, -55, 'Select', { size: 2.6 }) + rect(-8, -53, 7, 3, P.yellow, { sw: 0.5, rx: 0.4 }) + rect(1, -53, 7, 3, P.white, { sw: 0.5, rx: 0.4 }) + rect(-8, -49, 16, 3, P.green, { sw: 0.5, rx: 0.4 })
        + rect(-11, -41, 6, 6, P.yellow, { sw: 0.7, rx: 0.4 }) + rect(-9.6, -39, 3.2, 0.8, INK, { sw: 0 }) + text(-8, -34, 'CARD', { size: 1.4 })
        + rect(-3, -41, 6, 6, P.white, { sw: 0.7, rx: 0.4 }) + circle(0, -38, 1, INK, { sw: 0 }) + text(0, -34, 'COINS', { size: 1.4 })
        + rect(5, -41, 6, 6, P.green, { sw: 0.7, rx: 0.4 }) + rect(5.6, -38.6, 4.8, 0.8, INK, { sw: 0 }) + text(8, -34, 'BILLS', { size: 1.4 })
        + rect(-11, -30, 22, 10, lt, { sw: 0.8, rx: 0.4 }) + rep(12, i => rect(-9.6 + (i % 4) * 2.4, -28.6 + Math.floor(i / 4) * 2.6, 1.8, 1.8, P.white, { sw: 0.4, rx: 0.3 }))
        + rect(1, -29, 9, 3, P.dark, { sw: 0.6 }) + rect(-8, -16, 16, 7, dk, { sw: 0.8, rx: 2 }) + ln(-6, -12, 6, -12, 0.5, P.gray)
        + rect(-15.6, -2, 31.2, 2, dk, { rx: 0.5 }) + ln(-13, -62, -13, -4, 1, P.white, 0.35);
    },
  },
  'station-sign': {
    w: 66, h: 14, grip: [0, -13], label: 'Subway station sign',
    draw: (o = {}) => {
      const t = o.text || '14 St', lines = o.lines || [['A', P.blue], ['C', P.blue], ['E', P.blue], ['L', P.gray]];
      return capsule([[-24, -14], [-24, -12]], 0.6, P.dark) + capsule([[24, -14], [24, -12]], 0.6, P.dark)
        + rect(-32, -12, 64, 12, INK, { rx: 0.4 }) + ln(-31, -10.6, 31, -10.6, 0.6, P.white)
        + text(-29, -3.4, t, { size: 6.4, fill: P.white, anchor: 'start', font: "'Helvetica Neue',Arial,sans-serif", weight: 'bold' })
        + lines.map(([l, c], i) => circle(4 + i * 7, -5, 3, c, { sw: 0 }) + text(4 + i * 7, -3.6, l, { size: 4, fill: l === 'L' ? INK : P.white, weight: 'bold', font: "'Helvetica Neue',Arial,sans-serif" })).join('');
    },
  },
  'help-point': {
    w: 16, h: 72, grip: [0, -40], ground: true, label: 'Platform help point',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      return rect(-6, -60, 12, 60, c, { rx: 1.6 }) + rect(-7, -2, 14, 2, P.dark, { rx: 0.5 }) + ln(-3.6, -58, -3.6, -4, 1, P.white, 0.4)
        + circle(0, -64, 5, mix(c, P.glow, 0.25)) + ellipse(0, -60.4, 5.6, 1.2, P.dark, { sw: 0.8 }) + path('M-2.6 -66Q-1.6 -68 0 -68.2', 'none', { sw: 0.8, stroke: P.white, op: 0.7 })
        + rect(-4.4, -52, 8.8, 6, P.white, { sw: 0.7, rx: 0.4 }) + text(0, -48.2, 'HELP', { size: 3, weight: 'bold', fill: c })
        + rep(12, i => circle(-2.4 + (i % 4) * 1.6, -42 + Math.floor(i / 4) * 1.6, 0.4, INK, { sw: 0 }))
        + circle(0, -33, 3, P.red, { sw: 1 }) + circle(0, -33, 2, mix(P.red, P.white, 0.2), { sw: 0.5 }) + text(0, -27.6, 'EMERGENCY', { size: 1.4, fill: P.white, weight: 'bold' })
        + circle(0, -22, 2, P.green, { sw: 0.8 }) + text(0, -17.4, 'INFO', { size: 1.4, fill: P.white, weight: 'bold' });
    },
  },

  // ======================================================================
  // ---- park, beach, backyard --------------------------------------------
  'picnic-blanket': {
    w: 62, h: 16, grip: [0, -8], ground: true, label: 'Picnic blanket (spread)',
    draw: (o = {}) => {
      const c = o.color || P.red, q = [[-30, 0], [30, 0], [22, -14], [-22, -14]], n = 10, m = 5;
      let cells = '';
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2 === 0) cells += poly([quadPt(q, i / n, j / m), quadPt(q, (i + 1) / n, j / m), quadPt(q, (i + 1) / n, (j + 1) / m), quadPt(q, i / n, (j + 1) / m)], c, { sw: 0, op: 0.85 });
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2 === 1 && i % 2 === 0) cells += poly([quadPt(q, i / n, j / m), quadPt(q, (i + 1) / n, j / m), quadPt(q, (i + 1) / n, (j + 1) / m), quadPt(q, i / n, (j + 1) / m)], mix(c, P.white, 0.55), { sw: 0 });
      return poly(q, P.white) + cells + poly(q, 'none', { sw: 1.4 }) + path('M30 0Q32 -2 29 -2.4', 'none', { sw: 0.8 }) + path('M-30 0Q-31 -3 -27.6 -3.4', 'none', { sw: 0.8 });
    },
  },
  'picnic-basket': {
    w: 24, h: 22, grip: [0, -20.5], label: 'Picnic basket',
    draw: () => {
      const wk = mix(P.wood, P.sand, 0.35), dk = P.woodDark;
      return capsule(arc(0, -12, 7, 8.6, 180, 360, 10), 1.1, dk)
        + poly([[-10, 0], [10, 0], [11, -11], [-11, -11]], wk) + rep(4, i => ln(-10.3, -2.2 - i * 2.4, 10.3, -2.2 - i * 2.4, 0.5, dk, 0.8))
        + rep(10, i => ln(-9 + i * 2, -0.3, -9.9 + i * 2.2, -10.7, 0.4, dk, 0.5))
        + path('M-6 -11.4L-4 -9L-2 -11.4L0 -9L2 -11.4Z', P.red, { sw: 0.6 }) + rep(2, i => ln(-5 + i * 3, -11.2, -3.4 + i * 3, -9.6, 0.4, P.white))
        + poly([[-11.6, -11], [-0.6, -11], [-0.6, -13.4], [-11, -13.4]], mix(wk, P.white, 0.15)) + poly([[0.6, -11], [11.6, -11], [11, -13.4], [0.6, -13.4]], mix(wk, P.white, 0.15))
        + rect(-1, -10.6, 2, 3, dk, { sw: 0.6, rx: 0.3 });
    },
  },
  cooler: {
    w: 30, h: 22, grip: [0, -20], label: 'Picnic cooler',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      return capsule([[-11, -16], [-11, -20.6], [11, -20.6], [11, -16]], 1.4, P.white)
        + rect(-14, -15, 28, 15, c, { rx: 2 }) + rect(-14.6, -17.4, 29.2, 4, P.white, { rx: 1.4 }) + ln(-13, -14.8, 13, -14.8, 0.5, undefined, 0.4)
        + rect(-13, -1.4, 26, 1.4, mix(c, INK, 0.3), { sw: 0.6, rx: 0.5 }) + rect(-6, -11, 12, 5, P.white, { sw: 0.6, rx: 0.6 }) + text(0, -7.6, 'ICY', { size: 3, weight: 'bold', fill: c })
        + circle(11, -3, 0.8, P.white, { sw: 0.5 }) + ln(-12, -12, -12, -3, 1, P.white, 0.4) + circle(-11, -18.4, 0.6, c, { sw: 0.4 }) + circle(11, -18.4, 0.6, c, { sw: 0.4 });
    },
  },
  'beach-chair': {
    w: 34, h: 34, grip: [-14, -32], ground: true, label: 'Folding beach chair',
    draw: (o = {}) => {
      const c = o.color || P.blue, fr = P.steel;
      const sling = path('M-14 -32Q-10 -18 -5 -10Q0 -6 12 -8L13 -10.4Q2 -8.6 -2 -12Q-8 -20 -11.4 -33Z', P.white);
      return capsule([[-12, -0.6], [6, -12]], 1, fr) + capsule([[12, -0.6], [-4, -10]], 1, fr)
        + sling + rep(3, i => path(`M${-13.3 + i * 0.9} -32.4Q${-9.4 + i * 0.9} -18.6 ${-4.6 + i * 0.6} -10.4Q0 -6.6 ${12.2} ${-8.6 - i * 0.6}`, 'none', { sw: 0.7, stroke: c }))
        + sling.replace(P.white, 'none') + capsule([[-14.4, -33], [-4, -11], [13, -9]], 1, fr) + capsule([[-8, -21], [4, -17]], 0.8, P.wood);
    },
  },
  'beach-umbrella': {
    w: 70, h: 86, grip: [0, -40], ground: true, label: 'Beach umbrella',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return ellipse(0, -1, 12, 2.4, P.sand, { sw: 1 }) + rot(-6, 0, 0, capsule([[0, -1], [0, -72]], 1.1, P.white) + canopy(0, -84, 34, 14, [c, P.white], 10)
        + rep(10, i => circle(-34 + i * 6.8 + 3.4, -70 + 0.4, 0.4, INK, { sw: 0 })))
        + rep(5, i => circle(-8 + i * 4, -1.6 + (i % 2) * 0.8, 0.4, P.woodDark, { sw: 0 }));
    },
  },
  'beach-towel': {
    w: 30, h: 10, grip: [0, -5], label: 'Rolled beach towel',
    draw: (o = {}) => {
      const c = o.color || P.orange;
      return rect(-13, -9.4, 26, 9, c, { rx: 4 }) + [P.white, P.blue, P.white].map((s, i) => rect(-7 + i * 7, -9.4, 3, 9, s, { sw: 0 })).join('') + rect(-13, -9.4, 26, 9, 'none', { rx: 4 })
        + ellipse(12, -4.9, 2.8, 4.4, mix(c, P.white, 0.2)) + path('M12 -4.9m-0.6 0a0.6 0.6 0 1 1 1.2 0a1.4 1.4 0 1 1 -2.8 0a2.2 2.4 0 1 1 4.4 0', 'none', { sw: 0.5 })
        + rep(5, i => ln(-14 - (i % 2) * 0.6, -8.4 + i * 1.8, -13, -8.4 + i * 1.8, 0.5));
    },
  },
  frisbee: {
    w: 13, h: 4, grip: [5.4, -2], label: 'Flying disc',
    draw: (o = {}) => {
      const c = o.color || P.yellow;
      return path('M-6.4 -1.8Q-6.4 -0.2 0 -0.2Q6.4 -0.2 6.4 -1.8Z', mix(c, INK, 0.2)) + ellipse(0, -2, 6.4, 1.8, c) + ellipse(0, -2.2, 4.2, 1, 'none', { sw: 0.5, op: 0.6 })
        + path('M-3 -3Q0 -3.5 3 -3', 'none', { sw: 0.6, stroke: P.white, op: 0.7 });
    },
  },
  'sand-bucket': {
    w: 16, h: 18, grip: [0, -14], label: 'Sand pail and spade',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      return capsule([[3, -10], [6.6, -17]], 0.7, P.red) + poly([[1.6, -9], [4.6, -10.4], [5, -6], [2.6, -5]], P.red, { sw: 0.8 })
        + capsule(arc(0, -10, 6, 4.6, 180, 360, 8), 0.4, P.yellow)
        + poly([[-4.8, 0], [4.8, 0], [6, -10], [-6, -10]], c) + rect(-6.4, -11, 12.8, 1.6, mix(c, P.white, 0.2), { rx: 0.6 })
        + poly([[-3, -3], [-1, -3], [-1, -6], [-2, -7], [-3, -6]], P.yellow, { sw: 0.5 }) + poly([[0, -3], [3, -3], [3, -6], [1.5, -7.6], [0, -6]], P.yellow, { sw: 0.5 })
        + ellipse(-6, -10, 0.7, 0.7, P.yellow, { sw: 0.4 }) + ellipse(6, -10, 0.7, 0.7, P.yellow, { sw: 0.4 }) + ellipse(0, -10.2, 5.4, 0.6, P.sand, { sw: 0.4 });
    },
  },
  sprinkler: {
    w: 44, h: 24, grip: [0, -4], ground: true, label: 'Lawn sprinkler',
    draw: () => {
      const wet = P.sky;
      return rep(7, i => { const x = -6 + i * 2; return path(`M${x} -6Q${x * 3.2} -24 ${x * 3.6} -2`, 'none', { sw: 1.3, stroke: P.blue, dash: '1.4 0.9', op: 0.7 }); })
        + rep(9, i => circle(-20 + i * 5, -1.4 - (i % 3), 0.6, wet, { sw: 0 }))
        + capsule([[-10, -1.4], [10, -1.4]], 1.4, P.green) + rect(-8, -5.6, 16, 1.6, P.steel, { sw: 0.8, rx: 0.6 }) + rep(8, i => circle(-6.8 + i * 1.94, -5.6, 0.3, INK, { sw: 0 }))
        + capsule([[-9, -4.8], [-9, -2]], 0.8, P.yellow) + capsule([[9, -4.8], [9, -2]], 0.8, P.yellow) + capsule([[-10, -1.4], [-20, -0.8]], 1.2, P.green);
    },
  },
  'hose-reel': {
    w: 32, h: 36, grip: [-12, -34], ground: true, label: 'Garden hose reel cart',
    draw: (o = {}) => {
      const c = o.color || P.green, fr = P.dark;
      return capsule([[-10, -2], [-12, -34], [-8, -34]], 1.1, fr) + capsule([[8, -2], [6, -22]], 1, fr)
        + circle(-1, -17, 11, mix(c, INK, 0.25)) + rep(7, i => circle(-1, -17, 10.4 - i * 1.1, 'none', { sw: 0.5, stroke: mix(c, P.white, 0.3) })) + circle(-1, -17, 3, P.yellow, { sw: 0.8 })
        + capsule([[-1, -17], [-1, -24]], 0.6, P.dark) + capsule([[-1, -24], [2, -24]], 1, P.yellow)
        + path('M9 -12Q16 -10 14 -2', 'none', { sw: 1.6, stroke: INK }) + path('M9 -12Q16 -10 14 -2', 'none', { sw: 1, stroke: c }) + rect(12.6, -2.6, 3, 2, P.mustard, { sw: 0.6 })
        + wheel(-10, -3, 3, { tyre: 1.2, disc: P.steel }) + wheel(8, -3, 3, { tyre: 1.2, disc: P.steel });
    },
  },
  'portable-grill': {
    w: 28, h: 30, grip: [0, -26], ground: true, label: 'Portable kettle grill',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return capsule([[-6, -8], [-9, -0.5]], 0.7, c) + capsule([[6, -8], [9, -0.5]], 0.7, c) + capsule([[0, -8], [0, -0.5]], 0.7, c)
        + path('M-11 -14Q-11 -6 0 -6Q11 -6 11 -14Z', c) + ln(-11, -14, 11, -14, 1) + path('M-11 -14.4Q-11 -24 0 -24Q11 -24 11 -14.4Z', c)
        + capsule([[-3, -25.6], [3, -25.6]], 1, P.wood) + capsule([[-2.4, -24], [-2.4, -25.6]], 0.4, P.steel) + capsule([[2.4, -24], [2.4, -25.6]], 0.4, P.steel)
        + rep(3, i => ellipse(-4 + i * 4, -18, 1.2, 0.5, P.gray, { sw: 0.4 })) + path('M-6 -22Q-4 -23.4 -1 -23.6', 'none', { sw: 0.8, stroke: P.white, op: 0.4 })
        + path('M-6 -26Q-8 -28 -6 -30M5 -26Q3 -28.6 5.6 -30', 'none', { sw: 0.8, op: 0.4 });
    },
  },
  'lawn-chair': {
    w: 32, h: 42, grip: [-12, -40], ground: true, label: 'Webbed folding lawn chair',
    draw: (o = {}) => {
      const c = o.color || P.green, c2 = mix(c, P.white, 0.6), fr = P.steel;
      const hstrap = (y, col) => capsule([[-11.4, y], [11.4, y]], 2.4, col);
      const vstrap = (x, y0, y1, col) => capsule([[x, y0], [x, y1]], 2.4, col);
      return capsule([[-12, -18], [-4, -0.6]], 1, fr) + capsule([[12, -18], [4, -0.6]], 1, fr) + capsule([[-12, -20], [-12, -0.6]], 1, fr) + capsule([[12, -20], [12, -0.6]], 1, fr)
        + rep(5, i => hstrap(-38 + i * 3.6, i % 2 ? c2 : c)) + [-6, 0, 6].map((x, i) => vstrap(x, -39, -23, i % 2 ? c : c2)).join('')
        + rep(5, i => i % 2 ? hstrap(-38 + i * 3.6, c2) : '').replace(/^/, '')
        + poly([[-12, -22], [12, -22], [14, -16], [-14, -16]], c2) + rep(3, i => capsule([[-11 - i * 0.8, -20.6 + i * 2], [11 + i * 0.8, -20.6 + i * 2]], 1.6, i % 2 ? c2 : c))
        + capsule([[-12, -21], [-12, -40], [12, -40], [12, -21]], 1.1, fr) + capsule([[-14, -16], [14, -16]], 1.1, fr)
        + capsule([[-12, -28], [-15, -28], [-15, -18]], 1.1, fr) + capsule([[12, -28], [15, -28], [15, -18]], 1.1, fr)
        + capsule([[-15.6, -28], [-13, -28]], 1.8, P.white) + capsule([[13, -28], [15.6, -28]], 1.8, P.white);
    },
  },
  sled: {
    w: 40, h: 12, grip: [-18, -10], label: 'Plastic toboggan sled',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return path('M-16 -2L12 -2Q19 -2 19 -8Q19 -11 16 -11Q16 -6 12 -5L-16 -5Q-18 -5 -18 -3.5Q-18 -2 -16 -2Z', c)
        + path('M-16 -5L12 -5Q16 -6 16 -11', 'none', { sw: 0.6, stroke: P.white, op: 0.5 }) + rep(3, i => rect(-12 + i * 9, -4.4, 4, 1.4, mix(c, INK, 0.35), { sw: 0, rx: 0.6 }))
        + path('M17 -9Q8 -16 -2 -10Q-10 -6 -18 -10', 'none', { sw: 0.7, stroke: P.yellow }) + circle(-18, -10, 0.8, P.yellow, { sw: 0.5 });
    },
  },
  'swim-ring': {
    w: 22, h: 22, grip: [0, -20.5], label: 'Inflatable swim ring',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return circle(0, -11, 10.6, P.white) + rep(4, i => rot(i * 90 + 20, 0, -11, path('M0 -21.6A10.6 10.6 0 0 1 7.5 -18.5L3.68 -14.68A5.2 5.2 0 0 0 0 -16.2Z', c, { sw: 0 })))
        + circle(0, -11, 10.6, 'none') + circle(0, -11, 5.2, P.cream, { sw: 1.4 }) + path('M-6 -18Q-3 -20 1 -20', 'none', { sw: 1, stroke: P.white, op: 0.7 }) + rect(7.4, -6.2, 1.8, 1.4, P.white, { sw: 0.5, rx: 0.4 });
    },
  },
  // ======================================================================
  // ---- sport ------------------------------------------------------------
  'soccer-ball': {
    w: 13, h: 13, grip: [0, -6.5], label: 'Soccer ball',
    draw: () => {
      const R = 6.5, cy = -6.5;
      const pent = (cx, cyy, r, a0) => poly(Array.from({ length: 5 }, (_, i) => {
        const a = (a0 + i * 72) * Math.PI / 180; let x = cx + r * Math.cos(a), y = cyy + r * Math.sin(a);
        const d = Math.hypot(x, y - cy); if (d > R) { x = x * R / d; y = cy + (y - cy) * R / d; }
        return [+x.toFixed(2), +y.toFixed(2)];
      }), INK, { sw: 0 });
      let s = circle(0, cy, R, P.white) + pent(0, cy, 1.9, -90);
      for (let i = 0; i < 5; i++) {
        const a = (-90 + i * 72) * Math.PI / 180, b = (-54 + i * 72) * Math.PI / 180;
        s += ln(1.9 * Math.cos(a), cy + 1.9 * Math.sin(a), 3.6 * Math.cos(a), cy + 3.6 * Math.sin(a), 0.5)
          + pent(6 * Math.cos(b), cy + 6 * Math.sin(b), 1.9, -54 + i * 72 + 180)
          + ln(3.6 * Math.cos(a), cy + 3.6 * Math.sin(a), 4.4 * Math.cos(a - 0.6), cy + 4.4 * Math.sin(a - 0.6), 0.5) + ln(3.6 * Math.cos(a), cy + 3.6 * Math.sin(a), 4.4 * Math.cos(a + 0.6), cy + 4.4 * Math.sin(a + 0.6), 0.5);
      }
      return s + circle(0, cy, R, 'none') + path('M-4.4 -10Q-3 -11.8 -1 -12.3', 'none', { sw: 0.8, stroke: P.white, op: 0.6 });
    },
  },
  football: {
    w: 17, h: 10, grip: [0, -5], label: 'American football',
    draw: (o = {}) => {
      const c = o.color || mix(P.woodDark, P.brick, 0.3);
      return path('M-8.4 -5Q-5 -10 0 -10Q5 -10 8.4 -5Q5 0 0 0Q-5 0 -8.4 -5Z', c) + path('M-6.2 -8.2Q-6.8 -5 -6.2 -1.8M6.2 -8.2Q6.8 -5 6.2 -1.8', 'none', { sw: 0.9, stroke: P.white })
        + ln(-3, -7.4, 3, -7.4, 0.7, P.white) + rep(5, i => ln(-2 + i, -8.2, -2 + i, -6.6, 0.6, P.white)) + path('M-8.4 -5Q-5 -10 0 -10Q5 -10 8.4 -5', 'none', { sw: 0.5, op: 0.4 })
        + path('M-4 -2Q0 -1 4 -2', 'none', { sw: 0.4, op: 0.5 });
    },
  },
  baseball: {
    w: 4.6, h: 4.6, grip: [0, -2.3], label: 'Baseball',
    draw: () => circle(0, -2.3, 2.3, P.white) + path('M-1.2 -4.3Q0 -2.3 -1.2 -0.3M1.2 -4.3Q0 -2.3 1.2 -0.3', 'none', { sw: 0.5, stroke: P.red })
      + rep(4, i => ln(-0.85 + (i % 2 ? 0 : 0) , -3.7 + i * 0.95, -0.35, -3.7 + i * 0.95 - 0.2, 0.35, P.red) + ln(0.35, -3.7 + i * 0.95 - 0.2, 0.85, -3.7 + i * 0.95, 0.35, P.red)),
  },
  'baseball-bat': {
    w: 5, h: 50, grip: [0, -6], label: 'Baseball bat',
    draw: (o = {}) => {
      const c = o.color || mix(P.wood, P.sand, 0.4);
      return path('M-0.8 -2L-0.8 -16Q-0.9 -28 -2.2 -40Q-2.4 -49 0 -49.4Q2.4 -49 2.2 -40Q0.9 -28 0.8 -16L0.8 -2Z', c) + ellipse(0, -1.4, 1.8, 0.9, c, { sw: 1 })
        + rep(6, i => ln(-0.8, -3 - i * 1.2, 0.8, -3.8 - i * 1.2, 0.5, P.dark)) + rect(-0.85, -10.4, 1.7, 8, 'none', { sw: 0.5 })
        + ln(-1.2, -44, -0.6, -24, 0.6, P.white, 0.5) + rect(-1.8, -38, 3.6, 2.4, 'none', { sw: 0.4, op: 0.4 }) + text(0, -32, 'SLUGGER', { size: 1.2, rot: -90, fill: P.woodDark });
    },
  },
  'baseball-glove': {
    w: 15, h: 17, grip: [-5, -6], label: 'Baseball glove',
    draw: (o = {}) => {
      const c = o.color || mix(P.wood, P.rust, 0.35), dk = mix(c, INK, 0.3);
      return path('M-6.4 -1Q-7.6 -8 -6.6 -13Q-6 -16 -4 -15.6Q-2.8 -16.6 -1.4 -16Q0 -16.8 1.4 -15.8Q3 -16 3.4 -14Q5 -13.6 4.8 -10L4.4 -6Q6.6 -9.4 7.6 -8Q8.2 -6.4 5.6 -2Q3 0.2 -1 0.2Q-5 0.2 -6.4 -1Z', c)
        + path('M-4 -15.6L-4 -8M-1.4 -16L-1.4 -8M1.4 -15.8L1.4 -8.4', 'none', { sw: 0.6, stroke: dk }) + path('M3.4 -14L4.6 -8L7.4 -8.2', 'none', { sw: 0.6, stroke: dk })
        + path('M3.6 -12Q5.6 -11 6.6 -8.6', 'none', { sw: 0.5, stroke: P.sand, dash: '0.5 0.5' }) + rep(4, i => ln(-6.2 + i * 2.6, -15.6 + (i === 0 ? 0 : -0.4), -5.4 + i * 2.6, -15.4, 0.4, P.sand))
        + path('M-5.4 -4Q-1 -2 4 -4', 'none', { sw: 0.6, stroke: dk }) + rect(-4.6, -3.2, 5, 1.6, P.dark, { sw: 0.5, rx: 0.6 }) + circle(2.6, -6.4, 2.3, P.white) + path('M1.6 -8.4Q2.6 -6.4 1.6 -4.4', 'none', { sw: 0.4, stroke: P.red });
    },
  },
  'tennis-racket': {
    w: 16, h: 40, grip: [0, -5], label: 'Tennis racket',
    draw: (o = {}) => {
      const c = o.color || P.navy;
      return rect(-1.1, -12, 2.2, 12, P.white, { rx: 0.6 }) + rep(5, i => ln(-1.1, -2 - i * 2, 1.1, -3.4 - i * 2, 0.5)) + rect(-1.3, -0.8, 2.6, 0.8, P.dark, { sw: 0.6 })
        + path('M-1 -12L-4 -18M1 -12L4 -18', 'none', { sw: 1.4, stroke: INK }) + path('M-1 -12L-4 -18M1 -12L4 -18', 'none', { sw: 0.7, stroke: c })
        + ellipse(0, -28.6, 6.4, 10.2, mix(P.white, P.yellow, 0.2), { sw: 0, op: 0.4 })
        + rep(7, i => ln(-4.2 + i * 1.4, -37.6 + Math.abs(i - 3) * 0.8, -4.2 + i * 1.4, -19.6 - Math.abs(i - 3) * 0.8, 0.35))
        + rep(11, i => { const y = -37 + i * 1.7, hw = 6.4 * Math.sqrt(Math.max(0, 1 - ((y + 28.6) / 10.2) ** 2)); return ln(-hw + 0.3, y, hw - 0.3, y, 0.35); })
        + ring(0, -28.6, 10.2, 1.4, c, 6.4) + text(0, -27.6, 'R', { size: 5, fill: P.red, weight: 'bold', op: 0.7 });
    },
  },
  'tennis-balls': {
    w: 11, h: 16, grip: [0, -8], label: 'Can of tennis balls',
    draw: () => {
      const ball = y => circle(0, y, 2.4, mix(P.yellow, P.sage, 0.35), { sw: 0.7 }) + path(`M-2 ${y - 1.2}Q0 ${y} -2 ${y + 1.2}M2 ${y - 1.2}Q0 ${y} 2 ${y + 1.2}`, 'none', { sw: 0.5, stroke: P.white });
      return ball(-2.8) + ball(-7.6) + ball(-12.4) + rect(-2.7, -15, 5.4, 15, P.white, { sw: 0, op: 0.35 }) + rect(-2.7, -15, 5.4, 15, 'none', { rx: 0.4 })
        + ln(-1.8, -14, -1.8, -1, 0.7, P.white, 0.7) + rect(-3, -16, 6, 1.6, P.red, { rx: 0.6, sw: 1 }) + rect(-2.7, -1, 5.4, 1, P.steel, { sw: 0.6 })
        + circle(6, -2.4, 2.4, mix(P.yellow, P.sage, 0.35), { sw: 0.8 }) + path('M4 -3.6Q6 -2.4 4 -1.2M8 -3.6Q6 -2.4 8 -1.2', 'none', { sw: 0.5, stroke: P.white });
    },
  },
  'jump-rope': {
    w: 16, h: 18, grip: [-5, -16], label: 'Jump rope',
    draw: (o = {}) => {
      const c = o.color || P.red;
      const rope = [[-5, -12], [-6, -5], [-3, -1.4], [2, -1], [6, -3], [6.4, -7], [4, -10], [0, -9.4], [-2, -6], [0, -3.4], [3.6, -3.6], [5, -7], [5, -12]];
      return capsule(rope, 0.7, c)
        + rot(-8, -5, -14, rect(-6, -18, 2, 6.6, P.dark, { rx: 0.9 }) + rect(-6, -12.4, 2, 1, P.steel, { sw: 0.5 }))
        + rot(10, 5, -14, rect(4, -18, 2, 6.6, P.dark, { rx: 0.9 }) + rect(4, -12.4, 2, 1, P.steel, { sw: 0.5 }));
    },
  },
  'boxing-gloves': {
    w: 18, h: 18, grip: [0, -17], label: 'Boxing gloves (pair)',
    draw: (o = {}) => {
      const c = o.color || P.red, dk = mix(c, INK, 0.3);
      const glove = (dx, flip) => mv(dx, 0, `<g transform="scale(${flip} 1)">` + rect(-3.6, -6.6, 7, 6.6, c, { rx: 0.8 }) + rect(-3.6, -3.6, 7, 1.3, P.white, { sw: 0.6 })
        + path('M-4.2 -6Q-5.8 -12 -3.8 -15.2Q-1 -17.6 3 -16.2Q5.8 -14.8 5.4 -10.4Q5.2 -7 3.6 -6Z', c) + path('M-4.4 -12.6Q-6.8 -11.6 -6 -8.4Q-5 -6.6 -3 -7.6', c, { sw: 1 })
        + path('M-2.2 -14.6Q0.8 -16 3.4 -14', 'none', { sw: 0.8, stroke: P.white, op: 0.5 }) + ln(-3.6, -6.6, 3.6, -6.6, 0.8, dk) + '</g>');
      return path('M-4 -14Q0 -19 4 -14', 'none', { sw: 0.8 }) + glove(-4, 1) + glove(4.4, -1);
    },
  },
  'yoga-mat': {
    w: 36, h: 8, grip: [0, -7], label: 'Rolled yoga mat',
    draw: (o = {}) => {
      const c = o.color || P.plum;
      return rect(-16, -7, 32, 7, c, { rx: 0.6 }) + ln(-16, -5.6, 16, -5.6, 0.5, P.white, 0.4) + ellipse(16, -3.5, 1.8, 3.5, mix(c, P.white, 0.3))
        + path('M16 -3.5m-0.4 0a0.4 0.4 0 1 1 0.8 0a1 1.2 0 1 1 -2 0a1.4 2.2 0 1 1 2.8 0', 'none', { sw: 0.5 })
        + rect(-10, -7.6, 2.2, 8.2, P.dark, { sw: 0.7 }) + rect(8, -7.6, 2.2, 8.2, P.dark, { sw: 0.7 }) + path('M-8.9 -7.4Q0 -12 9.1 -7.4', 'none', { sw: 0.8 });
    },
  },
  dumbbell: {
    w: 18, h: 6.4, grip: [0, -3.2], label: 'Hex dumbbell',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return capsule([[-5, -3.2], [5, -3.2]], 1.6, P.steel) + rep(6, i => ln(-3 + i * 1.2, -4, -2.6 + i * 1.2, -2.4, 0.4, P.gray))
        + [-1, 1].map(k => ngon(k * 7, -3.2, 3.2, 6, c, {}, 0) + ngon(k * 7, -3.2, 1.6, 6, 'none', { sw: 0.5, stroke: P.gray }, 0)).join('')
        + text(-7, -2.4, '10', { size: 1.8, fill: P.white });
    },
  },
  kettlebell: {
    w: 12, h: 14, grip: [0, -12.6], label: 'Kettlebell',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return capsule([[-3.4, -7.4], ...arc(0, -10.4, 3.6, 2.6, 180, 360, 8).slice(1), [3.4, -7.4]], 1.3, c)
        + path('M-3 -8Q-6 -7 -5.6 -3.6Q-5.2 0 0 0Q5.2 0 5.6 -3.6Q6 -7 3 -8Q0 -9 -3 -8Z', c) + rect(-5, -0.6, 10, 0.6, c, { sw: 0.6 })
        + path('M-3.6 -6Q-4.6 -4 -3.6 -2', 'none', { sw: 0.7, stroke: P.white, op: 0.45 }) + text(0, -3, '16', { size: 2.2, fill: P.yellow, weight: 'bold' });
    },
  },
  'ice-skates': {
    w: 18, h: 17, grip: [-4, -15], label: 'Figure skates',
    draw: (o = {}) => {
      const c = o.color || P.white;
      const sk = dx => mv(dx, 0, path('M-5 -4L-5 -15Q-3 -16 -1 -15L-0.6 -10Q2 -9 4.6 -7.4Q5.4 -6 5 -4Z', c)
        + rep(4, i => ln(-1.6, -14 + i * 1.6, 0, -13.6 + i * 1.6, 0.5)) + rect(-5.4, -5.2, 2.4, 1.4, P.dark, { sw: 0.6 })
        + capsule([[-4, -4], [-4, -2]], 0.4, P.steel) + capsule([[3.6, -4], [3.6, -2]], 0.4, P.steel)
        + path('M-5.4 -1.4L4.4 -1.4Q6.4 -1.4 6 -2.6L5.4 -1.6', 'none', { sw: 1.2, stroke: INK }) + ln(-5.4, -1.4, 4.6, -1.4, 0.7, P.steel)
        + path('M5.4 -2.4L6.2 -2.6L5.8 -1.4', P.steel, { sw: 0.4 }));
      return path('M-5 -15Q0 -19 5 -15', 'none', { sw: 0.6 }) + sk(-4) + sk(5);
    },
  },
  'hockey-stick': {
    w: 16, h: 88, grip: [0, -66], label: 'Hockey stick',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return capsule([[-1, -86.4], [-0.4, -6], [1, -2.4]], 1.6, c) + path('M0 -6L1.6 -1Q2 0 4 0L13 0Q14 0 14 -1.2Q13 -2.6 11 -2.6L3 -3.2L1.8 -7Z', c)
        + rep(6, i => ln(4 + i * 1.6, -0.4, 4.4 + i * 1.6, -2.8, 0.6, P.white, 0.8)) + rect(-1.8, -87.6, 1.8, 10, P.white, { sw: 0.6, rx: 0.4 })
        + rep(4, i => ln(-1.7, -86 + i * 2.4, -0.2, -86.6 + i * 2.4, 0.4)) + text(-0.4, -50, 'HOCKEY', { size: 1.5, fill: P.white, rot: -89 });
    },
  },
  volleyball: {
    w: 12.4, h: 12.4, grip: [0, -6.2], label: 'Volleyball',
    draw: () => {
      const cy = -6.2;
      return circle(0, cy, 6.2, P.white) + path(`M-6 ${cy - 1.6}Q-1 ${cy - 2} 1.6 ${cy - 6}Q-2 ${cy - 4} -4 ${cy - 4.6}Z`, P.yellow, { sw: 0.6 })
        + path(`M1 ${cy + 0.4}Q4.6 ${cy - 3} 4.4 ${cy - 4.4}Q6.4 ${cy - 1} 5.2 ${cy + 3}Z`, P.blue, { sw: 0.6 })
        + path(`M-5.4 ${cy + 3}Q-1 ${cy + 2} 1 ${cy + 0.4}Q0 ${cy + 4.6} -2 ${cy + 5.8}Z`, P.yellow, { sw: 0.6 })
        + path(`M-6 ${cy - 1.6}Q-2 ${cy + 0.4} 1 ${cy + 0.4}M1.6 ${cy - 6}Q2 ${cy - 2} 1 ${cy + 0.4}M1 ${cy + 0.4}Q4 ${cy + 3} 3 ${cy + 5.4}`, 'none', { sw: 0.6 })
        + circle(0, cy, 6.2, 'none');
    },
  },
  'swim-goggles': {
    w: 12, h: 5, grip: [0, -2.6], label: 'Swim goggles',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      return path('M-5.6 -2.6Q-6.6 -1 -5.6 0.2', 'none', { sw: 0.8, stroke: c }) + path('M5.6 -2.6Q6.6 -1 5.6 0.2', 'none', { sw: 0.8, stroke: c })
        + ellipse(-3, -2.4, 2.6, 2, mix(c, P.sky, 0.5), { sw: 1.2 }) + ellipse(3, -2.4, 2.6, 2, mix(c, P.sky, 0.5), { sw: 1.2 }) + ln(-0.6, -2.6, 0.6, -2.6, 0.8)
        + path('M-4.2 -3.4Q-3.4 -4 -2.4 -3.8M1.8 -3.4Q2.6 -4 3.6 -3.8', 'none', { sw: 0.5, stroke: P.white });
    },
  },
  'sport-bottle': {
    w: 5.4, h: 15, grip: [0, -6], label: 'Squeeze sports bottle',
    draw: (o = {}) => {
      const c = o.color || P.orange;
      return path('M-2.5 0L-2.5 -11Q-2.5 -12 -1.6 -12L1.6 -12Q2.5 -12 2.5 -11L2.5 0Z', c) + path('M-2.5 -7Q-1.6 -6 -2.5 -5M2.5 -7Q1.6 -6 2.5 -5', 'none', { sw: 0.6 })
        + rect(-2.7, -13.4, 5.4, 1.8, P.dark, { rx: 0.4 }) + rect(-0.8, -15, 1.6, 1.8, P.dark, { rx: 0.5, sw: 0.9 }) + ln(-1.5, -10.6, -1.5, -1.4, 0.7, P.white, 0.5)
        + rect(-2.5, -4, 5, 2, P.white, { sw: 0.5 });
    },
  },
  'cricket-bat': {
    w: 7, h: 50, grip: [0, -44], label: 'Cricket bat',
    draw: (o = {}) => {
      const c = o.color || mix(P.sand, P.white, 0.3);
      return path('M-3 0L-3 -29Q-3 -31 -1 -32L1 -32Q3 -31 3 -29L3 0Z', c) + rect(-0.9, -49, 1.8, 18, P.dark, { rx: 0.6 }) + rep(6, i => ln(-0.9, -47 + i * 2.6, 0.9, -48 + i * 2.6, 0.4, P.gray))
        + circle(0, -49.6, 0.9, P.dark, { sw: 0.6 }) + rect(-2.4, -24, 4.8, 5, P.red, { sw: 0.5 }) + text(0, -20.4, 'NYC', { size: 2, fill: P.white, weight: 'bold' })
        + ln(-1.6, -28, -1.6, -2, 0.6, P.woodDark, 0.4) + ln(1.6, -28, 1.6, -2, 0.6, P.woodDark, 0.4);
    },
  },
  'batting-helmet': {
    w: 15, h: 11, grip: [0, -10], label: 'Batting helmet',
    draw: (o = {}) => {
      const c = o.color || P.navy;
      return path('M-6 -2Q-7 -10.6 0 -10.8Q6 -10.6 6.2 -4.6L9 -3.6Q9.4 -2.6 7.4 -2.6L4.6 -3Q2 -3 0 -2.4Q-1 0 -4 0Q-6 0 -6 -2Z', c)
        + circle(-3, -3.4, 1.6, mix(c, INK, 0.3), { sw: 0.7 }) + rep(3, i => circle(-3 + i * 0.6, -3.4 + i * 0.3, 0.3, INK, { sw: 0 }))
        + path('M-4 -8.6Q-1.6 -10.2 2 -10', 'none', { sw: 1, stroke: P.white, op: 0.45 }) + rect(-1, -8, 3.4, 3, P.white, { sw: 0.5, rx: 0.4 }) + text(0.7, -5.8, '7', { size: 2.6, weight: 'bold', fill: P.red });
    },
  },
  'punching-bag': {
    w: 22, h: 76, grip: [0, -75], label: 'Heavy punching bag',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return capsule([[0, -75], [0, -70]], 0.6, P.steel) + path('M0 -70L-7 -60M0 -70L7 -60M0 -70L0 -60', 'none', { sw: 0.8, dash: '0.8 0.4' })
        + rect(-9, -60, 18, 58, c, { rx: 3 }) + rect(-9, -60, 18, 3, P.dark, { rx: 1.4 }) + rect(-9, -5, 18, 3, P.dark, { rx: 1.4 })
        + rep(3, i => ln(-9, -46 + i * 14, 9, -46 + i * 14, 0.5, undefined, 0.4)) + ln(-6, -56, -6, -8, 1.4, P.white, 0.35)
        + rect(-5, -36, 10, 6, P.white, { sw: 0.6, rx: 0.4 }) + text(0, -31.8, 'GYM', { size: 3.4, weight: 'bold', fill: c }) + circle(0, -75.6, 1.2, 'none', { sw: 0.7 });
    },
  },
  'weight-plate': {
    w: 26, h: 26, grip: [0, -22], label: 'Barbell weight plate',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return circle(0, -13, 13, c) + circle(0, -13, 11, 'none', { sw: 0.6, stroke: P.gray }) + circle(0, -13, 4.4, mix(c, P.white, 0.15), { sw: 0.8 }) + circle(0, -13, 1.6, P.cream, { sw: 0.9 })
        + [[-6.4, -19], [6.4, -19], [0, -4.4]].map(([x, y]) => ellipse(x, y, 2.8, 1.3, P.cream, { sw: 0.8, tf: `rotate(${x ? (x > 0 ? 40 : -40) : 0} ${x} ${y})` })).join('')
        + text(-7.4, -10.4, '45', { size: 3.4, fill: P.white, weight: 'bold' }) + text(7.4, -10.4, 'LB', { size: 2.8, fill: P.white, weight: 'bold' });
    },
  },
  'medicine-ball': {
    w: 20, h: 20, grip: [0, -10], label: 'Medicine ball',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return circle(0, -10, 10, c) + path('M-10 -10Q0 -6 10 -10M0 -20Q-4 -10 0 0', 'none', { sw: 0.8, stroke: P.yellow }) + rep(14, i => circle(-6 + (i % 5) * 3, -16 + Math.floor(i / 5) * 4 + (i % 2), 0.4, P.gray, { sw: 0 }))
        + path('M-6 -16Q-3 -18.6 0 -19', 'none', { sw: 1, stroke: P.white, op: 0.4 }) + rect(-3.4, -5.4, 6.8, 3, P.yellow, { sw: 0.6, rx: 0.4 }) + text(0, -3.2, '8 KG', { size: 2.2, weight: 'bold' });
    },
  },
  'basketball-hoop': {
    w: 70, h: 176, grip: [-20, -10], ground: true, label: 'Portable basketball hoop',
    draw: (o = {}) => {
      const c = o.color || P.dark;
      return poly([[-34, 0], [-6, 0], [-8, -12], [-32, -12]], c) + text(-20, -4, 'FILL WITH WATER', { size: 2.4, fill: P.white }) + circle(-30, -3, 3, P.dark, { sw: 0.8 })
        + capsule([[-20, -12], [-18, -150]], 2.6, P.steel) + capsule([[-20, -60], [-10, -46]], 1, P.steel) + capsule([[-18, -140], [-2, -148]], 1.2, P.steel)
        + rect(-2, -176, 4, 36, P.white, { sw: 1 }) + rect(-2, -176, 4, 36, 'none', { sw: 1.4 }) + rect(-1, -160, 2, 12, 'none', { sw: 0.8, stroke: P.red })
        + rot(0, 0, 0, poly([[2, -146], [6, -144], [20, -144], [24, -146]], 'none', { sw: 0 }))
        + ellipse(14, -146, 11, 2.4, 'none', { sw: 1.6, stroke: INK }) + ellipse(14, -146, 11, 2.4, 'none', { sw: 1, stroke: P.orange })
        + path('M3.2 -146L6 -132L22 -132L24.8 -146M6 -132L10 -146L14 -132L18 -146L22 -132M3.2 -146L8 -139L12 -146L16 -139L20 -146L24.8 -146M5 -139L23 -139', 'none', { sw: 0.5 })
        + capsule([[2, -146], [3, -146]], 1, P.orange);
    },
  },
  'ping-pong-paddle': {
    w: 10, h: 16, grip: [0, -3], label: 'Ping-pong paddle',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return rect(-1.1, -6.6, 2.2, 6.6, mix(P.wood, P.sand, 0.4), { rx: 0.6 }) + ln(-1.1, -3, 1.1, -3, 0.4) + ellipse(0, -11.2, 4.8, 4.8, c) + ellipse(0, -11.2, 4.8, 4.8, 'none', { sw: 1.6, stroke: INK })
        + circle(-1.6, -12.8, 1.2, mix(c, P.white, 0.3), { sw: 0, op: 0.7 }) + circle(5.6, -3, 1.4, P.white, { sw: 0.8 });
    },
  },
  'hula-hoop': {
    w: 54, h: 54, grip: [0, -52.6], label: 'Hula hoop',
    draw: (o = {}) => {
      const c = o.color || P.plum;
      return ring(0, -27, 25.6, 2, c) + rep(16, i => { const a = i * Math.PI / 8; return ln(24.4 * Math.cos(a), -27 + 24.4 * Math.sin(a), 26.8 * Math.cos(a + 0.08), -27 + 26.8 * Math.sin(a + 0.08), 1, P.yellow); });
    },
  },
  'shin-guards': {
    w: 12, h: 13, grip: [0, -12], label: 'Shin guards (pair)',
    draw: (o = {}) => {
      const c = o.color || P.white;
      const g1 = (dx, col) => mv(dx, 0, path('M-2.4 -12Q0 -13 2.4 -12L2.6 -3Q2.6 0 0 0Q-2.6 0 -2.6 -3Z', col) + rect(-2.6, -9, 5.2, 1.2, P.dark, { sw: 0.5 }) + rect(-2.6, -4, 5.2, 1.2, P.dark, { sw: 0.5 })
        + path('M-1.2 -11Q0 -11.6 1.2 -11', 'none', { sw: 0.5, op: 0.5 }) + ln(-1.4, -7, -1.2, -5, 0.6, P.white, 0.6));
      return g1(-2.4, mix(c, P.blue, 0.3)) + g1(2.8, c);
    },
  },
  'agility-cones': {
    w: 12, h: 6, grip: [0, -5], label: 'Stack of disc cones',
    draw: () => rep(6, i => path(`M-5.6 ${-i * 0.7}L5.6 ${-i * 0.7}L2 ${-3 - i * 0.7}L-2 ${-3 - i * 0.7}Z`, [P.orange, P.yellow, P.red, P.blue, P.orange, P.yellow][i], { sw: 0.8 }))
      + ellipse(0, -6.5, 1.6, 0.4, INK, { sw: 0 }),
  },
  whistle: {
    w: 8, h: 14, grip: [0, -13], label: 'Coach whistle on lanyard',
    draw: (o = {}) => {
      const c = o.color || P.steel;
      return capsule([[-1, -3.4], [-3, -7], [-2.6, -12], [0, -13.6], [2.6, -12], [3, -7], [1.6, -3.8]], 0.4, P.red)
        + circle(-0.6, -2, 2, c) + rect(0, -4, 3.8, 2, c, { sw: 1, rx: 0.3 }) + rect(1, -4.2, 1.2, 0.6, INK, { sw: 0 }) + circle(-1.2, -2.6, 0.5, P.white, { sw: 0, op: 0.7 });
    },
  },
  // ======================================================================
  // ---- weather ----------------------------------------------------------
  'rock-salt-bag': {
    w: 22, h: 26, grip: [0, -24], label: 'Bag of rock salt',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      return path('M-9 0Q-10.6 -12 -9 -22L-7 -25.6L7 -25.6L9 -22Q10.6 -12 9 0Z', P.white) + path('M-9 -22L-7 -25.6L7 -25.6L9 -22Z', mix(P.white, P.gray, 0.3), { sw: 0.8 })
        + path('M-9.6 -8Q0 -5 9.6 -8L9.4 -3Q0 -0.4 -9.4 -3Z', c, { sw: 0.8 }) + rect(-7, -20, 14, 8, c, { sw: 0.8, rx: 0.6 })
        + text(0, -16.6, 'ROCK SALT', { size: 2.8, fill: P.white, weight: 'bold' }) + text(0, -13.4, 'ICE MELTER', { size: 1.8, fill: P.white })
        + text(0, -9.2, '50 LB', { size: 2.6, weight: 'bold', fill: c }) + rep(3, i => rot(i * 60, -5, -4.6, ln(-6.6, -4.6, -3.4, -4.6, 0.6, P.white)))
        + path('M-7 -25.6L-4 -24L0 -25.6L4 -24L7 -25.6', 'none', { sw: 0.5 });
    },
  },
  'ice-scraper': {
    w: 7, h: 20, grip: [0, -4], label: 'Ice scraper with brush',
    draw: (o = {}) => {
      const c = o.color || P.yellow;
      return rep(7, i => ln(-1.2 + i * 0.4, -1.4, -2.4 + i * 0.8, 1.2 - 0.6, 0.5, P.dark)).replace(/0\.6\)/g, '0.6)') + rect(-1.4, -2, 2.8, 1.4, P.dark, { sw: 0.6 })
        + rect(-1, -13, 2, 11, c, { rx: 0.8 }) + ln(-0.4, -11.6, -0.4, -3, 0.6, P.white, 0.5)
        + path('M-1 -13L-3.4 -17L-3.4 -20L3.4 -20L3.4 -17L1 -13Z', mix(c, P.white, 0.3)) + ln(-3.4, -19.6, 3.4, -19.6, 0.8, P.white);
    },
  },
  'rain-poncho': {
    w: 36, h: 41, grip: [0, -40], label: 'Rain poncho (hung up)',
    draw: (o = {}) => {
      const c = o.color || P.yellow, dk = mix(c, INK, 0.25);
      return path('M-5 -27L-15 -21L-17 -14L-14 -1L-6 -2.4L0 -0.6L6 -2.4L14 -1L17 -14L15 -21L5 -27Z', c)
        + path('M-15 -21L-17 -14L-14 -1M15 -21L17 -14L14 -1', 'none', { sw: 0.6, op: 0.4 }) + ln(-14, -2, 14, -2, 0.5, undefined, 0.3)
        + path('M-6 -30Q-7 -38 0 -38.4Q7 -38 6 -30Q4 -26 0 -26Q-4 -26 -6 -30Z', dk) + path('M-4 -30Q-4.4 -35.4 0 -35.6Q4.4 -35.4 4 -30Q2.6 -28 0 -28Q-2.6 -28 -4 -30Z', mix(c, INK, 0.5), { sw: 0.7 })
        + ln(-1, -26.4, -1.6, -22, 0.5) + ln(1, -26.4, 1.6, -22, 0.5) + circle(-1.6, -21.6, 0.5, P.white, { sw: 0.4 }) + circle(1.6, -21.6, 0.5, P.white, { sw: 0.4 })
        + rep(4, i => circle(0, -20 + i * 4.4, 0.5, P.white, { sw: 0.4 })) + ln(0, -26, 0, -1, 0.5, undefined, 0.4)
        + path('M-11 -16Q-12 -11 -11 -6', 'none', { sw: 1, stroke: P.white, op: 0.5 }) + capsule(arc(0, -39, 1.6, 1.8, 180, 360, 6), 0.4, P.steel);
    },
  },
  sandbag: {
    w: 24, h: 10, grip: [0, -9], ground: true, label: 'Sandbag',
    draw: (o = {}) => {
      const c = o.color || mix(P.sand, P.wood, 0.3);
      return path('M-10 0Q-11.6 -5 -9.4 -9Q0 -10.4 9 -9Q10.4 -5 9.6 0Q0 1 -10 0Z', c) + path('M9 -9L11.6 -10.4L12 -7L10.4 -6.6Z', c, { sw: 0.8 }) + ln(9.4, -9.4, 9.8, -6.2, 1)
        + rep(6, i => ln(-8 + i * 3, -8.6, -8.4 + i * 3, -0.6, 0.4, P.woodDark, 0.5)) + rep(4, i => ln(-9.6, -7 + i * 2, 9.2, -7 + i * 2, 0.4, P.woodDark, 0.4))
        + path('M-6 -6Q0 -7 4 -5', 'none', { sw: 0.5, op: 0.5 });
    },
  },
  'broken-umbrella': {
    w: 36, h: 42, grip: [0, -2], label: 'Wind-wrecked umbrella',
    draw: (o = {}) => {
      const c = o.color || INK, rib = P.steel;
      return capsule([[0, -3], [0, -34]], 0.5, rib) + capsule([[0, -5.6], [0, -1.4], [-0.8, -0.4], [-2, -0.4], [-2.8, -1.4], [-2.8, -2.6]], 1.1, P.dark)
        + path('M0 -30Q-8 -34 -16 -42L-11 -38L-7 -41Q-3 -35 0 -32Z', c) + path('M0 -30Q6 -34 10 -41L13 -36L17 -38Q8 -32 0 -30Z', c)
        + path('M0 -30L-2 -40L1 -37L3 -41Q2 -34 0 -30Z', mix(c, P.white, 0.15)) + path('M-7 -41L-9 -36L-6 -36', 'none', { sw: 0.6 })
        + [[-16, -42], [-11, -38], [-7, -41], [-2, -40], [3, -41], [10, -41], [13, -36], [17, -38]].map(([x, y]) => capsule([[0, -30], [x * 0.6, y + 2], [x, y]], 0.25, rib)).join('')
        + capsule([[13, -36], [18, -30], [20, -31]], 0.25, rib) + path('M-6 -31Q-8 -26 -5 -24', 'none', { sw: 0.5, op: 0.6 })
        + path('M-14 -20L-20 -22M-12 -14L-19 -14M14 -18L21 -20', 'none', { sw: 0.6, op: 0.5 });
    },
  },
  'salt-spreader': {
    w: 34, h: 46, grip: [-14, -44], ground: true, label: 'Push salt spreader',
    draw: (o = {}) => {
      const c = o.color || P.red;
      return capsule([[-4, -22], [-14, -44]], 0.9, P.dark) + capsule([[-16.6, -44.4], [-12, -43.6]], 1.6, P.dark) + capsule([[-10, -32], [-6, -34]], 0.4, P.steel)
        + path('M-8 -32L10 -32L4 -14L-2 -14Z', c) + ellipse(1, -32, 9, 2, mix(c, INK, 0.3)) + ellipse(1, -32.4, 7, 1.2, P.white, { sw: 0.5 })
        + rect(-0.6, -14, 3.2, 3, P.dark, { sw: 0.7 }) + ellipse(1, -10.4, 5, 1.2, P.dark, { sw: 0.8 }) + rep(6, i => circle(-6 + i * 3, -9 - (i % 3), 0.4, P.white, { sw: 0.3 }))
        + capsule([[-6, -14], [-8, -5]], 0.8, P.dark) + capsule([[8, -14], [10, -5]], 0.8, P.dark) + wheel(-8, -5, 5, { tyre: 1.6, disc: P.white }) + wheel(10, -5, 5, { tyre: 1.6, disc: P.white })
        + ln(-5, -28, 6, -28, 0.5, P.white, 0.5);
    },
  },
  'ice-melt-bucket': {
    w: 15, h: 17, grip: [0, -15], label: 'Tub of ice melt',
    draw: (o = {}) => {
      const c = o.color || P.blue;
      return capsule([[-2, -13], [4, -17]], 0.8, P.white) + poly([[-2.6, -12], [2, -15], [4, -13], [1, -10]], P.white, { sw: 0.7 })
        + poly([[-6, 0], [6, 0], [6.6, -12], [-6.6, -12]], c) + rect(-7, -13, 14, 1.8, mix(c, INK, 0.25), { rx: 0.6 }) + ellipse(-1, -12.6, 5, 0.8, P.white, { sw: 0.4 })
        + rect(-5, -9.6, 10, 6, P.white, { sw: 0.6, rx: 0.4 }) + text(0, -7, 'ICE MELT', { size: 2, weight: 'bold', fill: c }) + text(0, -4.8, 'pet safe', { size: 1.4 });
    },
  },
  'wet-floor-sign': {
    w: 16, h: 32, grip: [0, -31], ground: true, label: 'Wet-floor A-frame sign',
    draw: (o = {}) => {
      const c = o.color || P.yellow;
      return poly([[-8, 0], [8, 0], [3, -31], [-3, -31]], c) + rect(-3.2, -32, 6.4, 2.4, c, { rx: 1 }) + rect(-1.4, -31.4, 2.8, 1.2, INK, { sw: 0, rx: 0.5 })
        + poly([[0, -27], [4, -20], [-4, -20]], c, { sw: 0.9 }) + text(0, -21, '!', { size: 4.4, weight: 'bold' })
        + text(0, -16, 'CAUTION', { size: 2.6, weight: 'bold' }) + text(0, -13, 'WET FLOOR', { size: 2.2, weight: 'bold' })
        + circle(0.6, -10.4, 0.8, INK, { sw: 0 }) + path('M0.4 -9.6L-0.6 -7L-2.4 -6.2M-0.6 -7L1 -5.4M0 -9L2 -8.6M0 -9L-2 -9.4', 'none', { sw: 0.7 })
        + path('M-4 -4Q-2 -3 0 -4Q2 -5 4 -4', 'none', { sw: 0.6 }) + ln(-7.6, -1.2, 7.6, -1.2, 0.5, undefined, 0.4);
    },
  },
  'catch-basin': {
    w: 52, h: 14, grip: [0, -10], ground: true, label: 'Curb storm drain',
    draw: () => {
      const cc = P.concrete;
      return rect(-26, -14, 52, 8, cc) + ln(-26, -12.6, 26, -12.6, 0.5, undefined, 0.4) + rect(-16, -10.6, 32, 3.8, INK, { sw: 0.8, rx: 0.4 }) + rep(5, i => ln(-12 + i * 6, -10.6, -12 + i * 6, -6.8, 0.8, P.dark))
        + poly([[-26, -6], [26, -6], [28, 0], [-28, 0]], mix(cc, P.dark, 0.25)) + poly([[-14, -5.4], [14, -5.4], [15, -0.6], [-15, -0.6]], P.dark, { sw: 0.9 })
        + rep(12, i => ln(-12.4 + i * 2.3, -5, -13 + i * 2.5, -1, 0.6, P.steel)) + text(18, -11, 'NO DUMPING', { size: 1.8, fill: P.blue, weight: 'bold' })
        + text(-20.6, -10, '~ river', { size: 1.8, fill: P.blue });
    },
  },

  // ---- road works and big vehicles (side views, nose to the right) --------
  'school-bus': {
    w: 122, h: 46, grip: [0, -40], ground: true, label: 'School bus',
    draw: (o = {}) => {
      const c = o.color || mix(P.yellow, P.orange, 0.3), dk = mix(c, INK, 0.22), lt = mix(c, P.white, 0.3), blk = '#2b2a28', glass = o.glass || '#a9c3cc';
      let s = ellipse(0, -0.6, 60, 1.6, INK, { sw: 0, op: 0.2 });
      s += rect(-62, -12, 7, 3.2, blk, { sw: 0.8, rx: 0.8 }) + rect(56, -12, 7, 3.2, blk, { sw: 0.8, rx: 0.8 });
      s += path('M-60 -9L-60 -39Q-60 -42 -57 -42L41 -42Q44.6 -42 45.2 -38.6L46 -24L56.6 -22Q60 -21 60 -17L60 -9Z', c);
      // roof cap and warning lamps
      s += path('M-58 -42Q-58 -44.4 -55 -44.4L40 -44.4Q43 -44.4 43 -42Z', lt, { sw: 0.9 });
      for (const x of [-56.4, -52.4, 36.4, 40.4]) s += rect(x - 1.3, -46.6, 2.6, 2.4, Math.abs(x) > 40 ? P.red : P.orange, { sw: 0.6, rx: 0.5 });
      // windows: drop-sash pairs, the driver's window up front
      s += rect(-56, -38, 86, 12, blk, { sw: 0.8, rx: 0.6 });
      s += rep(9, i => rect(-55 + i * 9.5, -37, 8.4, 10, glass, { sw: 0.6 }) + ln(-55 + i * 9.5, -32.2, -46.6 + i * 9.5, -32.2, 0.6) + ln(-53.6 + i * 9.5, -36, -50.6 + i * 9.5, -33.4, 0.6, P.white, 0.6));
      s += rect(33, -38, 11, 13, glass, { sw: 0.9, rx: 0.6 }) + ln(34.6, -36.6, 38, -32, 0.7, P.white, 0.6) + circle(39, -30.6, 1.6, '#cf9a6c', { sw: 0.5 }) + rect(37, -29, 4, 3, P.navy, { sw: 0.4 });
      // rub rails and lettering
      s += ln(-60, -24, 46, -24, 1.3, blk) + ln(-60, -18.4, 60, -18.4, 1.3, blk) + ln(-60, -13, 60, -13, 1.3, blk);
      s += text(-12, -19.8, String(o.name || 'SCHOOL BUS').toUpperCase(), { size: 4, weight: 'bold', fill: blk, ls: 0.5 });
      s += text(-54, -26.5, String(o.number || '214'), { size: 2.6, weight: 'bold', fill: blk, anchor: 'start' });
      // rear emergency door, tail lamps
      s += rect(-60, -38, 5.6, 28, 'none', { sw: 0.7 }) + rect(-59.2, -37, 4, 9, glass, { sw: 0.5 }) + rect(-61, -22, 1.6, 4, P.red, { sw: 0.5 }) + rect(-61, -17.4, 1.6, 3, P.orange, { sw: 0.5 });
      // hood: grille, headlamp, mirror on its arm, the crossing arm folded at the bumper
      s += rep(4, i => ln(58.6, -21 + i * 2.6, 60, -21 + i * 2.6, 0.6)) + circle(57.4, -16, 1.4, P.white, { sw: 0.6 }) + rect(54, -14.4, 3, 1.6, P.orange, { sw: 0.4 });
      s += capsule([[50, -24], [55, -34]], 0.5, blk) + rect(53.6, -40, 3, 6, blk, { sw: 0.5, rx: 0.6 }) + capsule([[60, -11], [63, -11]], 0.8, P.white);
      // the stop arm, folded flat against the side
      s += ngon(27, -21, 3.6, 8, P.red, { sw: 0.8 }, -112.5) + text(27, -20.3, 'STOP', { size: 1.7, weight: 'bold', fill: P.white });
      // wheel arches and wheels
      for (const x of [-34, 44]) s += path(`M${x - 9.4} -9A9.4 9.4 0 0 1 ${x + 9.4} -9Z`, blk, { sw: 0.8 }) + wheel(x, -7, 7, { disc: P.gray, hubC: P.steel });
      return s + ln(-58.6, -40, 40, -40, 0.6, P.white, 0.4) + ln(-59, -10.6, 59, -10.6, 0.6, dk, 0.6);
    },
  },
  'cement-mixer': {
    w: 116, h: 54, grip: [0, -40], ground: true, label: 'Cement mixer truck',
    draw: (o = {}) => {
      const drum = o.color || P.white, st = o.stripe || P.orange, cab = o.cab || P.red, blk = '#2b2a28', dk = mix(cab, INK, 0.25), glass = '#a9c3cc';
      let s = ellipse(0, -0.6, 56, 1.6, INK, { sw: 0, op: 0.2 });
      s += rect(-50, -13, 102, 4.4, P.dark, { sw: 0.9 });
      // rear fender over the tandem, wheels
      s += path('M-47 -11Q-47 -17.6 -40 -17.6L-20 -17.6Q-14 -17.6 -14 -11Z', blk, { sw: 0.8 });
      for (const x of [-38, -22, 42]) s += wheel(x, -7, 7, { disc: P.gray });
      s += wheel(-5, -10, 3.4, { disc: P.gray }) + capsule([[-5, -10], [-5, -13]], 1, P.dark); // the lifted pusher axle
      // the drum: rear opening high at the back, widest in the middle, a cone down to the front pedestal
      const A = [-44, -41], B = [26, -23], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [-u[1], u[0]];
      const ts = [0, 0.12, 0.3, 0.5, 0.66, 0.82, 0.94, 1], rs = [4.6, 8, 12.6, 15, 14.2, 10.6, 6.4, 4.4];
      const P2 = (t, k) => [+(A[0] + u[0] * L * t + n[0] * k).toFixed(2), +(A[1] + u[1] * L * t + n[1] * k).toFixed(2)];
      const rAt = t => { for (let i = 1; i < ts.length; i++) if (t <= ts[i]) return rs[i - 1] + (rs[i] - rs[i - 1]) * (t - ts[i - 1]) / (ts[i] - ts[i - 1]); return rs.at(-1); };
      // pedestal and rear roller stand
      s += poly([[14, -12], [26, -12], [24, -24], [17, -26]], P.dark, { sw: 0.9 }) + poly([[-40, -12], [-30, -12], [-33, -30], [-37, -30]], P.dark, { sw: 0.9 });
      s += poly([...ts.map(t => P2(t, -rAt(t))), ...[...ts].reverse().map(t => P2(t, rAt(t)))], drum, { sw: 1.2 });
      // spiral bands
      for (const t0 of [0.16, 0.4, 0.64]) {
        const t1 = t0 + 0.09, sk = 0.07;
        s += poly([P2(t0, -rAt(t0)), P2(t1, -rAt(t1)), P2(t1 + sk, rAt(t1 + sk)), P2(t0 + sk, rAt(t0 + sk))], st, { sw: 0.7 });
      }
      s += path(`M${P2(0.08, -rAt(0.08) + 1.6).join(' ')}L${P2(0.9, -rAt(0.9) + 1.6).join(' ')}`, 'none', { sw: 0.8, stroke: P.white, op: 0.6 });
      s += ellipse(A[0], A[1], 2, 4.6, P.dark, { sw: 0.9, tf: `rotate(${(Math.atan2(u[1], u[0]) * 180 / Math.PI).toFixed(1)} ${A[0]} ${A[1]})` });
      s += text(...P2(0.52, 1.6), String(o.name || 'READY MIX').toUpperCase(), { size: 3.4, weight: 'bold', fill: mix(st, INK, 0.3), rot: +(Math.atan2(u[1], u[0]) * 180 / Math.PI).toFixed(1) });
      // the hopper above the opening, the chute swung out behind, a ladder up to it
      s += poly([[-52, -53], [-38, -53], [-41.6, -45], [-47, -45]], P.steel, { sw: 0.9 }) + ln(-51, -51.4, -39, -51.4, 0.5, P.white, 0.5);
      s += capsule([[-45, -39], [-58, -27]], 2.6, mix(P.steel, P.dark, 0.2)) + capsule([[-45.4, -38.4], [-57.6, -27.4]], 0.6, P.white) + capsule([[-58, -27], [-58.6, -24]], 2.2, mix(P.steel, P.dark, 0.2));
      s += capsule([[-43, -12], [-49, -38]], 0.7, P.steel) + capsule([[-40, -12], [-46, -38]], 0.7, P.steel) + rep(6, i => ln(-43.6 - i, -16 - i * 4, -40.6 - i, -16 - i * 4, 0.6, P.steel));
      // water tank behind the cab
      s += rect(23, -40, 5.4, 26, P.steel, { sw: 0.9, rx: 2.4 }) + ln(24.4, -37, 24.4, -17, 0.6, P.white, 0.6);
      // the cab
      s += path('M30 -11L30 -40Q30 -42 32 -42L44 -42Q47 -42 48 -39L52.4 -25Q53.6 -23 53.6 -20L53.6 -11Z', cab);
      s += poly([[33, -39], [44.4, -39], [47.8, -28], [33, -28]], glass, { sw: 0.9 }) + ln(35, -37, 38, -31, 0.7, P.white, 0.6);
      s += rect(32, -26, 12, 14, 'none', { sw: 0.6 }) + rect(41, -22, 2.4, 0.9, P.dark, { sw: 0.4 }) + rect(51.6, -21, 2.4, 9, blk, { sw: 0.6 }) + circle(52.6, -24, 1.2, P.white, { sw: 0.5 });
      s += text(37.6, -16.4, String(o.unit || '27'), { size: 2.6, weight: 'bold', fill: P.white });
      s += rect(50, -12, 6.6, 2.8, P.steel, { sw: 0.7, rx: 0.6 }) + capsule([[48, -32], [52, -38]], 0.5, blk) + rect(51, -42, 2.6, 5, blk, { sw: 0.5, rx: 0.5 });
      s += path('M35 -11Q35 -17 42 -17Q49 -17 49 -11', 'none', { sw: 1.4, stroke: dk });
      return s;
    },
  },
  excavator: {
    w: 116, h: 72, grip: [0, -40], ground: true, label: 'Excavator, bucket raised',
    draw: (o = {}) => {
      const c = o.color || P.yellow, dk = mix(c, INK, 0.25), blk = '#2b2a28', glass = '#a9c3cc', soil = o.load === 'gravel' ? '#a8a092' : mix(P.woodDark, P.dark, 0.3);
      let s = ellipse(-14, -0.6, 30, 1.6, INK, { sw: 0, op: 0.2 });
      // tracks
      s += rect(-42, -12.6, 54, 12.6, blk, { rx: 6.3, sw: 1.1 }) + rect(-38, -10, 46, 7.6, P.dark, { rx: 3.8, sw: 0.7 });
      s += rep(13, i => ln(-38 + i * 3.9, -12.6, -38 + i * 3.9, -11, 0.6, P.gray)) + rep(13, i => ln(-38 + i * 3.9, -1.6, -38 + i * 3.9, 0, 0.6, P.gray));
      s += circle(-35.6, -6.3, 4.2, P.gray, { sw: 0.8 }) + circle(5.6, -6.3, 4.2, P.gray, { sw: 0.8 }) + rep(4, i => circle(-26 + i * 7.6, -4.4, 1.8, P.gray, { sw: 0.6 }));
      s += rect(-24, -16, 22, 3.6, P.dark, { sw: 0.8 });
      // the house: engine deck, counterweight with hazard stripes, exhaust
      s += path('M-40 -16L-40 -30Q-40 -34 -36 -34L12 -34L12 -16Z', c);
      s += path('M-44 -16Q-47 -25 -42.6 -33L-34 -33L-34 -16Z', dk) + rep(3, i => poly([[-43.6 + i * 3, -19], [-41.6 + i * 3, -19], [-37 + i * 3, -26], [-39 + i * 3, -26]], blk, { sw: 0 }));
      s += rep(5, i => ln(-30 + i * 3, -31, -30 + i * 3, -22, 0.6, undefined, 0.6)) + rect(-24, -38.6, 2.2, 4.6, blk, { sw: 0.6 }) + rect(-24.6, -39.4, 3.4, 1, blk, { sw: 0.4 });
      s += ln(-38, -32, 10, -32, 0.6, P.white, 0.5);
      // the cab
      s += path('M-6 -34L-6 -56Q-6 -58.4 -3.6 -58.4L8 -58.4Q10.6 -58.4 11.4 -56L13.6 -34Z', c);
      s += poly([[-3.6, -55.6], [8, -55.6], [10.6, -45], [11, -37], [-3.6, -37]], glass, { sw: 0.9 }) + ln(-1.6, -53, 2.6, -46, 0.8, P.white, 0.6) + ln(-3.6, -45, 10.8, -45, 0.6);
      s += circle(4.4, -41.4, 1.8, '#b07a4f', { sw: 0.5 }) + path('M2.4 -42.4Q4.4 -45.6 6.4 -42.4Z', P.yellow, { sw: 0.4 });
      // boom, stick and bucket (raised and curled), with their rams
      s += capsule([[12, -24], [20, -38]], 3.8, dk) + capsule([[19, -35], [28, -52]], 1.6, P.steel);
      s += capsule([[12, -26], [33, -64], [55, -60]], 6, c) + ln(16, -32, 32, -61, 0.6, P.white, 0.5);
      s += capsule([[34, -66], [45, -68]], 3, dk) + capsule([[44, -67.6], [52, -66]], 1.4, P.steel);
      s += capsule([[55, -60], [63, -38]], 4.4, c) + circle(55, -60, 1.6, P.steel, { sw: 0.6 }) + circle(12, -26, 1.6, P.steel, { sw: 0.6 });
      s += capsule([[57, -56], [62, -45]], 1.2, P.steel);
      if (o.load !== 'none') s += path('M58.6 -40Q63 -46 68 -44.4Q72 -43 72.6 -39Z', soil, { sw: 0.8 }) + rep(4, i => circle(61 + i * 3, -41.4 - (i % 2), 0.6, mix(soil, P.white, 0.3), { sw: 0 }));
      s += path('M58 -39Q66 -42 72.6 -39Q73.6 -30 66 -24L60.6 -28.6Z', dk) + ln(62, -38.6, 70, -32, 0.6, undefined, 0.5);
      s += rep(3, i => poly([[66 - i * 2, -24 - i * 1.6], [64.4 - i * 2, -21 - i * 1.6], [63.6 - i * 2, -25.4 - i * 1.6]], P.steel, { sw: 0.6 })) + circle(63, -38, 1.4, P.steel, { sw: 0.5 });
      return mv(-13, 0, s);
    },
  },
  'dump-truck': {
    w: 104, h: 48, grip: [0, -40], ground: true, label: 'Dump truck (opts: tip 0–1, load gravel|soil|none)',
    draw: (o = {}) => {
      const c = o.color || mix(P.steel, P.slate, 0.35), cab = o.cab || P.orange, blk = '#2b2a28', glass = '#a9c3cc';
      const tip = Math.max(0, Math.min(1, +o.tip || 0)), load = o.load || 'gravel', lc = load === 'soil' ? mix(P.woodDark, P.dark, 0.3) : '#a8a092';
      let s = ellipse(0, -0.6, 52, 1.6, INK, { sw: 0, op: 0.2 });
      s += rect(-48, -13, 100, 4.4, P.dark, { sw: 0.9 });
      for (const x of [-38, -24, 38]) s += wheel(x, -7, 7, { disc: P.gray });
      s += path('M-47 -11Q-47 -17.6 -40 -17.6L-22 -17.6Q-15 -17.6 -15 -11Z', blk, { sw: 0.8 });
      if (tip > 0) s += capsule([[6, -13], [6 - tip * 4, -18 - tip * 26]], 2.2, P.steel) + capsule([[6, -13], [6 - tip * 2, -16 - tip * 10]], 3.2, P.dark);
      // the body: tub, ribs, headboard, the load, the tailgate; tipped about the rear hinge
      let bed = '';
      if (load !== 'none') {
        bed += path('M-46 -36Q-36 -45 -22 -43Q-8 -47 4 -42Q14 -44 19 -36Z', lc, { sw: 1 });
        bed += rep(16, i => circle(-42 + i * 3.8, -38.4 - (i * 7 % 5) * 0.9, 0.7, mix(lc, i % 2 ? P.white : INK, 0.3), { sw: 0 }));
      }
      bed += path('M-48 -14L-48 -37L20 -37L20 -14Z', c, { sw: 1.2 }) + rect(-49, -39, 70, 2.6, mix(c, P.white, 0.25), { sw: 0.9 });
      bed += rep(5, i => rect(-38 + i * 12, -37, 2, 23, mix(c, INK, 0.15), { sw: 0.6 })) + ln(-47, -26, 19, -26, 0.6, undefined, 0.35);
      bed += rect(20, -44, 5, 30, mix(c, INK, 0.2), { sw: 1 }) + rect(20, -46, 14, 3, mix(c, INK, 0.2), { sw: 0.9 });
      bed += rect(-50.6, -38, 2.6, 24, mix(c, INK, 0.3), { sw: 0.8 }) + text(-14, -22, String(o.name || '').toUpperCase(), { size: 4, weight: 'bold', fill: P.white });
      s += tip > 0 ? rot(-tip * 38, -48, -14, bed) : bed;
      if (tip > 0.2 && load !== 'none') s += path(`M-50 -16Q-56 -8 -62 0L-38 0Q-44 -6 -47 -14Z`, lc, { sw: 0.9 }) + rep(7, i => circle(-56 + i * 2.6, -2 - (i % 3) * 2, 0.7, mix(lc, INK, 0.3), { sw: 0 }));
      // the cab and hood
      s += capsule([[22, -14], [22, -46]], 1.3, blk);
      s += path('M24 -11L24 -38Q24 -40.6 26.6 -40.6L36 -40.6Q38.4 -40.6 39 -38L40 -27L49.4 -25.6Q52 -25 52 -22L52 -11Z', cab);
      s += poly([[26.6, -38], [36.4, -38], [37.6, -28], [26.6, -28]], glass, { sw: 0.9 }) + ln(28.4, -36, 31.6, -30.4, 0.7, P.white, 0.6) + rect(26, -26, 12, 13, 'none', { sw: 0.6 });
      s += rep(4, i => ln(49.6, -23.4 + i * 2.6, 52, -23.4 + i * 2.6, 0.6)) + circle(50.6, -21, 1.1, P.white, { sw: 0.5 }) + rect(48, -12, 6.6, 2.8, P.steel, { sw: 0.7, rx: 0.6 });
      s += rect(27, -45.4, 6, 2, P.orange, { sw: 0.5, rx: 0.6 }) + path('M33 -11Q33 -17 39 -17Q45 -17 45 -11', 'none', { sw: 1.4, stroke: mix(cab, INK, 0.25) });
      return s;
    },
  },
  'gravel-pile': {
    w: 40, h: 16, grip: [0, -12], ground: true, label: 'Pile of gravel',
    draw: (o = {}) => {
      const c = o.color || '#a8a092', dk = mix(c, INK, 0.28), lt = mix(c, P.white, 0.35);
      const h = x => 15.4 * Math.pow(Math.max(0, 1 - (x / 20) ** 2), 0.8);
      let s = path('M-20.6 0Q-17 -4.6 -12 -10Q-6 -16 0 -15.6Q7 -16 12.6 -9.4Q17 -4.6 20.6 0Z', c);
      s += path('M3 -15.4Q9 -14 12.6 -9.4Q17 -4.6 20.6 0L8 0Q10 -8 3 -15.4Z', dk, { sw: 0, op: 0.45 });
      s += rep(46, i => { const x = -17 + ((i * 7.37) % 34), y = -h(x) * (0.06 + ((i * 0.618) % 1) * 0.82); return ellipse(+x.toFixed(2), +y.toFixed(2), 0.7 + (i % 3) * 0.25, 0.5 + (i % 2) * 0.2, [lt, dk, P.gray, mix(c, P.sand, 0.4)][i % 4], { sw: 0.3 }); });
      return s + rep(6, i => circle(-22 + i * 9, -0.6, 0.6, dk, { sw: 0.3 })) + path('M-9 -12.6Q-4 -15 1 -14.6', 'none', { sw: 0.6, stroke: P.white, op: 0.6 });
    },
  },
  'steel-road-plate': {
    w: 40, h: 5, grip: [0, -4], ground: true, label: 'Steel road plate',
    draw: (o = {}) => {
      const c = o.color || mix(P.steel, P.dark, 0.35), dk = mix(c, INK, 0.3);
      let s = poly([[-20, -1.4], [20, -1.4], [20, 0], [-20, 0]], dk, { sw: 0.8 }) + poly([[-20, -1.4], [20, -1.4], [17.4, -4.8], [-17.4, -4.8]], c, { sw: 0.9 });
      for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) {
        const v = (j + 0.6) / 4.2, x = (-17 + i * 3 + (j % 2) * 1.5) * (1 - v * 0.13), y = -1.4 - v * 3.4;
        s += ln(+x.toFixed(2), +y.toFixed(2), +(x + 1).toFixed(2), +(y - 0.3).toFixed(2), 0.35, INK, 0.45);
      }
      s += ellipse(-14.6, -3.4, 1, 0.4, INK, { sw: 0 }) + ellipse(14.6, -3.4, 1, 0.4, INK, { sw: 0 }) + ellipse(5, -2.6, 3.4, 0.7, P.rust, { sw: 0, op: 0.5 }) + ellipse(-8, -4, 2, 0.4, P.rust, { sw: 0, op: 0.4 });
      return s + (o.mark !== false ? path('M-4 -2.2L0 -4L4 -2.2', 'none', { sw: 0.5, stroke: P.white, op: 0.8 }) : '');
    },
  },
  'plate-compactor': {
    w: 30, h: 20, grip: [-13, -18], ground: true, label: 'Plate compactor',
    draw: (o = {}) => {
      const c = o.color || P.red, blk = '#2b2a28';
      let s = path('M-10 -3.4L8.6 -3.4Q11.6 -3.4 11.6 -1L11.6 0L-10 0Z', P.dark, { sw: 0.9 }) + ln(-9, -1.6, 10, -1.6, 0.4, P.gray, 0.7);
      s += rect(-7, -5.6, 3, 2.2, blk, { sw: 0.6, rx: 0.6 }) + rect(4, -5.6, 3, 2.2, blk, { sw: 0.6, rx: 0.6 }) + rect(-8, -7, 16, 1.6, P.steel, { sw: 0.7 });
      s += capsule([[-6, -7], [-17, -18]], 1, P.dark) + capsule([[-18.6, -18.4], [-15.4, -18.4]], 1.6, blk) + capsule([[-14, -15], [-12, -14]], 0.4, P.red);
      s += poly([[-8, -7], [-2.4, -7], [-2.4, -12.4], [-6, -12.4]], P.steel, { sw: 0.7 }) + ln(-6.6, -8.4, -3.4, -11, 0.4, P.white, 0.6);
      s += rect(-2, -13, 9, 6, c, { rx: 1 }) + rect(-1, -16, 7, 3, c, { rx: 1 }) + circle(4.4, -16.4, 0.8, blk, { sw: 0.4 });
      s += circle(5.4, -10, 1.8, blk, { sw: 0.6 }) + ellipse(-1.4, -14.4, 1.6, 1, blk, { sw: 0.5 }) + rep(3, i => ln(0, -11.4 + i * 1.4, 3, -11.4 + i * 1.4, 0.4, INK, 0.6));
      return mv(3.5, 0, s);
    },
  },
};
