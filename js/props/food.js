// props/food.js — see dev/STUDIO.md §3 and the header of js/props.js.
// Food and drink as eaten, bought and carried in New York. Origin bottom-centre, y up negative.
// Sizes in figure units (adult = 100): an apple is about 3.6, a bagel 4.5 wide, a 2-litre bottle 14.
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, mix, g, rng, el, sw } from '../ink.js';

// ---- small helpers ------------------------------------------------------
const ln = (x1, y1, x2, y2, w = 0.8, stroke, op, dash) => line(x1, y1, x2, y2, { sw: w, stroke, op, dash });
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rot = (deg, cx, cy, inner) => g(inner, { tf: `rotate(${deg} ${cx} ${cy})` });
const mv = (dx, dy, inner) => g(inner, { tf: `translate(${dx} ${dy})` });
const sc = (sx, sy, inner) => g(inner, { tf: `scale(${sx} ${sy})` });
const arc = (cx, cy, rx, ry, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
  return [+(cx + rx * Math.cos(a)).toFixed(2), +(cy + ry * Math.sin(a)).toFixed(2)];
});
const f2 = n => +n.toFixed(2);
const K = mix(P.wood, P.sand, 0.55);           // cardboard
const KRAFT = mix(P.wood, P.sand, 0.7);        // paper bag
const FOIL = mix(P.steel, P.white, 0.45);
const CRUST = mix(P.wood, P.mustard, 0.35);
const CRUMB = mix(P.cream, P.white, 0.3);
const GLASS = mix(P.sky, P.white, 0.55);
const EGG = mix(P.yellow, P.white, 0.15);
const MEAT = mix(P.woodDark, P.brick, 0.35);
const RICE = P.white;
const ROSE = mix(P.red, P.plum, 0.3);
const DARKG = mix(P.green, INK, 0.3);

// A symmetric outline from [halfWidth, y] pairs listed bottom to top (bottles, jars, cups, glasses).
const lathe = (pts, fill, o) => {
  const L = pts.map(([r, y]) => `${f2(-r)} ${y}`), R = pts.slice().reverse().map(([r, y]) => `${f2(r)} ${y}`);
  return path('M' + L.join('L') + 'L' + R.join('L') + 'Z', fill, o);
};
// a little highlight stroke
const hi = (x1, y1, x2, y2, w = 0.8, op = 0.6) => ln(x1, y1, x2, y2, w, P.white, op);
// label band with text
const tag = (x, y, w, h, fill, s, tc = INK, size = 1, o = {}) => rect(x, y, w, h, fill, { sw: o.sw ?? 0.7, rx: o.rx })
  + (s ? text(x + w / 2, y + h / 2 + size * 0.36, s, { size, fill: tc, weight: 'bold' }) : '');
// a drink can, w wide, h tall
const can = ({ w = 3.8, h = 6.8, col = P.red, band, lab, labC = P.white, lid = P.steel, wave }) => {
  const x = w / 2, t = -h;
  return path(`M${-x + 0.4} 0Q${-x} 0 ${-x} -0.6L${-x} ${t + 1.2}L${-x + 0.5} ${t + 0.35}L${x - 0.5} ${t + 0.35}L${x} ${t + 1.2}L${x} -0.6Q${x} 0 ${x - 0.4} 0Z`, col)
    + (band ? rect(-x, t + h * 0.38, w, h * 0.26, band, { sw: 0.7 }) : '')
    + (wave ? path(`M${-x} ${t + h * 0.55}Q${-x / 2} ${t + h * 0.4} 0 ${t + h * 0.55}T${x} ${t + h * 0.55}`, 'none', { sw: 0.9, stroke: wave }) : '')
    + (lab ? text(0, t + h * 0.55, lab, { size: Math.min(1.2, w * 0.3), fill: labC, weight: 'bold' }) : '')
    + ln(-x + 0.2, t + 1.2, x - 0.2, t + 1.2, 0.5, undefined, 0.6) + ln(-x + 0.2, -0.7, x - 0.2, -0.7, 0.5, undefined, 0.6)
    + ellipse(0, t + 0.35, x - 0.5, 0.35, lid, { sw: 0.8 }) + ellipse(0.3, t + 0.35, 0.5, 0.18, mix(lid, INK, 0.3), { sw: 0 })
    + hi(-x + 0.6, t + 1.8, -x + 0.6, -1.4, 0.7, 0.55);
};
// a 3/4-view box: front w x h, depth d going up-right
const box3 = (w, h, d, front, side = mix(front, INK, 0.2), top = mix(front, P.white, 0.2)) => {
  const x = -w / 2 - d * 0.35, X = x + w, dx = d * 0.7, dy = d * 0.55;
  return poly([[x, -h], [x + dx, -h - dy], [X + dx, -h - dy], [X, -h]], top) + poly([[X, -h], [X + dx, -h - dy], [X + dx, -dy], [X, 0]], side) + rect(x, -h, w, h, front);
};
// face rectangle of box3 (for labels): [x, y, w, h]
const face = (w, h, d) => [-w / 2 - d * 0.35, -h, w, h];
// a crinkled snack bag
const crinkle = (w, h, col) => {
  const x = w / 2, n = Math.max(6, Math.round(w / 0.55)), zz = (y0, dir) => rep(n, i => `L${f2(dir * (-x + (i + 0.5) * w / n))} ${f2(y0 + (i % 2 ? 0 : -0.3 * dir))}`);
  return path(`M${-x} ${-h + 0.3}${zz(-h + 0.3, 1)}L${x} ${-h + 0.3}L${x - 0.2} ${-h + 1.1}Q${x + 0.25} ${-h / 2} ${x - 0.2} -1.1L${x} -0.3${zz(-0.3, -1)}L${-x} -0.3L${-x + 0.2} -1.1Q${-x - 0.25} ${-h / 2} ${-x + 0.2} ${-h + 1.1}Z`, col)
    + ln(-x + 0.2, -h + 1.1, x - 0.2, -h + 1.1, 0.5, undefined, 0.5) + ln(-x + 0.2, -1.1, x - 0.2, -1.1, 0.5, undefined, 0.5)
    + rep(Math.round(w / 1.2), i => ln(-x + 0.6 + i * 1.2, -h + 0.5, -x + 0.6 + i * 1.2, -h + 1, 0.3, undefined, 0.4) + ln(-x + 0.6 + i * 1.2, -0.5, -x + 0.6 + i * 1.2, -1, 0.3, undefined, 0.4));
};
// a stalk-end stem
const stem = (x, y, x2, y2, col = P.woodDark) => ln(x, y, x2, y2, 0.8) + ln(x, y, x2, y2, 0.45, col);
// leaf shape between two points with bulge b
const leafAt = (x1, y1, x2, y2, b, col = P.green, sw = 0.6) => {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * b, ny = dx / L * b;
  return path(`M${x1} ${y1}Q${f2(mx + nx)} ${f2(my + ny)} ${x2} ${y2}Q${f2(mx - nx)} ${f2(my - ny)} ${x1} ${y1}Z`, col, { sw })
    + ln(x1, y1, f2(x1 + dx * 0.75), f2(y1 + dy * 0.75), 0.4, undefined, 0.5);
};
// parallel lines at angle deg, spacing sp, clipped to an ellipse (pineapple, waffle, lattice)
const ellHatch = (cx, cy, rx, ry, deg, sp, w = 0.5, col, op) => {
  const a = deg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, R = Math.max(rx, ry); let s = '';
  for (let o = -R + sp / 2; o < R; o += sp) {
    const px = nx * o / rx, py = ny * o / ry, ux = dx / rx, uy = dy / ry, A = ux * ux + uy * uy, B = 2 * (px * ux + py * uy), C = px * px + py * py - 1, D = B * B - 4 * A * C;
    if (D <= 0) continue;
    const t1 = (-B - Math.sqrt(D)) / (2 * A), t2 = (-B + Math.sqrt(D)) / (2 * A);
    s += ln(f2(cx + nx * o + dx * t1), f2(cy + ny * o + dy * t1), f2(cx + nx * o + dx * t2), f2(cy + ny * o + dy * t2), w, col, op);
  }
  return s;
};
// a thick inked rope along any SVG path d (pretzels, noodles, handles)
const rope = (d, w, col) => el('path', { d, fill: 'none', stroke: INK, 'stroke-width': f2(w + sw(3.2)), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
  + el('path', { d, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
const seeds = (pts, col = INK, r = 0.18) => pts.map(([x, y]) => ellipse(x, y, r, r * 1.5, col, { sw: 0 })).join('');
const dots = (seed, n, x0, x1, y0, y1, col, r = 0.2, test) => {
  const R = rng(seed); let s = '';
  for (let i = 0; i < n * 4 && s.split('<').length <= n; i++) {
    const x = R.range(x0, x1), y = R.range(y0, y1);
    if (!test || test(x, y)) s += circle(f2(x), f2(y), r, col, { sw: 0 });
  }
  return s;
};

// ---- sandwich layers ----------------------------------------------------
// a wavy strip from x0..x1 whose middle is at y, thickness th (lettuce, bacon, cold cuts)
const wavy = (x0, x1, y, th, col, amp = 0.35, n = 6, o = {}) => {
  const dx = (x1 - x0) / n;
  let top = `M${x0} ${f2(y)}`, bot = '';
  for (let i = 0; i < n; i++) top += `Q${f2(x0 + dx * (i + 0.5))} ${f2(y - th / 2 - (i % 2 ? -amp : amp))} ${f2(x0 + dx * (i + 1))} ${f2(y - th / 2 * 0.2)}`;
  for (let i = n - 1; i >= 0; i--) bot += `Q${f2(x0 + dx * (i + 0.5))} ${f2(y + th / 2 + (i % 2 ? amp : -amp) * 0.6)} ${f2(x0 + dx * i)} ${f2(y + th / 2 * 0.2)}`;
  return path(top + `L${x1} ${f2(y + th / 2 * 0.2)}` + bot + 'Z', col, { sw: o.sw ?? 0.7 });
};
// melted cheese: a band with drips
const drip = (x0, x1, y, col = P.yellow, n = 4) => {
  const dx = (x1 - x0) / n;
  let d = `M${x0 - 0.2} ${f2(y - 0.3)}L${x1 + 0.2} ${f2(y - 0.3)}L${x1} ${f2(y + 0.3)}`;
  for (let i = n - 1; i >= 0; i--) { const xm = x0 + dx * (i + 0.5); d += `L${f2(xm + dx * 0.25)} ${f2(y + 0.3)}Q${f2(xm + 0.2)} ${f2(y + 1 + (i % 2) * 0.5)} ${f2(xm)} ${f2(y + 1 + (i % 2) * 0.5)}Q${f2(xm - 0.2)} ${f2(y + 1 + (i % 2) * 0.5)} ${f2(xm - dx * 0.25)} ${f2(y + 0.3)}`; }
  return path(d + `L${x0} ${f2(y + 0.3)}Z`, col, { sw: 0.7 });
};
// roll halves: dome top / flat bottom, x half-width r, spanning y0 (cut) up to y1
const bunTop = (r, y0, h, col = CRUST, o = {}) => path(`M${-r} ${y0}Q${-r - 0.2} ${f2(y0 - h)} 0 ${f2(y0 - h)}Q${r + 0.2} ${f2(y0 - h)} ${r} ${y0}Z`, col)
  + (o.kaiser ? path(`M${f2(-r * 0.5)} ${f2(y0 - h * 0.55)}Q0 ${f2(y0 - h * 0.95)} ${f2(r * 0.5)} ${f2(y0 - h * 0.55)}M0 ${f2(y0 - h * 0.98)}Q${f2(-r * 0.2)} ${f2(y0 - h * 0.5)} ${f2(-r * 0.35)} ${f2(y0 - h * 0.15)}M0 ${f2(y0 - h * 0.98)}Q${f2(r * 0.25)} ${f2(y0 - h * 0.5)} ${f2(r * 0.4)} ${f2(y0 - h * 0.12)}`, 'none', { sw: 0.5, op: 0.6 }) : '')
  + path(`M${f2(-r * 0.7)} ${f2(y0 - h * 0.6)}Q${f2(-r * 0.45)} ${f2(y0 - h * 0.92)} ${f2(-r * 0.1)} ${f2(y0 - h * 0.95)}`, 'none', { sw: 0.7, stroke: P.white, op: 0.45 });
const bunBot = (r, y0, h, col = CRUST) => path(`M${-r} ${y0}L${r} ${y0}Q${r + 0.1} ${f2(y0 + h)} ${f2(r - 0.6)} ${f2(y0 + h)}L${f2(-r + 0.6)} ${f2(y0 + h)}Q${-r - 0.1} ${f2(y0 + h)} ${-r} ${y0}Z`, col)
  + ln(-r + 0.3, y0 + 0.25, r - 0.3, y0 + 0.25, 0.6, CRUMB);
// foil or paper wrap round the bottom of a sandwich, top edge crinkled at y
const wrapLow = (r, y, col = FOIL) => path(`M${-r - 0.4} 0L${-r - 0.6} ${y}${rep(7, i => `L${f2(-r - 0.6 + (i + 1) * (2 * r + 1.2) / 7)} ${f2(y + (i % 2 ? 0 : -0.5))}`)}L${r + 0.4} 0Z`, col)
  + (col === FOIL ? path(`M${f2(-r * 0.6)} ${f2(y + 0.5)}L${f2(-r * 0.4)} -0.3M${f2(r * 0.3)} ${f2(y + 0.4)}L${f2(r * 0.5)} -0.5M${f2(-r * 0.05)} ${f2(y + 0.8)}L0.1 -1`, 'none', { sw: 0.5, stroke: P.white, op: 0.8 }) : '');
const sesame = (pts) => pts.map(([x, y]) => ellipse(x, y, 0.22, 0.12, P.cream, { sw: 0.25 })).join('');

// a bowl seen from the side, rim half-width r, height h; returns [body, rimEllipse args]
const bowlBody = (r, h, col) => rect(-r * 0.35, -0.4, r * 0.7, 0.4, col, { sw: 1, rx: 0.15 })
  + path(`M${-r} ${-h}C${-r} ${f2(-h * 0.3)} ${f2(-r * 0.55)} -0.35 0 -0.35C${f2(r * 0.55)} -0.35 ${r} ${f2(-h * 0.3)} ${r} ${-h}Z`, col);
const bowlTop = (r, h, col) => ellipse(0, -h, r, f2(r * 0.26), col, { sw: 1 });
const chopsticks = (x1, y1, x2, y2, col = mix(P.sand, P.wood, 0.3)) => capsule([[x1, y1], [x2, y2]], 0.35, col) + capsule([[x1 + 0.6, y1 + 0.1], [x2 + 0.7, y2]], 0.35, col);
const noodles = (x0, x1, y, n, col = P.cream, amp = 0.25) => rep(n, i => path(`M${x0} ${f2(y + i * 0.25)}` + rep(5, k => `Q${f2(x0 + (x1 - x0) * (k + 0.5) / 5)} ${f2(y + i * 0.25 + (k % 2 ? amp : -amp))} ${f2(x0 + (x1 - x0) * (k + 1) / 5)} ${f2(y + i * 0.25)}`), 'none', { sw: 0.5, stroke: mix(col, INK, 0.35) }));
const scallions = (seed, n, x0, x1, y0, y1) => { const r = rng(seed); return rep(n, () => circle(f2(r.range(x0, x1)), f2(r.range(y0, y1)), 0.22, P.green, { sw: 0.3 })); };

// a gable-top carton: front w x h, depth d, roof rise rh
const carton = (w, h, d, front, side = mix(front, INK, 0.15), roof = mix(front, P.white, 0.2), rh = w * 0.35) => {
  const a = w / 2, dx = d * 0.7, dy = d * 0.55, hx = dx / 2, hy = dy / 2;
  return poly([[a, -h], [a + dx, -h - dy], [a + dx, -dy], [a, 0]], side)
    + poly([[-a, -h], [a, -h], [a + hx, -h - hy - rh], [-a + hx, -h - hy - rh]], roof)
    + poly([[a, -h], [a + dx, -h - dy], [a + hx, -h - hy - rh]], mix(side, P.white, 0.15))
    + poly([[-a + hx, -h - hy - rh], [a + hx, -h - hy - rh], [a + hx + 0.1, -h - hy - rh - 0.8], [-a + hx + 0.1, -h - hy - rh - 0.8]], mix(roof, P.white, 0.3), { sw: 0.8 })
    + rect(-a, -h, w, h, front);
};
const glassy = (pts, liquid, top, o = {}) => {
  const L = pts.filter(([, y]) => y >= top).map(([r, y]) => [r - 0.25, y]);
  return lathe(pts, GLASS, { op: 0.55, sw: 0 }) + (L.length > 1 ? lathe([...L, [L[L.length - 1][0], top]], liquid, { sw: 0.6 }) : '') + lathe(pts, 'none');
};

// a tin can with a paper label: w wide, h tall
const tin = (w, h, labC, inner = '') => {
  const x = w / 2;
  return rect(-x, -h, w, h, P.steel, { rx: 0.25 }) + rect(-x, -h + 0.6, w, h - 1.2, labC, { sw: 0.7 })
    + rep(2, i => ln(-x, -h + 0.25 + i * 0.2, x, -h + 0.25 + i * 0.2, 0.35, undefined, 0.6)) + rep(2, i => ln(-x, -0.25 - i * 0.2, x, -0.25 - i * 0.2, 0.35, undefined, 0.6))
    + ellipse(0, -h, x, Math.min(0.35, w * 0.08), P.steel, { sw: 0.8 }) + inner + hi(-x + 0.4, -h + 0.9, -x + 0.4, -0.9, 0.6, 0.4);
};
// a jar: half-width r, height h, content colour, lid colour
const jar = (r, h, col, lid, inner = '') => lathe([[r - 0.2, 0], [r, -0.3], [r, -h + 1.6], [r - 0.3, -h + 1.1], [r - 0.4, -h + 1]], col)
  + rect(-r + 0.3, -h, 2 * r - 0.6, 1.1, lid, { rx: 0.25 }) + rep(5, i => ln(-r + 0.6 + i * (2 * r - 1.2) / 4, -h + 0.2, -r + 0.6 + i * (2 * r - 1.2) / 4, -h + 0.9, 0.3, undefined, 0.5))
  + inner + hi(-r + 0.5, -h + 2, -r + 0.5, -0.8, 0.7, 0.5);
// a plain paper sack (sugar, flour, rice) with folded top
const sack = (w, h, col, top = col) => path(`M${-w / 2} 0L${-w / 2} ${-h + 1}L${-w / 2 + 0.5} ${-h}L${w / 2 - 0.5} ${-h}L${w / 2} ${-h + 1}L${w / 2} 0Z`, col)
  + rect(-w / 2, -h, w, 1, top, { sw: 0.7 }) + ln(-w / 2 + 0.4, -h + 0.5, w / 2 - 0.4, -h + 0.5, 0.4, undefined, 0.5, '0.4 0.3');

export default {
  // ===== produce ===========================================================
  apple: {
    w: 3.8, h: 4.4, grip: [0, 0.9], label: 'Apple',
    draw: o => path('M0 -3.1C-1.2 -3.9 -2.1 -3 -1.9 -1.6C-1.8 -0.4 -0.9 0.1 0 -0.3C0.9 0.1 1.8 -0.4 1.9 -1.6C2.1 -3 1.2 -3.9 0 -3.1Z', o.color || P.red)
      + path('M-1.3 -2.7Q-1.6 -2 -1.4 -1.4', 'none', { sw: 0.6, stroke: P.white, op: 0.7 }) + stem(0, -3, 0.3, -4.2)
      + leafAt(0.25, -3.7, 1.7, -4.3, 0.45),
  },
  'banana-bunch': {
    w: 7.4, h: 5, grip: [-2.8, -4.2], label: 'Bananas',
    draw: o => {
      const b = col => path('M-2.9 -3.7Q-1.8 0.3 3.3 -0.8L3.5 -0.5Q3.7 -1.1 3.2 -1.4Q-0.6 -0.9 -2.2 -4Z', col, { sw: 1.2 })
        + path('M-2.3 -3.4Q-1 -1.2 3 -1.1', 'none', { sw: 0.4, op: 0.5 }) + circle(3.45, -0.65, 0.22, INK, { sw: 0 });
      const c = o.color || P.yellow;
      return rot(-22, -2.6, -4, b(mix(c, P.green, 0.15))) + rot(-8, -2.6, -4, b(c)) + rot(8, -2.6, -4, b(c))
        + capsule([[-2.6, -3.8], [-2.9, -4.7]], 0.8, mix(P.olive, P.wood, 0.3)) + rect(-3.3, -5, 0.8, 0.4, INK, { sw: 0 });
    },
  },
  orange: {
    w: 3.8, h: 3.9, grip: [0, 0.9], label: 'Orange',
    draw: o => circle(0, -1.85, 1.85, o.color || P.orange) + dots(11, 8, -1.3, 1.3, -3.2, -0.5, mix(P.orange, INK, 0.3), 0.12)
      + path('M-1.1 -2.9Q-1.5 -2.2 -1.3 -1.5', 'none', { sw: 0.6, stroke: P.white, op: 0.6 })
      + path('M0 -3.7L0.3 -3.35L0.65 -3.55L0.5 -3.15', 'none', { sw: 0.5, stroke: DARKG }) + circle(0, -3.55, 0.22, P.green, { sw: 0.4 }),
  },
  lemon: {
    w: 4.6, h: 3, grip: [0, 0.8], label: 'Lemon',
    draw: o => path('M-2.3 -1.5Q-2.4 -1.7 -2.1 -1.9Q-1.6 -3 0 -3Q1.6 -3 2.1 -1.9Q2.4 -1.7 2.3 -1.4Q2.3 -1.2 2.05 -1.1Q1.6 0 0 0Q-1.6 0 -2.05 -1.1Q-2.3 -1.2 -2.3 -1.5Z', o.color || P.yellow)
      + dots(4, 6, -1.4, 1.4, -2.4, -0.6, mix(P.yellow, P.wood, 0.5), 0.1) + path('M-1.2 -2.3Q-0.4 -2.65 0.5 -2.6', 'none', { sw: 0.6, stroke: P.white, op: 0.7 }),
  },
  limes: {
    w: 6.4, h: 4.8, grip: [0, -4.4], label: 'Bag of limes',
    draw: () => {
      const lime = (x, y, r) => circle(x, y, r, mix(P.green, P.yellow, 0.25)) + path(`M${x - r * 0.55} ${y - r * 0.3}Q${x - r * 0.3} ${y - r * 0.7} ${x + r * 0.1} ${y - r * 0.75}`, 'none', { sw: 0.5, stroke: P.white, op: 0.6 });
      return lime(-1.6, -1.4, 1.4) + lime(1.6, -1.4, 1.4) + lime(0, -1.3, 1.3) + lime(-0.9, -3.3, 1.3) + lime(1, -3.2, 1.3)
        + rep(7, i => ln(-3 + i, -0.1, -2.2 + i * 0.75, -4.4, 0.4, P.red, 0.9)) + rep(7, i => ln(3 - i, -0.1, 2.2 - i * 0.75, -4.4, 0.4, P.red, 0.9))
        + path('M-3 -0.1Q0 0.4 3 -0.1', 'none', { sw: 0.5, stroke: P.red }) + rect(-0.5, -4.8, 1, 0.7, P.yellow, { sw: 0.5 });
    },
  },
  mango: {
    w: 5.6, h: 4.2, grip: [0, 0.8], label: 'Mango',
    draw: () => path('M-2.7 -1.1Q-3 -3.7 0 -3.9Q2.9 -3.9 2.8 -1.8Q2.6 0 0.1 0Q-2.5 0 -2.7 -1.1Z', mix(P.yellow, P.orange, 0.45))
      + path('M-2.7 -1.4Q-2.8 -3.6 -0.2 -3.85Q1.8 -3.8 2.1 -3.1Q0.2 -3.6 -0.8 -2.3Q-1.6 -1.2 -2.7 -1.4Z', mix(P.red, P.orange, 0.3), { sw: 0 })
      + path('M-2.7 -1.1Q-3 -3.7 0 -3.9Q2.9 -3.9 2.8 -1.8Q2.6 0 0.1 0Q-2.5 0 -2.7 -1.1Z', 'none')
      + path('M1.6 -1.1Q2.1 -1.6 2.2 -2.3', 'none', { sw: 0.6, stroke: P.white, op: 0.6 }) + rect(-2.6, -3.85, 0.4, 0.6, P.woodDark, { sw: 0.5, tf: 'rotate(-30 -2.4 -3.6)' }),
  },
  avocado: {
    w: 5.8, h: 4.6, grip: [0, 0.8],
    label: 'Avocado, cut',
    draw: () => rot(-12, -1.6, -2, path('M-1.6 -4.3Q-0.4 -4.3 -0.1 -3Q0.3 -1.8 0.1 -0.9Q-0.4 0.1 -1.6 0.1Q-2.8 0.1 -3.3 -0.9Q-3.5 -1.8 -3.1 -3Q-2.8 -4.3 -1.6 -4.3Z', mix(DARKG, INK, 0.25)))
      + mv(3.1, 0, rot(10, -1.6, -2, path('M-1.6 -4.3Q-0.4 -4.3 -0.1 -3Q0.3 -1.8 0.1 -0.9Q-0.4 0.1 -1.6 0.1Q-2.8 0.1 -3.3 -0.9Q-3.5 -1.8 -3.1 -3Q-2.8 -4.3 -1.6 -4.3Z', P.green)
        + path('M-1.6 -3.9Q-0.7 -3.9 -0.45 -2.9Q-0.1 -1.8 -0.3 -1Q-0.7 -0.3 -1.6 -0.3Q-2.5 -0.3 -2.9 -1Q-3.1 -1.8 -2.75 -2.9Q-2.5 -3.9 -1.6 -3.9Z', mix(P.yellow, P.sage, 0.45), { sw: 0.5 })
        + circle(-1.6, -1.5, 0.95, P.woodDark, { sw: 0.8 }) + path('M-2 -1.9Q-1.8 -2.2 -1.4 -2.2', 'none', { sw: 0.4, stroke: P.white, op: 0.6 }))),
  },
  pineapple: {
    w: 7, h: 16, grip: [0, -4.5],
    label: 'Pineapple',
    draw: () => {
      const leaves = [[-3.4, -13.4], [3.4, -13.6], [-2.4, -15], [2.3, -15.2], [-1, -16], [0.9, -15.8], [0, -14.4], [-3.6, -11.6], [3.6, -11.8]];
      return leaves.map(([x, y]) => path(`M${f2(x * 0.15 - 0.8)} -9Q${f2(x * 0.55 - 0.6)} ${f2(y * 0.75 - 1.6)} ${x} ${y}Q${f2(x * 0.55 + 0.6)} ${f2(y * 0.75 - 2.2)} ${f2(x * 0.15 + 0.8)} -9Z`, mix(P.green, P.teal, 0.35), { sw: 0.8 })).join('')
        + ellipse(0, -4.7, 3.4, 4.7, mix(P.mustard, P.wood, 0.25))
        + ellHatch(0, -4.7, 3.35, 4.65, 55, 1.4, 0.55) + ellHatch(0, -4.7, 3.35, 4.65, 125, 1.4, 0.55)
        + dots(9, 16, -2.6, 2.6, -8, -1.4, P.woodDark, 0.2, (x, y) => (x * x) / 9 + ((y + 4.7) ** 2) / 18 < 1)
        + path('M-2.4 -7Q-2.9 -5 -2.4 -2.8', 'none', { sw: 0.8, stroke: P.white, op: 0.5 }) + ellipse(0, -4.7, 3.4, 4.7, 'none');
    },
  },
  watermelon: {
    w: 12, h: 8, grip: [0, -4],
    label: 'Watermelon',
    draw: () => ellipse(0, -3.9, 6, 3.9, mix(P.green, P.sage, 0.35))
      + rep(6, i => { const x = -4.6 + i * 1.85; return path(`M${x} ${-3.9 - 3.3 * Math.cos((x / 6) * 1.2)}Q${x - 0.7 + (i % 2) * 1.2} -3.9 ${x} ${-3.9 + 3.3 * Math.cos((x / 6) * 1.2)}`, 'none', { sw: 2.2, stroke: DARKG }); })
      + ellipse(0, -3.9, 6, 3.9, 'none') + path('M-4.4 -6Q-2.8 -7.2 -0.6 -7.4', 'none', { sw: 0.8, stroke: P.white, op: 0.5 })
      + ellipse(-1.2, -0.6, 2, 0.45, P.yellow, { sw: 0, op: 0.7 }) + circle(5.9, -4, 0.3, P.woodDark, { sw: 0.4 }),
  },
  'watermelon-slice': {
    w: 7, h: 4.4, grip: [0, 0.6],
    label: 'Watermelon slice',
    draw: () => path('M-3.5 -3.8Q0 0.6 3.5 -3.8Z', P.green) + path('M-3.1 -3.8Q0 0.1 3.1 -3.8Z', P.white, { sw: 0 })
      + path('M-2.9 -3.8Q0 -0.4 2.9 -3.8Z', mix(P.red, P.rose, 0.2), { sw: 0.6 }) + path('M-3.6 -3.8L3.6 -3.8', 'none', { sw: 1 })
      + seeds([[-1.8, -3.1], [-0.6, -2.3], [0.6, -2.4], [1.7, -3.1], [0, -3.3], [-1.1, -3.4], [1.1, -3.4]], INK, 0.16),
  },
  grapes: {
    w: 4.4, h: 6.4, grip: [0, -6],
    label: 'Grapes',
    draw: o => {
      const c = o.color || P.plum, pts = [[-1.5, -4.9], [0, -5], [1.5, -4.8], [-0.8, -3.7], [0.8, -3.7], [-1.7, -3.5], [1.7, -3.4], [-0.9, -2.4], [0.8, -2.3], [0, -1.3], [-0.1, -3.2], [0.1, -4.2], [0, -0.6]];
      return stem(0, -5.4, 0.4, -6.4, P.olive) + leafAt(0.4, -6.1, 2.2, -6.4, 0.5)
        + pts.map(([x, y]) => circle(x, y, 0.8, c, { sw: 0.7 }) + circle(x - 0.25, y - 0.25, 0.18, P.white, { sw: 0, op: 0.6 })).join('');
    },
  },
  strawberries: {
    w: 6, h: 4.8, grip: [0, 0.8],
    label: 'Pint of strawberries',
    draw: () => {
      const berry = (x, y, a) => rot(a, x, y, path(`M${x - 0.9} ${y - 0.6}Q${x - 0.9} ${y + 0.6} ${x} ${y + 1.1}Q${x + 0.9} ${y + 0.6} ${x + 0.9} ${y - 0.6}Q${x} ${y - 1} ${x - 0.9} ${y - 0.6}Z`, P.red, { sw: 0.7 })
        + path(`M${x - 0.7} ${y - 0.7}L${x - 0.2} ${y - 0.4}L${x} ${y - 0.95}L${x + 0.2} ${y - 0.4}L${x + 0.7} ${y - 0.7}`, P.green, { sw: 0.5 })
        + circle(x - 0.3, y, 0.08, P.yellow, { sw: 0 }) + circle(x + 0.3, y + 0.2, 0.08, P.yellow, { sw: 0 }) + circle(x, y + 0.5, 0.08, P.yellow, { sw: 0 }));
      return berry(-1.6, -3.4, -20) + berry(0.2, -3.9, 5) + berry(1.8, -3.3, 25) + berry(-0.7, -2.9, -5) + berry(1, -2.8, 12)
        + poly([[-2.6, 0], [2.6, 0], [3, -2.9], [-3, -2.9]], P.green) + rep(4, i => ln(-1.9 + i * 1.3, -2.6, -1.7 + i * 1.15, -0.3, 0.5, undefined, 0.5))
        + ln(-2.8, -1.5, 2.8, -1.5, 0.5, undefined, 0.5);
    },
  },
  cherries: {
    w: 3.8, h: 5.2, grip: [0.4, -5],
    label: 'Cherries',
    draw: () => path('M-1 -1.5Q-0.6 -3.8 0.5 -5M1.2 -1.4Q1.4 -3.6 0.5 -5', 'none', { sw: 0.9 }) + path('M-1 -1.5Q-0.6 -3.8 0.5 -5M1.2 -1.4Q1.4 -3.6 0.5 -5', 'none', { sw: 0.4, stroke: P.olive })
      + leafAt(0.5, -5, 1.9, -4.6, 0.4) + circle(-1.1, -0.95, 0.95, ROSE) + circle(1.3, -0.9, 0.95, ROSE)
      + circle(-1.4, -1.25, 0.22, P.white, { sw: 0, op: 0.7 }) + circle(1, -1.2, 0.22, P.white, { sw: 0, op: 0.7 }),
  },
  peach: {
    w: 3.9, h: 3.9, grip: [0, 0.9],
    label: 'Peach',
    draw: () => circle(0, -1.9, 1.9, mix(P.orange, P.pink, 0.45)) + path('M-1.6 -2.7Q-0.6 -3.7 0.4 -3.6Q1.6 -3.3 1.8 -2Q0.2 -3 -1.6 -2.7Z', mix(P.red, P.orange, 0.4), { sw: 0, op: 0.8 })
      + circle(0, -1.9, 1.9, 'none') + path('M0.1 -3.7Q-0.7 -2 0.1 -0.1', 'none', { sw: 0.5, op: 0.6 }) + stem(0.1, -3.7, 0.2, -4.1) + leafAt(0.2, -4, 1.4, -4.4, 0.35),
  },
  pear: {
    w: 3.6, h: 5.2, grip: [0, 0.9],
    label: 'Pear',
    draw: o => path('M0 -4.4Q-0.9 -4.4 -0.9 -3.3Q-0.9 -2.6 -1.5 -2Q-1.9 -1.4 -1.7 -0.8Q-1.3 0 0 0Q1.3 0 1.7 -0.8Q1.9 -1.4 1.5 -2Q0.9 -2.6 0.9 -3.3Q0.9 -4.4 0 -4.4Z', o.color || mix(P.yellow, P.sage, 0.45))
      + dots(3, 6, -1, 1, -3.4, -0.6, P.woodDark, 0.09) + path('M-1.1 -1.9Q-1.4 -1.3 -1.1 -0.8', 'none', { sw: 0.6, stroke: P.white, op: 0.7 }) + stem(0, -4.3, 0.35, -5.2),
  },
  plantains: {
    w: 11, h: 4.6, grip: [-4.6, -3.6],
    label: 'Plantains',
    draw: o => {
      const pl = (c) => path('M-4.8 -3.3Q-1 -0.2 5 -1.1L5.4 -0.7Q5.4 -1.5 5 -1.8Q-0.6 -1.6 -4.2 -3.9Z', c, { sw: 1.2 })
        + path('M-4.3 -3.3Q-0.6 -1.1 5 -1.45', 'none', { sw: 0.4, op: 0.5 }) + rect(5, -1.3, 0.6, 0.6, INK, { sw: 0, tf: 'rotate(20 5.3 -1)' });
      const c = o.color || mix(P.olive, P.yellow, 0.25);
      return rot(-10, -4.4, -3.6, pl(mix(c, P.green, 0.25))) + rot(-1, -4.4, -3.6, pl(c) + dots(6, 5, -2, 4, -2.1, -1.4, INK, 0.16)) + rot(8, -4.4, -3.6, pl(c) + dots(8, 6, -2, 4, -2.3, -1.4, INK, 0.16))
        + capsule([[-4.4, -3.4], [-5.3, -4.2]], 1, mix(P.olive, INK, 0.25));
    },
  },
  tomato: {
    w: 3.8, h: 3.4, grip: [0, 0.9],
    label: 'Tomato',
    draw: () => path('M0 -2.9Q-0.9 -3.3 -1.6 -2.8Q-2.1 -2.3 -1.95 -1.3Q-1.7 0 0 0Q1.7 0 1.95 -1.3Q2.1 -2.3 1.6 -2.8Q0.9 -3.3 0 -2.9Z', P.red)
      + path('M-0.9 -3Q-0.6 -2.2 -0.7 -1', 'none', { sw: 0.4, op: 0.4 }) + path('M0.9 -3Q0.6 -2.2 0.7 -1', 'none', { sw: 0.4, op: 0.4 })
      + path('M-1.1 -2.9L-0.3 -2.9L0 -3.4L0.3 -2.9L1.1 -2.9L0.3 -2.6L0 -2.4L-0.3 -2.6Z', P.green, { sw: 0.5 }) + path('M-1.4 -2.3Q-1.6 -1.7 -1.4 -1.2', 'none', { sw: 0.6, stroke: P.white, op: 0.7 }),
  },
  onion: {
    w: 3.8, h: 4.8, grip: [0, 0.9],
    label: 'Onion',
    draw: o => path('M-0.3 -3.9Q-0.6 -3.2 -1.4 -2.8Q-2 -2.4 -1.9 -1.4Q-1.6 -0.1 0 0Q1.6 -0.1 1.9 -1.4Q2 -2.4 1.4 -2.8Q0.6 -3.2 0.3 -3.9Z', o.color || mix(P.mustard, P.rust, 0.45))
      + path('M-0.3 -3.6Q-1.3 -2 -0.6 -0.1M0.3 -3.6Q1.3 -2 0.6 -0.1M0 -3.7L0 -0.1', 'none', { sw: 0.4, op: 0.5 })
      + path('M-0.3 -3.9L-0.6 -4.8M0.3 -3.9L0.5 -4.7M0 -3.9L0 -4.6', 'none', { sw: 0.5 }) + path('M-0.5 0Q0 0.3 0.5 0', 'none', { sw: 0.5 })
      + path('M-1.4 -2.4Q-1.7 -1.6 -1.3 -0.9', 'none', { sw: 0.6, stroke: P.white, op: 0.55 }),
  },
  garlic: {
    w: 3.2, h: 4, grip: [0, 0.9],
    label: 'Head of garlic',
    draw: () => path('M0 -3.2Q-0.5 -2.8 -1.2 -2.5Q-1.7 -2.1 -1.6 -1.1Q-1.3 -0.1 0 0Q1.3 -0.1 1.6 -1.1Q1.7 -2.1 1.2 -2.5Q0.5 -2.8 0 -3.2Z', mix(P.white, P.pink, 0.25))
      + path('M0 -3.1Q-1.1 -1.8 -0.7 0M0 -3.1Q1.1 -1.8 0.7 0M0 -3.1Q-0.3 -1.5 -0.1 0', 'none', { sw: 0.45, op: 0.6 }) + capsule([[0, -3.2], [0.1, -4]], 0.4, P.sand)
      + path('M-0.6 0.05Q0 0.35 0.6 0.05', 'none', { sw: 0.5 }),
  },
  potato: {
    w: 4.6, h: 3.2, grip: [0, 0.8],
    label: 'Potato',
    draw: () => path('M-2.2 -1.8Q-2.3 -3 -0.8 -3.1Q0.2 -2.9 1 -3.1Q2.4 -3 2.3 -1.6Q2.3 -0.2 0.8 0Q-0.2 -0.2 -1 0Q-2.3 0 -2.2 -1.8Z', mix(P.wood, P.sand, 0.45))
      + [[-1.2, -2.2], [0.6, -1.3], [1.5, -2.3], [-0.4, -0.8]].map(([x, y]) => path(`M${x - 0.2} ${y}Q${x} ${y - 0.2} ${x + 0.2} ${y}`, 'none', { sw: 0.5 })).join('')
      + dots(2, 6, -1.8, 1.8, -2.6, -0.4, mix(P.wood, INK, 0.3), 0.1),
  },
  carrots: {
    w: 5.6, h: 11, grip: [0, -6.2],
    label: 'Bunch of carrots',
    draw: () => {
      const fr = (x, a) => rot(a, 0, -6.2, path(`M${x} -6.2Q${x - 0.4} -8.6 ${x - 0.2} -10.8M${x} -6.2Q${x + 0.6} -8.8 ${x + 0.7} -10.4`, 'none', { sw: 0.6, stroke: P.green })
        + rep(4, i => circle(x - 0.3 + (i % 2) * 1, -8 - i * 0.7, 0.45, P.green, { sw: 0.4 })));
      const carrot = (x, a) => rot(a, 0, -6.2, poly([[x - 1, -6], [x + 1, -6], [x + 0.2, 0], [x - 0.15, 0]], P.orange, { sw: 1 })
        + ln(x - 0.5, -4.6, x - 0.1, -4.6, 0.45) + ln(x + 0.1, -3, x + 0.45, -3, 0.45) + ln(x - 0.3, -1.6, x, -1.6, 0.45));
      return fr(-1, -10) + fr(0, 0) + fr(1, 10) + carrot(-1, -10) + carrot(1, 10) + carrot(0, 0)
        + rect(-1.9, -6.7, 3.8, 0.9, P.blue, { sw: 0.6, rx: 0.3 });
    },
  },
  corn: {
    w: 4.6, h: 10, grip: [0, -1.5],
    label: 'Ear of corn',
    draw: () => {
      const husk = mix(P.sage, P.yellow, 0.3);
      return path('M-0.6 -0.2Q-3.6 -2.4 -2.2 -6.8Q-1.9 -3.2 -0.4 -1.6Z', husk) + path('M0.6 -0.2Q3.6 -2.4 2.4 -7.4Q1.9 -3.2 0.4 -1.6Z', husk)
        + path('M-1.2 -2Q-1.6 -6 -0.9 -8.8Q0 -10 0.9 -8.8Q1.6 -6 1.2 -2Z', P.yellow)
        + rep(6, i => ln(-1.3, -2.6 - i * 1.05, 1.3, -2.6 - i * 1.05, 0.35, P.mustard)) + rep(3, i => ln(-0.65 + i * 0.65, -2, -0.5 + i * 0.5, -9.3, 0.35, P.mustard))
        + path('M-1.2 -2Q-1.6 -6 -0.9 -8.8Q0 -10 0.9 -8.8Q1.6 -6 1.2 -2Z', 'none')
        + path('M-0.8 -0.2Q-2.2 -3 -1.2 -5Q-0.8 -2.4 0 -1.2Q0.8 -2.4 1.2 -5Q2.2 -3 0.8 -0.2Z', mix(husk, P.green, 0.3)) + rect(-0.5, -0.6, 1, 0.8, P.olive, { sw: 0.6 });
    },
  },
  broccoli: {
    w: 4.6, h: 5.6, grip: [0, -0.6],
    label: 'Broccoli',
    draw: () => poly([[-0.8, 0], [0.8, 0], [1, -2.8], [-1, -2.8]], P.sage) + ln(0, -0.4, 0, -2.6, 0.4, undefined, 0.5)
      + [[-1.5, -3.4, 1.1], [1.5, -3.4, 1.1], [0, -3.5, 1.2], [-0.9, -4.5, 1.1], [0.9, -4.5, 1.1]].map(([x, y, r]) => circle(x, y, r, DARKG, { sw: 0.9 })).join('')
      + dots(14, 14, -2.1, 2.1, -5.2, -2.6, mix(P.green, P.sage, 0.3), 0.18),
  },
  lettuce: {
    w: 5.6, h: 4.6, grip: [0, 0.8],
    label: 'Head of lettuce',
    draw: () => path('M-2.8 -1.4Q-3.2 -3.6 -1.4 -4Q-0.6 -4.8 0.4 -4.3Q1.6 -4.8 2.4 -3.6Q3.4 -2.6 2.8 -1Q2.2 0 0 0Q-2.4 0 -2.8 -1.4Z', mix(P.green, P.sage, 0.3))
      + path('M-1.8 -1Q-2.4 -2.6 -1 -3.4Q0 -3.9 1 -3.4Q2.4 -2.6 1.8 -1Q1 -0.4 0 -0.6Q-1 -0.4 -1.8 -1Z', mix(P.sage, P.yellow, 0.35), { sw: 0.8 })
      + path('M-0.6 -1.2Q-1 -2.4 0 -2.8Q1 -2.4 0.6 -1.2', 'none', { sw: 0.6 }) + path('M0 -0.6L0 -2.4M-1.4 -1.4L-2.6 -2.2M1.4 -1.4L2.5 -2.4', 'none', { sw: 0.4, op: 0.5 })
      + path('M-2.8 -2.6Q-2.4 -2.2 -2.9 -1.8M2.9 -2.2Q2.5 -1.8 3 -1.4', 'none', { sw: 0.5 }),
  },
  cilantro: {
    w: 4.4, h: 10, grip: [0, -3.4],
    label: 'Bunch of cilantro',
    draw: o => {
      const c = o.color || P.green;
      return rep(7, i => ln(-0.6 + i * 0.2, 0, -1.8 + i * 0.6, -6.4, 0.9) + ln(-0.6 + i * 0.2, 0, -1.8 + i * 0.6, -6.4, 0.5, mix(c, P.sage, 0.4)))
        + [[-1.8, -6.8], [-0.6, -7.6], [0.7, -7.4], [1.8, -6.6], [-1.2, -8.8], [0.3, -9.4], [1.4, -8.5], [-2.1, -8], [2.1, -7.8]].map(([x, y]) =>
          path(`M${x - 0.8} ${y + 0.3}Q${x - 0.9} ${y - 0.5} ${x - 0.3} ${y - 0.6}Q${x} ${y - 1.1} ${x + 0.4} ${y - 0.6}Q${x + 0.9} ${y - 0.4} ${x + 0.8} ${y + 0.3}Q${x} ${y + 0.7} ${x - 0.8} ${y + 0.3}Z`, c, { sw: 0.6 })).join('')
        + rect(-0.75, -3.9, 1.5, 0.9, P.blue, { sw: 0.6, rx: 0.3 }) + ln(-0.4, -3.45, 0.4, -3.45, 0.4, P.white);
    },
  },
  'chili-peppers': {
    w: 5, h: 5, grip: [0, -2.4],
    label: 'Chili peppers',
    draw: () => {
      const chili = (a, col) => rot(a, 0, -4.4, path('M-0.5 -4.2Q-0.8 -1.6 0.2 0Q0.9 -1.6 0.5 -4.2Z', col, { sw: 0.8 }) + path('M-0.55 -4.3L0.55 -4.3L0.3 -4.6Z', P.green, { sw: 0.5 }) + ln(0, -4.5, 0.3, -5, 0.6, P.olive));
      return chili(-30, P.red) + chili(25, P.green) + chili(-5, mix(P.red, P.orange, 0.2)) + chili(45, P.red);
    },
  },
  eggplant: {
    w: 3.8, h: 7.4, grip: [0, -6.4],
    label: 'Eggplant',
    draw: () => path('M0 -5.6Q-1.2 -5.6 -1.2 -4.2Q-1.3 -3.2 -1.8 -2Q-2 0 0 0Q2 0 1.8 -2Q1.3 -3.2 1.2 -4.2Q1.2 -5.6 0 -5.6Z', P.plum)
      + path('M-1.2 -4.6L-0.6 -5.9L0 -5.2L0.6 -5.9L1.2 -4.6L0.4 -5L0 -4.5L-0.4 -5Z', P.green, { sw: 0.6 }) + capsule([[0, -5.8], [0.2, -7]], 0.5, P.green)
      + path('M-1 -3.4Q-1.4 -2.2 -1.1 -1.1', 'none', { sw: 0.7, stroke: P.white, op: 0.55 }),
  },
  coconut: {
    w: 4.6, h: 4.4, grip: [0, 0.8],
    label: 'Coconut',
    draw: () => path('M0 -4.4Q-2.3 -4.2 -2.3 -2.2Q-2.3 0 0 0Q2.3 0 2.3 -2.2Q2.3 -4.2 0 -4.4Z', P.woodDark)
      + rep(9, i => ln(-1.9 + i * 0.47, -3.6 + (i % 3) * 0.6, -1.6 + i * 0.47, -2.6 + (i % 3) * 0.6, 0.4, P.sand, 0.7)) + rep(6, i => ln(-1.4 + i * 0.55, -1.6 + (i % 2) * 0.4, -1.1 + i * 0.55, -0.6, 0.4, P.sand, 0.7))
      + circle(-0.5, -3.6, 0.25, INK, { sw: 0 }) + circle(0.4, -3.65, 0.25, INK, { sw: 0 }) + circle(0, -3.15, 0.25, INK, { sw: 0 }),
  },

  // ===== bodega and deli ===================================================
  'bacon-egg-cheese': {
    w: 7, h: 5.4, grip: [0, -0.8], label: 'Bacon, egg and cheese on a roll',
    draw: () => bunBot(3, -1.5, 1.1) + ellipse(0, -1.9, 3.1, 0.55, EGG, { sw: 0.7 }) + ellipse(-0.6, -1.85, 1, 0.3, P.white, { sw: 0, op: 0.7 })
      + drip(-2.9, 2.9, -2.4, mix(P.yellow, P.orange, 0.35)) + wavy(-3.3, 3.2, -2.85, 0.6, ROSE, 0.3, 5) + wavy(-3, 3.1, -3.15, 0.45, mix(ROSE, P.white, 0.3), 0.25, 4, { sw: 0.5 })
      + bunTop(3.1, -3.3, 2.1, CRUST, { kaiser: true }) + wrapLow(3.2, -0.9),
  },
  'sausage-egg-cheese': {
    w: 7, h: 5.6, grip: [0, -0.8], label: 'Sausage, egg and cheese on a roll',
    // a round browned sausage patty under the egg and the melting cheese
    draw: () => bunBot(3, -1.5, 1.1) + ellipse(0, -1.95, 2.9, 0.62, mix(MEAT, P.wood, 0.3), { sw: 0.7 }) + ellipse(0, -2.55, 3.1, 0.5, EGG, { sw: 0.7 })
      + drip(-2.9, 2.9, -2.9, mix(P.yellow, P.orange, 0.35)) + ellipse(-0.6, -2.6, 0.9, 0.25, P.white, { sw: 0, op: 0.7 })
      + bunTop(3.1, -3.4, 2.1, CRUST, { kaiser: true }) + wrapLow(3.2, -0.9),
  },
  'chopped-cheese': {
    w: 9.4, h: 4.6, grip: [0, -0.8], label: 'Chopped cheese on a hero roll',
    draw: () => {
      const r = rng(31);
      return bunBot(4.4, -1.4, 1) + wavy(-4.6, 4.6, -1.7, 0.5, P.green, 0.3, 8)
        + rect(-4.3, -2.9, 8.6, 1.2, MEAT, { sw: 0.7, rx: 0.5 }) + rep(14, i => circle(f2(-4 + i * 0.6 + r.range(-0.1, 0.1)), f2(r.range(-2.8, -1.9)), 0.3, mix(MEAT, INK, 0.25), { sw: 0 }))
        + drip(-4.1, 4.1, -2.9, mix(P.yellow, P.orange, 0.5), 6) + rep(3, i => ellipse(-2.6 + i * 2.6, -3.25, 0.8, 0.3, P.red, { sw: 0.5 }))
        + path('M-4.6 -3.2Q-4.8 -4.6 -2.8 -4.6L2.8 -4.6Q4.8 -4.6 4.6 -3.2Z', CRUST) + rep(3, i => path(`M${-2.6 + i * 2.2} -4.5Q${-2 + i * 2.2} -4.1 ${-1.8 + i * 2.2} -3.6`, 'none', { sw: 0.5, op: 0.6 }))
        + wrapLow(4.6, -1.2, P.white) + ln(-3.6, -0.6, 3.4, -0.6, 0.4, P.gray);
    },
  },
  hero: {
    w: 13, h: 4.6, grip: [0, -1], label: 'Italian hero on wax paper',
    draw: () => rect(-6.5, -0.7, 13, 0.7, mix(P.white, P.sand, 0.4), { sw: 0.7 }) + bunBot(5.8, -1.6, 1)
      + wavy(-6.1, 6.1, -1.8, 0.45, P.green, 0.35, 10) + rep(8, i => ellipse(-5.2 + i * 1.5, -2.25, 0.85, 0.35, i % 2 ? P.rose : mix(P.red, P.brick, 0.4), { sw: 0.5 }))
      + drip(-5.6, 5.6, -2.65, mix(P.cream, P.yellow, 0.4), 6) + wavy(-5.8, 5.8, -2.95, 0.4, mix(P.pink, P.rose, 0.5), 0.2, 8, { sw: 0.5 })
      + path('M-6 -3.1Q-6.4 -4.6 -4 -4.6L4 -4.6Q6.4 -4.6 6 -3.1Z', CRUST) + sesame([[-4.2, -4.1], [-2.6, -4.3], [-1, -4], [0.6, -4.3], [2.2, -4], [3.8, -4.2], [-3.4, -3.6], [1.4, -3.6], [4.6, -3.7]])
      + path('M-5 -4.2Q-3 -4.6 -0.5 -4.5', 'none', { sw: 0.7, stroke: P.white, op: 0.45 }),
  },
  'egg-sandwich': {
    w: 7.6, h: 4.2, grip: [0, 0.7], label: 'Egg and cheese on toast, cut in half',
    draw: () => {
      const T = mix(P.mustard, P.wood, 0.3), half = (x0, x1, apex) => poly([[x0, -1.7], [x1, -1.7], [apex, -4]], T, { sw: 1 })
        + poly([[x0 + 0.45, -1.95], [x1 - 0.45, -1.95], [apex, -3.5]], mix(T, P.cream, 0.55), { sw: 0 })
        + rect(x0, -0.5, x1 - x0, 0.5, CRUMB, { sw: 0.7, rx: 0.15 }) + rect(x0 - 0.05, -0.85, x1 - x0 + 0.1, 0.38, P.white, { sw: 0.6, rx: 0.15 })
        + ellipse((x0 + x1) / 2, -0.75, 0.7, 0.28, P.yellow, { sw: 0.5 }) + rect(x0 - 0.1, -1.15, x1 - x0 + 0.2, 0.3, mix(P.yellow, P.orange, 0.45), { sw: 0.5 })
        + path(`M${x1 - 0.3} -0.9Q${x1 + 0.1} -0.5 ${x1} -0.3`, 'none', { sw: 0.7, stroke: mix(P.yellow, P.orange, 0.45) }) + rect(x0, -1.7, x1 - x0, 0.55, CRUMB, { sw: 0.7, rx: 0.15 });
      return half(-3.6, -0.2, -3) + rot(-8, 1.9, -0.8, half(0.2, 3.6, 3.1));
    },
  },



  bagel: {
    w: 4.8, h: 2.4, grip: [0, 0.7], label: 'Sesame bagel',
    draw: o => path('M-2.4 -1.3Q-2.4 -2.4 0 -2.4Q2.4 -2.4 2.4 -1.3L2.4 -0.9Q2.3 0 0 0Q-2.3 0 -2.4 -0.9Z', o.color || mix(P.wood, P.mustard, 0.4))
      + ellipse(0, -1.55, 0.75, 0.3, mix(P.woodDark, INK, 0.2), { sw: 0.6 }) + path('M-2.3 -1.1Q0 -0.1 2.3 -1.1', 'none', { sw: 0.45, op: 0.5 })
      + path('M-1.7 -2Q-0.6 -2.35 0.4 -2.3', 'none', { sw: 0.6, stroke: P.white, op: 0.5 }) + sesame([[-1.5, -1.6], [-1, -2], [1.2, -1.9], [1.7, -1.4], [-0.2, -2.1], [0.8, -1.2], [-1.3, -1.1], [0.4, -2.2]]),
  },
  'bagel-schmear': {
    w: 5, h: 3.6, grip: [0, 0.7], label: 'Bagel with cream cheese',
    draw: () => {
      const b = mix(P.wood, P.mustard, 0.4);
      return path('M-2.4 -1Q-2.4 -0.1 0 0Q2.4 -0.1 2.4 -1L2.4 -1.4L-2.4 -1.4Z', b) + ln(-2.3, -1.3, 2.3, -1.3, 0.8, CRUMB)
        + path('M-2.5 -1.4Q-2.7 -2 -2.3 -2.3Q-1.8 -1.9 -1.2 -2.3Q-0.4 -1.9 0.3 -2.3Q1.1 -1.9 1.8 -2.3Q2.6 -2 2.5 -1.4Q1.7 -1.1 1.1 -1.4Q0.2 -1.1 -0.6 -1.4Q-1.5 -1.1 -2.5 -1.4Z', P.white, { sw: 0.8 })
        + path('M-2.4 -2.4Q-2.4 -3.6 0 -3.6Q2.4 -3.6 2.4 -2.4L2.3 -2.2L-2.3 -2.2Z', b) + ln(-2.2, -2.3, 2.2, -2.3, 0.7, CRUMB)
        + sesame([[-1.4, -3], [-0.6, -3.3], [0.6, -3.35], [1.5, -2.9], [0.1, -2.9]]) + path('M-1.6 -3.2Q-0.8 -3.5 0 -3.5', 'none', { sw: 0.6, stroke: P.white, op: 0.5 });
    },
  },
  'buttered-roll': {
    w: 5.6, h: 3.8, grip: [0, 0.7], label: 'Buttered roll',
    draw: () => bunBot(2.6, -1.2, 1.2, mix(P.wood, P.sand, 0.35)) + rect(-2.5, -1.75, 5, 0.55, P.yellow, { sw: 0.6, rx: 0.2 }) + rect(-0.8, -1.95, 1.8, 0.4, mix(P.yellow, P.white, 0.4), { sw: 0.5 })
      + bunTop(2.65, -1.7, 2.1, mix(P.wood, P.sand, 0.35), { kaiser: true }) + rect(-2.8, -0.9, 5.6, 0.9, mix(P.white, P.sand, 0.3), { sw: 0.6 })
      + ln(-2.4, -0.45, 2.4, -0.45, 0.4, P.gray),
  },
  'deli-coffee': {
    w: 7.4, h: 9.6, grip: [0, -4], label: 'Coffee in a blue paper cup',
    draw: o => {
      const c = o.color || P.blue;
      return poly([[-2.6, 0], [2.6, 0], [3.3, -7.5], [-3.3, -7.5]], c) + ln(-2.65, -0.8, 2.65, -0.8, 0.7, P.white) + ln(-3.2, -6.8, 3.2, -6.8, 0.7, P.white)
        + path('M-2.9 -6.2L-2.9 -5.6L-2.3 -5.6L-2.3 -6.2L-1.7 -6.2L-1.7 -5.6L-1.1 -5.6L-1.1 -6.2L-0.5 -6.2L-0.5 -5.6L0.1 -5.6L0.1 -6.2L0.7 -6.2L0.7 -5.6L1.3 -5.6L1.3 -6.2L1.9 -6.2L1.9 -5.6L2.5 -5.6L2.5 -6.2L3 -6.2', 'none', { sw: 0.5, stroke: P.white })
        + path('M-2.6 -1.8L-2.6 -1.2L-2 -1.2L-2 -1.8L-1.4 -1.8L-1.4 -1.2L-0.8 -1.2L-0.8 -1.8L-0.2 -1.8L-0.2 -1.2L0.4 -1.2L0.4 -1.8L1 -1.8L1 -1.2L1.6 -1.2L1.6 -1.8L2.2 -1.8L2.2 -1.2L2.7 -1.2', 'none', { sw: 0.5, stroke: P.white })
        + ellipse(0, -3.6, 1.8, 1.4, P.white, { sw: 0.6 }) + path('M-0.6 -4.4Q-0.9 -3.6 -0.3 -2.8Q0.2 -3.4 0.4 -4.4Z', c, { sw: 0 }) + path('M0.3 -4.3Q0.9 -3.6 0.5 -2.9', 'none', { sw: 0.5, stroke: c })
        + rect(-3.7, -9, 7.4, 1.8, P.white, { rx: 0.8 }) + ln(-3.4, -8.1, 3.4, -8.1, 0.4, undefined, 0.5) + rect(-1.4, -9.5, 2.8, 0.6, P.white, { sw: 0.7, rx: 0.3 }) + ln(-1, -9.2, 1, -9.2, 0.6);
    },
  },
  muffin: {
    w: 4.8, h: 4.8, grip: [0, 0.7], label: 'Blueberry muffin',
    draw: () => poly([[-1.7, 0], [1.7, 0], [2.1, -2.4], [-2.1, -2.4]], P.white) + rep(6, i => ln(-1.5 + i * 0.6, -0.1, -1.85 + i * 0.74, -2.3, 0.4, undefined, 0.5))
      + path('M-2.4 -2.2Q-2.8 -4.6 0 -4.7Q2.8 -4.6 2.4 -2.2Q1.2 -2.6 0 -2.3Q-1.2 -2.6 -2.4 -2.2Z', mix(P.mustard, P.wood, 0.3))
      + [[-1.2, -3.4], [0.4, -4], [1.4, -3], [-0.2, -2.9], [0.9, -3.8], [-1.6, -2.8]].map(([x, y]) => circle(x, y, 0.32, P.navy, { sw: 0.4 })).join('')
      + dots(5, 6, -1.6, 1.6, -4.3, -2.7, P.cream, 0.15) + path('M-1.6 -3.9Q-0.8 -4.4 0 -4.45', 'none', { sw: 0.6, stroke: P.white, op: 0.5 }),
  },
  donut: {
    w: 4.8, h: 2.4, grip: [0, 0.7], label: 'Frosted donut',
    draw: o => path('M-2.4 -1.2Q-2.4 -2.4 0 -2.4Q2.4 -2.4 2.4 -1.2Q2.4 0 0 0Q-2.4 0 -2.4 -1.2Z', mix(P.mustard, P.wood, 0.25))
      + path('M-2.3 -1.4Q-2.4 -2.35 0 -2.35Q2.4 -2.35 2.3 -1.4Q2.1 -1 1.7 -1.3Q1.3 -0.8 0.8 -1.1Q0.2 -0.6 -0.4 -1Q-1 -0.7 -1.4 -1.1Q-1.9 -0.9 -2.3 -1.4Z', o.color || P.pink, { sw: 0.7 })
      + ellipse(0, -1.6, 0.75, 0.32, mix(P.mustard, P.woodDark, 0.5), { sw: 0.6 })
      + [[-1.5, -1.7, P.yellow], [-1, -2.1, P.blue], [1.3, -2, P.green], [1.6, -1.5, P.white], [0.4, -2.2, P.red], [-0.6, -1.2, P.teal], [0.9, -1.2, P.yellow]].map(([x, y, c], i) => ln(x, y, x + (i % 2 ? 0.3 : -0.25), y + 0.15, 0.6, c)).join(''),
  },
  'crumb-cake': {
    w: 4.6, h: 3, grip: [0, 0.7], label: 'Crumb cake',
    draw: () => {
      const r = rng(21);
      return rect(-2.3, -1.6, 4.6, 1.6, mix(P.cream, P.yellow, 0.3), { sw: 0.8 }) + rep(8, () => circle(f2(r.range(-2, 2)), f2(r.range(-1.2, -0.3)), 0.1, P.mustard, { sw: 0 }))
        + path('M-2.3 -1.6' + rep(9, i => `Q${f2(-2.05 + i * 0.5)} ${f2(-2.6 - r.range(0, 0.5))} ${f2(-1.8 + i * 0.5)} -1.9`) + 'L2.3 -1.6Z', mix(P.wood, P.mustard, 0.35), { sw: 0.8 })
        + rep(6, i => circle(f2(-1.7 + i * 0.7 + r.range(-0.1, 0.1)), f2(-2.2 - r.range(0, 0.35)), f2(r.range(0.3, 0.42)), mix(P.wood, P.mustard, 0.25), { sw: 0.6 }))
        + dots(22, 12, -1.9, 1.9, -2.35, -1.95, P.white, 0.12) + rect(-2.7, -0.35, 5.4, 0.35, P.white, { sw: 0.5 });
    },
  },


  // ===== bakery =============================================================
  challah: {
    w: 11, h: 4.6, grip: [0, -2], label: 'Challah',
    draw: () => {
      const C = mix(P.wood, P.mustard, 0.45);
      return path('M-5.4 -0.2Q-5.8 -2.6 -3.4 -3.4Q0 -4.4 3.4 -3.4Q5.8 -2.6 5.4 -0.2Q0 0.4 -5.4 -0.2Z', mix(C, P.woodDark, 0.25))
        + rep(5, i => { const x = -4 + i * 2, h = 2.6 - Math.abs(i - 2) * 0.45; return rot(i % 2 ? -25 : 25, x, -1.4, ellipse(x, -1.4 - (2.6 - h) * 0.2, 1.3, h * 0.65, C, { sw: 0.9 }) + path(`M${x - 0.6} ${f2(-1.9 - h * 0.3)}Q${x} ${f2(-2.2 - h * 0.4)} ${x + 0.5} ${f2(-2 - h * 0.3)}`, 'none', { sw: 0.6, stroke: P.white, op: 0.6 })); })
        + rep(4, i => { const x = -3 + i * 2; return rot(i % 2 ? 25 : -25, x, -3, ellipse(x, -3.1, 1.25, 0.85, mix(C, P.mustard, 0.25), { sw: 0.8 })); })
        + sesame([[-3, -3.5], [-1, -3.7], [1, -3.4], [3, -3.6], [-2, -2.3], [2, -2.2], [0, -2.6]]);
    },
  },

  babka: {
    w: 9, h: 4.6, grip: [0, -1.8], label: 'Chocolate babka',
    draw: () => {
      const C = mix(P.woodDark, P.wood, 0.4), CH = mix(P.woodDark, INK, 0.35);
      return path('M-4.4 0L-4.4 -3Q-4.4 -4.4 -2.6 -4.4L2.6 -4.4L2.6 0Z', C)
        + path('M-3.4 -4.4Q-2.4 -2.8 -1.2 -4.4Q0 -2.6 1.2 -4.4', 'none', { sw: 0.8, stroke: CH }) + path('M-4.2 -2.4Q-2.2 -1.4 -0.2 -2.6Q1.2 -1.6 2.5 -2.2', 'none', { sw: 0.8, stroke: CH })
        + path('M2.6 0L2.6 -4.4Q4.6 -4.6 4.6 -3L4.6 0Z', CRUMB)
        + path('M3.6 -2.1Q3.2 -2.6 3.6 -2.9Q4.2 -3 4.2 -2.3Q4.1 -1.3 3.4 -1.3Q2.9 -1.4 2.9 -2.4Q3 -3.7 3.9 -3.8M3.5 -0.6Q4.5 -0.5 4.5 -1.6', 'none', { sw: 0.8, stroke: CH })
        + path('M2.6 -4.4Q4.6 -4.6 4.6 -3L4.6 0', 'none', { sw: 0.5, stroke: C })
        + path('M-3.6 -4Q-2 -4.3 0 -4.25', 'none', { sw: 0.7, stroke: P.white, op: 0.4 });
    },
  },

  concha: {
    w: 5, h: 3.2, grip: [0, 0.7], label: 'Concha (pan dulce)',
    draw: o => path('M-2.5 -0.5Q-2.5 0 -1.8 0L1.8 0Q2.5 0 2.5 -0.5L2.5 -0.9L-2.5 -0.9Z', mix(P.wood, P.mustard, 0.4))
      + path('M-2.6 -0.9Q-2.8 -3.2 0 -3.2Q2.8 -3.2 2.6 -0.9Z', o.color || P.pink)
      + path('M0 -0.95L0 -3.15M-1.2 -0.95Q-1.2 -2.4 0 -3.15M1.2 -0.95Q1.2 -2.4 0 -3.15M-2.2 -1Q-2.2 -2.2 0 -3.15M2.2 -1Q2.2 -2.2 0 -3.15', 'none', { sw: 0.5, stroke: mix(P.wood, P.mustard, 0.4) })
      + path('M-2.6 -0.9Q-2.8 -3.2 0 -3.2Q2.8 -3.2 2.6 -0.9Z', 'none'),
  },
  cannoli: {
    w: 6.6, h: 2.8, grip: [0, 0.6], label: 'Cannoli',
    draw: () => rot(-8, 0, -1.3, rect(-2.4, -2.4, 4.8, 2.2, mix(P.mustard, P.wood, 0.4), { rx: 1 }) + rep(4, i => path(`M${-1.6 + i * 1.1} -2.3Q${-1.9 + i * 1.1} -1.3 ${-1.6 + i * 1.1} -0.3`, 'none', { sw: 0.5, op: 0.5 }))
      + rep(6, i => circle(-1.8 + i * 0.7, -2.1 + (i % 2) * 0.3, 0.12, mix(P.mustard, P.white, 0.4), { sw: 0 }))
      + ellipse(-2.7, -1.3, 0.85, 1.1, P.cream) + ellipse(2.7, -1.3, 0.85, 1.1, P.cream)
      + seeds([[-2.9, -1.6], [-2.5, -0.9], [2.5, -1.7], [2.9, -1]], P.woodDark, 0.12) + seeds([[-2.6, -1.9], [2.8, -1.4]], P.green, 0.14)),
  },

  'black-and-white-cookie': {
    w: 5.2, h: 3, grip: [0, 0.7], label: 'Black-and-white cookie',
    draw: () => path('M-2.6 -1.3Q-2.6 -0.2 0 0Q2.6 -0.2 2.6 -1.3L2.6 -1.7L-2.6 -1.7Z', mix(P.mustard, P.wood, 0.25))
      + path('M0.1 -3Q-2.6 -3 -2.6 -1.7Q-2.6 -0.5 0.1 -0.45Z', P.white) + path('M0.1 -3Q2.6 -3 2.6 -1.7Q2.6 -0.5 0.1 -0.45Z', mix(P.woodDark, INK, 0.55))
      + path('M1.1 -2.6Q1.8 -2.5 2.1 -2.1', 'none', { sw: 0.5, stroke: P.white, op: 0.5 }),
  },
  croissant: {
    w: 6.4, h: 3.2, grip: [0, 0.7], label: 'Croissant',
    draw: () => {
      const C = mix(P.mustard, P.wood, 0.35);
      return path('M-3.2 -0.4Q-3.6 -1.1 -2.4 -1.6L-1.6 -0.4Z', C, { sw: 0.8 }) + path('M3.2 -0.4Q3.6 -1.1 2.4 -1.6L1.6 -0.4Z', C, { sw: 0.8 })
        + path('M-2.8 -0.4Q-2.6 -2 -1.6 -2.4L-0.6 -0.3Z', C, { sw: 0.8 }) + path('M2.8 -0.4Q2.6 -2 1.6 -2.4L0.6 -0.3Z', C, { sw: 0.8 })
        + path('M-1.8 -0.3Q-1.6 -3.2 0 -3.2Q1.6 -3.2 1.8 -0.3Q0 0.2 -1.8 -0.3Z', mix(C, P.mustard, 0.3), { sw: 0.9 })
        + path('M-1.2 -2.6Q0 -2.9 1 -2.6', 'none', { sw: 0.6, stroke: P.white, op: 0.55 });
    },
  },
  'bread-loaf': {
    w: 8.6, h: 4.6, grip: [0, -2], label: 'Round loaf of bread',
    draw: () => path('M-4.2 -0.6Q-4.6 -4.6 0 -4.6Q4.6 -4.6 4.2 -0.6Q4 0 3.2 0L-3.2 0Q-4 0 -4.2 -0.6Z', mix(P.wood, P.mustard, 0.25))
      + path('M-2.8 -3.6Q-1.6 -2.8 -1.8 -1.6M-0.6 -4.2Q0.6 -3 0.3 -1.6M1.8 -3.8Q2.8 -2.8 2.6 -1.8', CRUMB, { sw: 0.8 })
      + dots(13, 14, -3.6, 3.6, -4.2, -1, P.white, 0.14, (x, y) => (x * x) / 14 + ((y + 1.8) ** 2) / 8 < 1),
  },
  baguette: {
    w: 4, h: 15, grip: [0, -5], label: 'Baguette in a paper sleeve',
    draw: () => rot(8, 0, -7.5, capsule([[0, -1.2], [0, -14]], 2.4, mix(P.mustard, P.wood, 0.4)) + rep(4, i => path(`M-0.7 ${-12.6 + i * 1.6}Q0 ${-13.4 + i * 1.6} 0.8 ${-12.2 + i * 1.6}`, 'none', { sw: 0.6 }))
      + poly([[-1.9, 0], [1.9, 0], [1.9, -8], [0.5, -7.2], [-0.4, -8.2], [-1.9, -7.4]], mix(P.white, P.sand, 0.35)) + ln(-1.3, -3.2, 1.3, -3.2, 0.5, P.red) + ln(-1.3, -2.6, 1.3, -2.6, 0.5, P.red)),
  },
  'bakery-box': {
    w: 10, h: 6.4, grip: [0, -6.2], label: 'Bakery box tied with string',
    draw: () => box3(8.4, 3.8, 3, P.white, mix(P.white, P.gray, 0.4), mix(P.white, P.sand, 0.2))
      + ln(-1.05, -3.8, -1.05, 0, 1, P.red) + ln(-1.05, -3.8, 1, -5.45, 1, P.red) + ln(-4.25, -4.62, 4.25, -4.62, 1, P.red)
      + ln(-5.25, -2, 3.15, -2, 1, P.red) + ln(3.15, -2, 5.25, -3.6, 1, P.red)
      + path('M-0.7 -5.1Q-1.6 -6.6 -0.7 -6.4Q-0.3 -6.2 -0.4 -5.1Q0.1 -6.6 0.6 -6.2Q0.9 -5.8 -0.4 -5.1', 'none', { sw: 0.6, stroke: P.red }),
  },
  cupcake: {
    w: 3.8, h: 4.8, grip: [0, 0.7], label: 'Cupcake',
    draw: o => poly([[-1.4, 0], [1.4, 0], [1.8, -2], [-1.8, -2]], P.yellow) + rep(5, i => ln(-1.2 + i * 0.6, -0.1, -1.5 + i * 0.75, -1.9, 0.4, undefined, 0.5))
      + path('M-1.9 -2Q-2.2 -2.9 -1.3 -3Q-1.6 -3.8 -0.6 -3.8Q-0.6 -4.6 0.2 -4.4Q0.4 -4.8 0.5 -4.4Q1.4 -4.1 0.9 -3.5Q1.9 -3.4 1.4 -2.8Q2.2 -2.6 1.9 -2Z', o.color || P.pink, { sw: 0.9 })
      + path('M-1.4 -2.6Q0 -2.3 1.4 -2.7M-0.9 -3.4Q0 -3.1 0.9 -3.4', 'none', { sw: 0.4, op: 0.5 }) + circle(0.3, -4.5, 0.45, P.red, { sw: 0.6 }),
  },
  'cookie-tin': {
    w: 9, h: 4.2, grip: [0, 0.6], label: 'Blue butter-cookie tin',
    draw: () => path('M-4.4 -3Q-4.4 -0.1 0 0Q4.4 -0.1 4.4 -3Z', P.navy) + ln(-4.4, -1.6, 4.4, -1.6, 0.5, P.white, 0.6)
      + ellipse(0, -3, 4.4, 1.2, P.blue) + ellipse(0, -3, 3.6, 0.9, 'none', { sw: 0.6, stroke: P.white }) + ellipse(0, -3, 1.8, 0.45, mix(P.blue, P.white, 0.4), { sw: 0.5 })
      + rep(4, i => circle(-3.2 + i * 2.1, -0.9, 0.35, P.white, { sw: 0.4 })) + path('M-3.6 -3.6Q-1 -4.1 1 -4', 'none', { sw: 0.7, stroke: P.white, op: 0.5 }),
  },

  // ===== street and cart food ==============================================
  pretzel: {
    w: 7.6, h: 5.6, grip: [0, 0.6], label: 'Soft pretzel',
    draw: () => {
      const C = mix(P.woodDark, P.wood, 0.45), r = rng(4);
      const a = 'M1.5 -0.7C1 -2 0.2 -3.2 -0.6 -4.2C-1.4 -5.2 -3.2 -5 -3.3 -3.4C-3.4 -1.6 -1.8 -0.4 0 -0.4C1.8 -0.4 3.4 -1.6 3.3 -3.4C3.2 -5 1.4 -5.2 0.6 -4.2';
      const b = 'M0.6 -4.2C-0.2 -3.2 -1 -2 -1.5 -0.7';
      const salt = [[-2.8, -4.1], [-1.6, -4.8], [-3.1, -2.4], [-2.2, -1], [-0.8, -0.4], [0.9, -0.5], [2.4, -1.1], [3.2, -2.5], [2.8, -4.2], [1.6, -4.8], [0.8, -2.4], [-0.9, -2.3], [-0.1, -3.6]];
      return rope(a, 1.3, C) + rope(b, 1.3, C) + path('M-2.8 -4.3Q-2.2 -4.9 -1.4 -4.8', 'none', { sw: 0.6, stroke: P.white, op: 0.4 })
        + salt.map(([x, y]) => rect(x, y, 0.3, 0.24, P.white, { sw: 0.2, tf: `rotate(${r.int(0, 80)} ${x} ${y})` })).join('');
    },
  },

  'hot-dog': {
    w: 8, h: 3.4, grip: [0, 0.6], label: 'Hot dog from the cart',
    draw: () => rect(-3.6, -0.5, 7.2, 0.5, P.white, { sw: 0.6 }) + capsule([[-3.6, -1.9], [3.6, -1.9]], 1.1, mix(P.brick, P.rust, 0.4))
      + path('M-3.3 -0.6Q-3.6 -2 -2.4 -2L2.4 -2Q3.6 -2 3.3 -0.6Q3 -0.4 2.6 -0.4L-2.6 -0.4Q-3 -0.4 -3.3 -0.6Z', mix(P.mustard, P.wood, 0.25))
      + capsule([[-3.4, -2.3], [3.4, -2.3]], 1, mix(P.brick, P.rust, 0.4)) + path('M-2.8 -2.5L-2.3 -2.1L-1.8 -2.6L-1.3 -2.1L-0.8 -2.6L-0.3 -2.1L0.2 -2.6L0.7 -2.1L1.2 -2.6L1.7 -2.1L2.2 -2.6L2.7 -2.2', 'none', { sw: 0.6, stroke: P.yellow })
      + path('M-2.6 -2.9Q-1 -3.4 2.6 -2.9Q2.4 -2.6 -2.4 -2.6Z', mix(P.mustard, P.wood, 0.25), { sw: 0.8 })
      + rep(5, i => rect(-1.8 + i * 0.8, -2.85, 0.3, 0.25, mix(P.red, P.rose, 0.4), { sw: 0 })),
  },
  'halal-platter': {
    w: 8.6, h: 4, grip: [0, 0.6], label: 'Chicken over rice in a foil tray',
    draw: () => {
      const r = rng(8);
      return poly([[-3.8, 0], [3.8, 0], [4.3, -2.6], [-4.3, -2.6]], FOIL) + rep(8, i => ln(-3.4 + i, -0.3, -3.8 + i * 1.08, -2.3, 0.4, undefined, 0.4))
        + ellipse(0, -2.7, 4.2, 0.9, mix(P.yellow, P.white, 0.45), { sw: 0.8 }) + rect(-4.5, -2.9, 9, 0.5, FOIL, { rx: 0.25, sw: 0.7 })
        + rep(9, i => rect(f2(-0.2 + r.range(-0.2, 0.2) + (i % 3) * 0.9), f2(-3.9 + Math.floor(i / 3) * 0.4 + r.range(0, 0.2)), 0.8, 0.55, mix(P.wood, P.mustard, 0.3), { sw: 0.5, rx: 0.15 }))
        + wavy(-3.4, -0.8, -3.1, 0.6, P.green, 0.3, 4, { sw: 0.5 }) + circle(-2.6, -3.5, 0.35, P.red, { sw: 0.4 }) + circle(-1.6, -3.5, 0.35, P.red, { sw: 0.4 })
        + poly([[2.4, -3.2], [4, -3.6], [3.4, -2.6]], mix(P.sand, P.white, 0.3), { sw: 0.6 })
        + path('M-1 -3.3Q-0.5 -4 0 -3.4Q0.5 -4.1 1 -3.4Q1.5 -4 2 -3.4', 'none', { sw: 0.7, stroke: P.white }) + path('M0.2 -3.2Q0.6 -3.7 1.2 -3.2', 'none', { sw: 0.6, stroke: P.red });
    },
  },
  knish: {
    w: 4.8, h: 3.4, grip: [0, 0.6], label: 'Potato knish',
    draw: () => {
      const C = mix(P.mustard, P.wood, 0.45);
      return rect(-2.9, -0.4, 5.8, 0.4, P.white, { sw: 0.5 }) + path('M-2.3 -2.2L-2.3 -0.8Q-2.3 -0.3 0 -0.3Q2.3 -0.3 2.3 -0.8L2.3 -2.2Z', C)
        + ellipse(0, -2.3, 2.3, 0.95, mix(C, P.mustard, 0.3), { sw: 1 }) + path('M0 -2.3Q-0.6 -2.9 0.2 -3Q1.2 -2.9 0.9 -2.2Q0.3 -1.6 -0.9 -1.9Q-1.7 -2.4 -0.9 -3', 'none', { sw: 0.6, stroke: mix(C, INK, 0.4) })
        + path('M-2 -1.6Q-1.8 -1 -1.2 -0.8', 'none', { sw: 0.6, stroke: P.white, op: 0.45 }) + path('M0.6 -2.6Q1.4 -2.3 1.6 -1.8', 'none', { sw: 0.8, stroke: P.yellow });
    },
  },

  arepa: {
    w: 5, h: 3.4, grip: [0, 0.6], label: 'Arepa stuffed with beef and cheese',
    draw: () => {
      const M = mix(P.cream, P.yellow, 0.3), ch = mix(P.wood, P.mustard, 0.3);
      return path('M-2.5 -0.8Q-2.5 0 0 0Q2.5 0 2.5 -0.8L2.5 -1.1L-2.5 -1.1Z', M) + wavy(-2.5, 2.5, -1.4, 0.7, MEAT, 0.3, 7, { sw: 0.6 })
        + rep(6, i => ln(-2.1 + i * 0.8, -1.7, -1.7 + i * 0.8, -1.2, 0.35, mix(MEAT, INK, 0.3))) + wavy(-2.3, 2.6, -1.85, 0.4, P.white, 0.2, 5, { sw: 0.5 })
        + path('M-2.5 -2Q-2.5 -3.4 0 -3.4Q2.5 -3.4 2.5 -2Z', M) + ellipse(-1.2, -2.8, 0.45, 0.2, ch, { sw: 0 }) + ellipse(0.6, -3, 0.55, 0.22, ch, { sw: 0 }) + ellipse(1.6, -2.4, 0.35, 0.16, ch, { sw: 0 })
        + ellipse(-0.4, -2.3, 0.3, 0.14, ch, { sw: 0 }) + path('M-2.4 -2Q0 -1.8 2.4 -2', 'none', { sw: 0.5, op: 0.5 });
    },
  },

  empanada: {
    w: 5.4, h: 2.4, grip: [0, 0.6], label: 'Empanada',
    draw: () => {
      const C = mix(P.mustard, P.wood, 0.45), pts = arc(0, -0.15, 2.45, 2.05, 186, 354, 14);
      return path('M-2.7 -0.1Q-2.6 -2.4 0 -2.4Q2.6 -2.4 2.7 -0.1Q0 0.25 -2.7 -0.1Z', C)
        + path('M-2.2 -0.2Q-2.1 -1.7 0 -1.75Q2.1 -1.7 2.2 -0.2', 'none', { sw: 0.5, op: 0.6 })
        + pts.map(([x, y]) => { const k = Math.hypot(x, y + 0.15); return ln(f2(x * 0.84), f2(-0.15 + (y + 0.15) * 0.84), f2(x * 1.05), f2(-0.15 + (y + 0.15) * 1.05), 0.5, mix(C, INK, 0.4)); }).join('')
        + dots(3, 5, -1.4, 1.4, -1.5, -0.6, mix(P.woodDark, P.wood, 0.3), 0.1) + path('M-1.4 -1.4Q-0.4 -1.75 0.6 -1.7', 'none', { sw: 0.6, stroke: P.white, op: 0.5 });
    },
  },

  'beef-patty': {
    w: 6, h: 4.2, grip: [0, 0.6], label: 'Beef patty in a paper sleeve',
    draw: () => path('M-2.8 -0.2Q-2.6 -3.8 0 -3.8Q2.6 -3.8 2.8 -0.2Z', mix(P.yellow, P.mustard, 0.3))
      + rep(10, i => { const [x, y] = arc(0, -0.2, 2.65, 3.45, 182 + i * 17.5, 182 + i * 17.5, 1)[0]; const [x2, y2] = arc(0, -0.2, 2.2, 2.95, 182 + i * 17.5, 182 + i * 17.5, 1)[0]; return ln(f2(x), f2(y), f2(x2), f2(y2), 0.45, mix(P.mustard, P.wood, 0.4)); })
      + poly([[-3, 0], [3, 0], [3, -2], [1.6, -1.6], [0, -2.1], [-1.6, -1.6], [-3, -2]], mix(P.white, P.sand, 0.3)) + ln(-2.6, -0.8, 2.6, -0.8, 0.4, undefined, 0.3),
  },
  dumplings: {
    w: 7.6, h: 3.6, grip: [0, 0.6], label: 'Pan-fried dumplings',
    draw: () => {
      const dump = x => path(`M${x - 1.3} -1.6Q${x - 1.3} -3.2 ${x} -3.3Q${x + 1.3} -3.2 ${x + 1.3} -1.6Z`, P.white, { sw: 0.8 })
        + rep(4, i => path(`M${f2(x - 0.8 + i * 0.5)} -2.6Q${f2(x - 0.6 + i * 0.5)} -3.4 ${f2(x - 0.4 + i * 0.5)} -2.9`, 'none', { sw: 0.4 })) + rect(x - 1.3, -1.9, 2.6, 0.35, mix(P.mustard, P.wood, 0.4), { sw: 0 });
      return poly([[-3.4, 0], [3.4, 0], [3.8, -1.8], [-3.8, -1.8]], P.white) + ln(-3.5, -0.9, 3.5, -0.9, 0.4, undefined, 0.4)
        + dump(-2.2) + dump(2.2) + mv(0, 0.2, dump(0)) + rect(-3.9, -1.9, 7.8, 0.4, P.white, { sw: 0.6, rx: 0.2 })
        + poly([[-3.8, -1.8], [3.8, -1.8], [4, -3.6], [-4, -3.6]], 'none', { sw: 0 });
    },
  },
  tamale: {
    w: 7, h: 2.8, grip: [0, 0.6], label: 'Tamale in its husk',
    draw: () => path('M-3.5 -1.3Q-2.6 -2.8 0 -2.6L2.4 -2.6Q3.5 -2.2 3.5 -1.3Q3.5 -0.4 2.4 0L0 0Q-2.6 0.1 -3.5 -1.3Z', mix(P.sand, P.mustard, 0.3))
      + rep(5, i => ln(-1.6 + i * 0.9, -2.4, -1.6 + i * 0.9 - 0.1, -0.2, 0.4, mix(P.wood, P.sand, 0.4))) + path('M-0.6 -2.3Q1.6 -2.6 2.8 -1.3Q1.6 -0.2 -0.6 -0.3Q-1.2 -1.3 -0.6 -2.3Z', mix(P.yellow, P.cream, 0.45), { sw: 0.7 })
      + ellipse(1.1, -1.3, 0.9, 0.45, mix(P.brick, P.rust, 0.4), { sw: 0.5 }) + path('M-3.5 -1.3L-4 -1.5L-3.9 -1', 'none', { sw: 0.6 }),
  },
  churro: {
    w: 3, h: 11, grip: [0, -3], label: 'Churro',
    draw: () => rot(6, 0, -5, rect(-0.8, -10.8, 1.6, 10.4, mix(P.mustard, P.wood, 0.4), { rx: 0.6 }) + rep(3, i => ln(-0.4 + i * 0.4, -10.4, -0.4 + i * 0.4, -4, 0.45, mix(P.woodDark, P.wood, 0.4)))
      + dots(19, 18, -0.7, 0.7, -10.4, -4.4, P.white, 0.11) + poly([[-1.3, 0], [1.3, 0], [1.4, -4.6], [0.5, -4], [-0.3, -4.7], [-1.4, -4.2]], P.white) + ln(-1, -1.6, 1, -1.6, 0.4, P.red)),
  },
  'italian-ice': {
    w: 3.6, h: 4.8, grip: [0, -1.2], label: 'Italian ice in a paper cup',
    draw: o => poly([[-1.3, 0], [1.3, 0], [1.6, -2.6], [-1.6, -2.6]], P.white) + ln(-1.45, -1.9, 1.45, -1.9, 0.6, P.red) + ln(-1.38, -1.4, 1.38, -1.4, 0.6, P.green)
      + path('M-1.8 -2.6Q-2 -3.8 -0.6 -3.9Q-0.2 -4.4 0.6 -4Q1.9 -3.8 1.8 -2.6Z', o.color || mix(P.red, P.rose, 0.3), { sw: 0.9 })
      + path('M-1.1 -3.4Q-0.6 -3.7 0 -3.6', 'none', { sw: 0.6, stroke: P.white, op: 0.6 }) + rect(-1.8, -2.75, 3.6, 0.35, P.white, { sw: 0.6, rx: 0.15 })
      + rot(18, 0.8, -3.4, rect(0.55, -4.8, 0.55, 2, mix(P.sand, P.wood, 0.2), { sw: 0.5, rx: 0.25 })),
  },
  'candied-nuts': {
    w: 3, h: 4.6, grip: [0, -1.4], label: 'Bag of candied nuts',
    draw: () => path('M-1.2 -3.6L-1.2 -3.8L1.2 -3.8L1.2 -3.6Q1.5 -2 1.3 0L-1.3 0Q-1.5 -2 -1.2 -3.6Z', P.white, { sw: 1 })
      + [[-0.7, -4.1], [0.1, -4.3], [0.8, -4], [-0.3, -3.9], [0.5, -4.5]].map(([x, y]) => ellipse(x, y, 0.45, 0.35, mix(P.wood, P.mustard, 0.35), { sw: 0.5 })).join('')
      + dots(2, 4, -0.6, 0.7, -4.6, -3.8, P.white, 0.08) + ellipse(0, -1.6, 0.7, 0.55, 'none', { sw: 0.5, stroke: P.red }) + text(0, -1.4, 'NUTS', { size: 0.45, fill: P.red, weight: 'bold' }),
  },
  elote: {
    w: 3, h: 10.6, grip: [0, -1.6], label: 'Elote on a stick',
    draw: () => rect(-0.25, -3.2, 0.5, 3.2, mix(P.sand, P.wood, 0.2), { sw: 0.6 })
      + path('M-1.3 -3Q-1.5 -6.6 -0.9 -9.4Q0 -10.6 0.9 -9.4Q1.5 -6.6 1.3 -3Q0 -2.4 -1.3 -3Z', P.yellow)
      + path('M-1.25 -6.4Q-0.6 -6.8 0 -6.3Q0.6 -6.9 1.3 -6.4L1.3 -7.6Q0.6 -8.2 0 -7.6Q-0.6 -8.2 -1.2 -7.6Z', P.white, { sw: 0.5 })
      + rep(5, i => ln(-1.2, -3.6 - i * 1.15, 1.2, -3.6 - i * 1.15, 0.35, P.mustard)) + dots(7, 14, -1.1, 1.1, -9, -3.6, mix(P.red, P.brick, 0.2), 0.12)
      + dots(9, 10, -1, 1, -8, -4, P.white, 0.15) + path('M-1.3 -3Q-1.5 -6.6 -0.9 -9.4Q0 -10.6 0.9 -9.4Q1.5 -6.6 1.3 -3Q0 -2.4 -1.3 -3Z', 'none'),
  },
  'shish-kebab': {
    w: 2.6, h: 12, grip: [0, -1.6], label: 'Shish kebab on a skewer',
    draw: () => ln(0, 0, 0, -11.8, 0.9) + ln(0, 0, 0, -11.8, 0.45, mix(P.sand, P.wood, 0.2))
      + [[-3.4, MEAT], [-4.6, P.green], [-5.8, MEAT], [-7, P.red], [-8.2, MEAT], [-9.4, mix(P.yellow, P.white, 0.3)], [-10.6, MEAT]].map(([y, c]) =>
        c === MEAT ? rect(-1.1, y - 0.5, 2.2, 1.1, c, { sw: 0.7, rx: 0.3 }) + ln(-0.9, y - 0.1, 0.9, y - 0.25, 0.4, INK, 0.5) : rect(-1.2, y - 0.3, 2.4, 0.6, c, { sw: 0.6, rx: 0.2 })).join(''),
  },
  gyro: {
    w: 4.4, h: 7.2, grip: [0, -1.8], label: 'Gyro in pita and foil',
    draw: () => path('M-1.8 -0.2L-2 -4.6Q-1.6 -6.8 0 -6.9Q1.6 -6.8 2 -4.6L1.8 -0.2Z', mix(P.cream, P.sand, 0.4))
      + wavy(-1.8, 1.8, -5.4, 0.8, P.green, 0.4, 4, { sw: 0.6 }) + rep(3, i => rect(-1.4 + i * 0.95, -6.4 + (i % 2) * 0.3, 0.9, 0.8, MEAT, { sw: 0.5, rx: 0.2 })) + circle(0.7, -5.6, 0.45, P.red, { sw: 0.5 })
      + path('M-1 -6Q-0.5 -6.5 0 -6Q0.5 -6.5 1 -6', 'none', { sw: 0.6, stroke: P.white })
      + path('M-2.1 0L-2.2 -4.3L-1.4 -4.6L-0.6 -4.1L0.2 -4.6L1 -4.1L1.6 -4.5L2.2 -4.2L2.1 0Z', FOIL)
      + path('M-1.2 -3.6L-1 -0.6M0.6 -3.8L0.4 -1', 'none', { sw: 0.5, stroke: P.white, op: 0.8 }),
  },
  'mango-on-a-stick': {
    w: 4.4, h: 10, grip: [0, -1.6], label: 'Mango flower on a stick',
    draw: () => rect(-0.25, -4, 0.5, 4, mix(P.sand, P.wood, 0.2), { sw: 0.6 })
      + rep(5, i => rot(-50 + i * 25, 0, -4.4, path('M-0.6 -4.4Q-1 -7.8 0 -9.6Q1 -7.8 0.6 -4.4Z', mix(P.yellow, P.orange, 0.45), { sw: 0.7 })))
      + rot(0, 0, -4.4, path('M-0.7 -4.4Q-1.1 -8 0 -9.9Q1.1 -8 0.7 -4.4Z', mix(P.yellow, P.orange, 0.35), { sw: 0.8 })) + dots(12, 8, -1.6, 1.6, -8, -5, mix(P.red, P.brick, 0.3), 0.13),
  },
  samosa: {
    w: 4.4, h: 3.6, grip: [0, 0.6], label: 'Samosa',
    draw: () => poly([[-2.2, -0.1], [2.2, -0.1], [0.2, -3.5]], mix(P.mustard, P.wood, 0.35)) + poly([[0.2, -3.5], [2.2, -0.1], [1.4, -0.4]], mix(P.mustard, P.wood, 0.55), { sw: 0.6 })
      + path('M-2.2 -0.1Q0 0.3 2.2 -0.1', 'none', { sw: 0.6 }) + dots(4, 8, -1.2, 1, -2, -0.5, mix(P.woodDark, P.wood, 0.3), 0.12)
      + path('M-1.2 -1.6Q-0.6 -2.6 -0.2 -2.9', 'none', { sw: 0.6, stroke: P.white, op: 0.5 }),
  },
  'egg-roll': {
    w: 5.6, h: 2.2, grip: [0, 0.6], label: 'Egg roll',
    draw: () => rect(-2.6, -2, 5.2, 1.9, mix(P.mustard, P.wood, 0.3), { rx: 0.9 }) + dots(6, 14, -2.2, 2.2, -1.8, -0.4, mix(P.mustard, P.woodDark, 0.4), 0.14)
      + path('M-1.8 -2Q-1.4 -1 -1.8 -0.1M1.8 -2Q2.2 -1 1.8 -0.1', 'none', { sw: 0.5, op: 0.6 }) + path('M-1.6 -1.7Q0 -1.9 1.4 -1.75', 'none', { sw: 0.6, stroke: P.white, op: 0.5 }),
  },
  bao: {
    w: 4, h: 3, grip: [0, 0.6], label: 'Steamed bun',
    draw: () => path('M-2 -0.4Q-2.4 -2.6 0 -2.9Q2.4 -2.6 2 -0.4Q1.6 0 0 0Q-1.6 0 -2 -0.4Z', P.white)
      + path('M0 -2.9L-0.3 -2.3M0 -2.9L0.4 -2.2M0 -2.9L-0.9 -2.4M0 -2.9L1 -2.4', 'none', { sw: 0.45, op: 0.6 }) + circle(0, -2.9, 0.22, P.red, { sw: 0 })
      + path('M-1.5 -1.6Q-1.5 -0.9 -1 -0.6', 'none', { sw: 0.5, op: 0.4 }),
  },

  // ===== restaurant and takeout ============================================
  'pho-bowl': {
    w: 10, h: 6.6, grip: [0, -0.6], label: 'Bowl of pho',
    draw: () => bowlBody(4.4, 3.6, P.white) + path('M-4.2 -2.9Q0 -2.2 4.2 -2.9', 'none', { sw: 0.9, stroke: P.blue }) + rep(5, i => circle(-2.6 + i * 1.3, -1.9 + Math.abs(i - 2) * 0.15, 0.25, P.blue, { sw: 0 }))
      + bowlTop(4.4, 3.6, mix(P.mustard, P.wood, 0.35)) + noodles(-3.2, 2.8, -3.9, 3, P.white, 0.2)
      + [[-2, -3.5], [-0.2, -3.25], [1.6, -3.5]].map(([x, y]) => ellipse(x, y, 0.95, 0.42, mix(MEAT, P.rose, 0.35), { sw: 0.6 })).join('')
      + scallions(6, 10, -3, 3, -4.2, -3) + ln(0.8, -3.9, 2.2, -4.1, 0.6, P.cream) + ln(1, -4.1, 2.6, -3.8, 0.6, P.cream)
      + path('M-3.6 -3.7L-2.6 -4.2L-2.8 -3.4Z', mix(P.green, P.yellow, 0.3), { sw: 0.6 }) + leafAt(2.6, -3.6, 3.6, -4.3, 0.35)
      + chopsticks(-1.6, -3.7, 3.4, -6.4) + path('M-4.4 -3.6Q-4.6 -4.6 -3.8 -4.8L-3.4 -4.6Q-3.8 -4 -3.4 -3.6', P.white, { sw: 0.7 }),
  },
  'ramen-bowl': {
    w: 9, h: 6.6, grip: [0, -0.6], label: 'Bowl of ramen',
    draw: () => bowlBody(4, 3.4, mix(P.red, INK, 0.25)) + path('M-3.9 -2.7Q0 -2 3.9 -2.7', 'none', { sw: 0.7, stroke: P.white, op: 0.7 })
      + bowlTop(4, 3.4, mix(P.orange, P.sand, 0.45)) + noodles(-3, 2.6, -3.65, 3, P.yellow, 0.18)
      + rect(-3, -5.6, 1.6, 2.4, INK, { sw: 0.6, tf: 'rotate(-10 -2.2 -4.4)' })
      + ellipse(1.6, -3.5, 1.2, 0.55, mix(P.pink, P.rose, 0.4), { sw: 0.6 }) + ellipse(1.6, -3.5, 0.6, 0.25, 'none', { sw: 0.4, op: 0.6 })
      + ellipse(-0.6, -3.55, 0.9, 0.6, P.white, { sw: 0.6 }) + ellipse(-0.6, -3.55, 0.48, 0.32, P.orange, { sw: 0.4 })
      + ellipse(0.6, -3.2, 0.8, 0.5, P.white, { sw: 0.6 }) + ellipse(0.6, -3.2, 0.42, 0.28, P.orange, { sw: 0.4 })
      + scallions(9, 9, -1.6, 3, -4, -3) + chopsticks(-0.2, -3.6, 2.8, -6.6, INK),
  },
  'dim-sum-basket': {
    w: 7.4, h: 4.6, grip: [0, -0.8], label: 'Dim sum in a bamboo steamer',
    draw: () => {
      const B = mix(P.sand, P.mustard, 0.3);
      return path('M-3.4 -2.4L-3.4 -0.4Q-3.4 0 -3 0L3 0Q3.4 0 3.4 -0.4L3.4 -2.4Z', B) + ln(-3.4, -1.2, 3.4, -1.2, 0.5, mix(B, INK, 0.4)) + rep(9, i => ln(-3 + i * 0.75, -2.3, -3 + i * 0.75, -0.2, 0.35, mix(B, INK, 0.3)))
        + ellipse(0, -2.4, 3.4, 0.9, mix(B, P.white, 0.3), { sw: 1 }) + ellipse(0, -2.4, 3, 0.7, mix(P.white, P.sage, 0.2), { sw: 0.6 })
        + [[-1.6, -2.4], [0.2, -2.6], [1.8, -2.4], [-0.6, -1.95], [1, -2]].map(([x, y]) => path(`M${f2(x - 0.85)} ${y}Q${f2(x - 0.9)} ${f2(y - 1.4)} ${x} ${f2(y - 1.5)}Q${f2(x + 0.9)} ${f2(y - 1.4)} ${f2(x + 0.85)} ${y}Z`, mix(P.white, P.pink, 0.2), { sw: 0.6 })
          + path(`M${f2(x - 0.3)} ${f2(y - 1.2)}L${x} ${f2(y - 0.5)}M${f2(x + 0.3)} ${f2(y - 1.2)}L${x} ${f2(y - 0.5)}`, 'none', { sw: 0.35, op: 0.6 })).join('');
    },
  },
  'pizza-pie': {
    w: 15, h: 3.6, grip: [0, -0.4], label: 'Whole pizza pie on a tray',
    draw: () => {
      const r = rng(3);
      return ellipse(0, -1.2, 7.4, 2.1, P.steel, { sw: 1 }) + ellipse(0, -1.6, 7, 1.9, mix(P.mustard, P.wood, 0.35), { sw: 1 }) + ellipse(0, -1.75, 6.3, 1.55, mix(P.yellow, P.cream, 0.25), { sw: 0.6 })
        + rep(14, () => { const a = r.range(0, Math.PI * 2), k = r.range(0, 0.85); return ellipse(f2(Math.cos(a) * k * 5.8), f2(-1.75 + Math.sin(a) * k * 1.35), 0.7, 0.25, P.red, { sw: 0.5 }); })
        + rep(4, i => { const a = i * Math.PI / 4; return ln(f2(-Math.cos(a) * 6.3), f2(-1.75 - Math.sin(a) * 1.55), f2(Math.cos(a) * 6.3), f2(-1.75 + Math.sin(a) * 1.55), 0.4, undefined, 0.5); })
        + rep(5, i => ellipse(-3 + i * 1.6, -2.4 + (i % 2) * 0.9, 0.5, 0.15, mix(P.yellow, P.white, 0.6), { sw: 0 }));
    },
  },
  'pizza-box': {
    w: 22, h: 6, grip: [0, -1.4], label: 'Pizza box',
    draw: o => {
      const c = o.color || P.white, [x, y, w] = face(18, 2.4, 6);
      return box3(18, 2.4, 6, c, mix(c, P.gray, 0.5), mix(c, P.sand, 0.12))
        + text(x + w / 2, -0.75, 'HOT PIZZA', { size: 1.5, fill: P.red, weight: 'bold' }) + ln(x + 0.6, -1.9, x + 5.4, -1.9, 0.5, P.red) + ln(x + w - 5.4, -1.9, x + w - 0.6, -1.9, 0.5, P.red)
        + ellipse(x + w / 2 + 2.1, -4.05, 5.2, 1.25, 'none', { sw: 0.7, stroke: P.red }) + text(x + w / 2 + 2.1, -3.65, 'FRESH  HOT  TASTY', { size: 1, fill: P.red, weight: 'bold' })
        + rep(3, i => rect(x + w + 0.8 + i * 1.1, -4.5 + i * 0.85, 0.7, 0.4, 'none', { sw: 0.4, tf: `rotate(-38 ${x + w + 1 + i * 1.1} ${-4.3 + i * 0.85})` }));
    },
  },

  roti: {
    w: 6.4, h: 3.4, grip: [0, 0.6], label: 'Roti wrap',
    draw: () => {
      const R = mix(P.sand, P.cream, 0.4), sp = mix(P.wood, P.mustard, 0.4);
      return poly([[-3.2, 0], [3.2, 0], [3.4, -0.7], [-3.4, -0.7]], mix(P.white, P.sand, 0.4), { sw: 0.7 })
        + path('M-2.6 -0.5Q-2.8 -1 -2.6 -1.4L2.6 -1.4Q2.8 -1 2.6 -0.5Z', mix(R, P.wood, 0.15)) + path('M-2.8 -1.4L-2 -3L2 -3L2.8 -1.4Z', R)
        + path('M-2.8 -1.4L0 -2.1L2.8 -1.4M-2 -3L0 -2.1L2 -3', 'none', { sw: 0.6, op: 0.7 })
        + [[-1.6, -1.9], [-0.6, -2.6], [0.9, -2.6], [1.6, -1.9], [-0.2, -1.6], [0.6, -1.7], [-1, -2.2], [1.4, -2.3]].map(([x, y], i) => ellipse(x, y, 0.28 + (i % 3) * 0.06, 0.13, sp, { sw: 0 })).join('')
        + path('M-2 -0.95Q-1 -1.2 0 -1', 'none', { sw: 0.5, stroke: P.white, op: 0.5 });
    },
  },

  'jerk-chicken-box': {
    w: 9, h: 7.4, grip: [0, -0.8], label: 'Jerk chicken with rice and peas',
    draw: () => {
      const r = rng(12);
      return poly([[-4.2, -2.6], [4.2, -2.6], [4.4, -7.2], [-4.4, -7.2]], P.white) + poly([[-3.7, -3], [3.7, -3], [3.9, -6.8], [-3.9, -6.8]], mix(P.white, P.gray, 0.25), { sw: 0.5 })
        + poly([[-4, 0], [4, 0], [4.5, -2.6], [-4.5, -2.6]], P.white) + ln(-4.2, -1.2, 4.2, -1.2, 0.4, undefined, 0.4)
        + path('M-4.2 -2.6Q-4.3 -3.8 -3 -3.9Q-1.6 -4.2 -0.4 -3.6L-0.2 -2.6Z', P.white, { sw: 0.7 }) + rep(10, () => circle(f2(r.range(-3.8, -0.8)), f2(r.range(-3.6, -2.8)), 0.18, mix(P.brick, P.woodDark, 0.4), { sw: 0 }))
        + [[0.8, -3.2], [2.2, -3.5], [1.4, -4.1], [3, -3]].map(([x, y]) => path(`M${x - 0.9} ${y + 0.3}Q${x - 1} ${y - 0.6} ${x} ${y - 0.6}Q${x + 1} ${y - 0.5} ${x + 0.9} ${y + 0.3}Z`, mix(P.brick, P.woodDark, 0.45), { sw: 0.7 })
          + ln(x - 0.4, y - 0.3, x - 0.1, y - 0.1, 0.5, INK, 0.7)).join('')
        + [[-3.4, -2.8], [-2.6, -2.7]].map(([x, y]) => ellipse(x, y, 0.7, 0.35, mix(P.mustard, P.woodDark, 0.3), { sw: 0.5 })).join('');
    },
  },
  'sushi-tray': {
    w: 9.4, h: 3.4, grip: [0, -0.5], label: 'Tray of sushi',
    draw: () => {
      const maki = x => rect(x - 0.75, -2.2, 1.5, 1.6, INK, { sw: 0.6, rx: 0.2 }) + ellipse(x, -2.2, 0.75, 0.38, P.white, { sw: 0.5 }) + ellipse(x, -2.2, 0.3, 0.16, P.orange, { sw: 0 }) + circle(x + 0.1, -2.25, 0.08, P.green, { sw: 0 });
      const nigiri = x => ellipse(x, -1.1, 1.1, 0.55, P.white, { sw: 0.6 }) + path(`M${x - 1.2} -1.3Q${x} -2.3 ${x + 1.2} -1.4Q${x} -1.2 ${x - 1.2} -1.3Z`, mix(P.orange, P.pink, 0.35), { sw: 0.6 })
        + ln(x - 0.6, -1.5, x - 0.3, -1.8, 0.4, P.white) + ln(x + 0.1, -1.5, x + 0.4, -1.8, 0.4, P.white);
      return poly([[-4.4, 0], [4.4, 0], [4.7, -1.2], [-4.7, -1.2]], INK, { sw: 0.8 }) + ln(-4.5, -1.2, 4.5, -1.2, 0.5, P.red)
        + maki(-3.4) + maki(-1.9) + maki(-0.4) + nigiri(1.4) + nigiri(3.3) + path('M0.3 -0.6L0.9 -2.6L1 -0.6Z', P.green, { sw: 0.4 })
        + circle(2.6, -2.4, 0.35, mix(P.green, P.yellow, 0.4), { sw: 0.4 }) + ellipse(3.6, -2.4, 0.6, 0.25, P.pink, { sw: 0.4 });
    },
  },
  'taco-plate': {
    w: 9, h: 3.6, grip: [0, -0.3], label: 'Three tacos on a paper plate',
    draw: () => {
      const taco = x => path(`M${x - 1.3} -0.6Q${x - 1.3} -3.2 ${x} -3.3Q${x + 1.3} -3.2 ${x + 1.3} -0.6Z`, mix(P.cream, P.yellow, 0.35), { sw: 0.8 })
        + path(`M${x - 0.9} -1Q${x - 0.8} -2.6 ${x} -2.7Q${x + 0.8} -2.6 ${x + 0.9} -1Z`, MEAT, { sw: 0.5 })
        + rep(4, i => rect(x - 0.6 + (i % 2) * 0.6, -2.3 + Math.floor(i / 2) * 0.6, 0.3, 0.25, P.white, { sw: 0 })) + scallions(x * 10 + 50, 4, x - 0.6, x + 0.6, -2.5, -1.4);
      return ellipse(0, -0.6, 4.5, 0.9, P.white, { sw: 1 }) + ellipse(0, -0.65, 3.6, 0.6, 'none', { sw: 0.4, op: 0.5 })
        + taco(-2.4) + taco(0) + taco(2.4) + path('M3.2 -0.9L4.4 -1.4L4.1 -0.5Z', mix(P.green, P.yellow, 0.3), { sw: 0.6 });
    },
  },
  'curry-rice': {
    w: 9, h: 3.4, grip: [0, -0.3], label: 'Curry with rice',
    draw: () => ellipse(0, -0.8, 4.5, 1.1, P.white, { sw: 1 }) + ellipse(0, -0.85, 3.6, 0.75, 'none', { sw: 0.4, op: 0.5 })
      + path('M-3.4 -0.8Q-3.6 -2.8 -1.6 -3Q0 -3 0.2 -1.6Q0.2 -0.5 -1.6 -0.4Q-3.2 -0.4 -3.4 -0.8Z', P.white, { sw: 0.8 }) + dots(14, 10, -3, -0.4, -2.6, -0.8, mix(P.white, P.gray, 0.5), 0.1)
      + path('M-0.2 -0.9Q-0.6 -2.2 1 -2.2Q3.4 -2.2 3.6 -1.1Q3.2 -0.4 1.4 -0.4Q0.2 -0.4 -0.2 -0.9Z', mix(P.mustard, P.orange, 0.4), { sw: 0.8 })
      + [[0.8, -1.4], [1.8, -1.7], [2.6, -1.2], [1.4, -0.9]].map(([x, y], i) => rect(x - 0.3, y - 0.25, 0.6, 0.5, i % 2 ? P.orange : mix(P.cream, P.yellow, 0.4), { sw: 0.5, rx: 0.1 })).join('') + scallions(3, 3, 0.5, 3, -1.9, -0.8),
  },
  'chinese-takeout': {
    w: 6.4, h: 9.6, grip: [0, -8.4], label: 'Takeout noodles in a paper pail',
    draw: () => capsule(arc(0, -6.2, 3, 2.6, 190, 350, 10), 0.3, P.steel) + chopsticks(-0.4, -5.6, 1.6, -9.6) + noodles(-1.6, 1.6, -6.4, 2, mix(P.mustard, P.wood, 0.2), 0.2)
      + poly([[-2, 0], [2, 0], [3, -6], [0.8, -6.8], [-0.8, -6.8], [-3, -6]], P.white) + poly([[-3, -6], [-0.8, -6.8], [-1.2, -6]], mix(P.white, P.gray, 0.4), { sw: 0.6 }) + poly([[3, -6], [0.8, -6.8], [1.2, -6]], mix(P.white, P.gray, 0.4), { sw: 0.6 })
      + ln(-2.3, -2.4, 2.3, -2.4, 0.7, P.red) + ln(-2.5, -3.1, 2.5, -3.1, 0.7, P.red) + circle(0, -4.4, 0.75, 'none', { sw: 0.6, stroke: P.red }) + circle(-2.6, -5.6, 0.25, P.steel, { sw: 0.4 }) + circle(2.6, -5.6, 0.25, P.steel, { sw: 0.4 }),
  },
  burger: {
    w: 5.4, h: 4.6, grip: [0, 0.6], label: 'Cheeseburger',
    draw: () => bunBot(2.5, -0.9, 0.9, mix(P.mustard, P.wood, 0.35)) + rect(-2.7, -2, 5.4, 1.1, MEAT, { rx: 0.5, sw: 0.9 })
      + drip(-2.4, 2.4, -2.1, mix(P.yellow, P.orange, 0.3), 4) + ellipse(-1, -2.4, 1.2, 0.25, P.red, { sw: 0.5 }) + ellipse(1.1, -2.4, 1.2, 0.25, P.red, { sw: 0.5 })
      + wavy(-2.8, 2.8, -2.65, 0.45, P.green, 0.3, 6, { sw: 0.6 })
      + bunTop(2.6, -2.8, 1.8, mix(P.mustard, P.wood, 0.35)) + sesame([[-1.2, -3.9], [0, -4.3], [1.2, -3.9], [-0.6, -3.5], [0.7, -3.4]]),
  },
  fries: {
    w: 3.8, h: 5.4, grip: [0, -1.2], label: 'Fries in a paper carton',
    draw: () => rep(9, i => rot(-16 + i * 4, 0, -2, rect(-1.8 + i * 0.42, -5.2 + (i % 3) * 0.5, 0.42, 3.4, P.yellow, { sw: 0.5 })))
      + path('M-1.6 0L1.6 0L2 -3.2Q0 -2.3 -2 -3.2Z', P.red) + path('M-1.2 -1.6Q0 -0.8 1.2 -1.6', 'none', { sw: 0.6, stroke: P.white }) + ln(-1.4, -0.4, 1.4, -0.4, 0.5, P.white, 0.6),
  },
  burrito: {
    w: 3.8, h: 8, grip: [0, -2.6], label: 'Burrito in foil',
    draw: () => path('M-1.8 0L-1.8 -6.2Q-1.6 -7.6 0 -7.7Q1.6 -7.6 1.8 -6.2L1.8 0Z', mix(P.cream, P.sand, 0.35))
      + ellipse(0, -6.5, 1.5, 0.8, mix(P.white, P.cream, 0.5), { sw: 0.6 }) + dots(16, 8, -1.2, 1.2, -7, -6.1, mix(INK, P.plum, 0.3), 0.18) + dots(17, 5, -1.1, 1.1, -7, -6.1, P.red, 0.18) + dots(18, 4, -1, 1, -7, -6.1, P.green, 0.15)
      + path('M-2 0L-2.1 -5.2L-1.2 -5.7L-0.2 -5.1L0.8 -5.7L1.6 -5.2L2.1 -5.5L2 0Z', FOIL) + path('M-1.2 -4.6L-1 -0.6M0.8 -4.8L0.5 -1', 'none', { sw: 0.5, stroke: P.white, op: 0.8 }),
  },
  'soup-quart': {
    w: 5.4, h: 6.6, grip: [0, -2.6], label: 'Quart of soup',
    draw: () => {
      const cl = mix(P.white, P.sky, 0.2);
      return poly([[-2.2, 0], [2.2, 0], [2.6, -5.6], [-2.6, -5.6]], mix(P.mustard, P.cream, 0.4)) + rep(4, i => path(`M${-1.4 + i * 0.9} ${-1.4 - (i % 2) * 1.6}Q${-1 + i * 0.9} ${-2 - (i % 2) * 1.6} ${-0.6 + i * 0.9} ${-1.4 - (i % 2) * 1.6}Q${-1 + i * 0.9} ${-1 - (i % 2) * 1.6} ${-1.4 + i * 0.9} ${-1.4 - (i % 2) * 1.6}Z`, P.white, { sw: 0.5 }))
        + scallions(5, 6, -1.8, 1.8, -4.6, -1) + poly([[-2.2, 0], [2.2, 0], [2.6, -5.6], [-2.6, -5.6]], cl, { op: 0.35 }) + ln(-2, -1.2, -1.75, -4.8, 0.7, P.white, 0.8)
        + rect(-2.8, -6.6, 5.6, 1.1, cl, { rx: 0.3, sw: 1 }) + ln(-2.6, -6, 2.6, -6, 0.4, undefined, 0.5)
        + rect(-1.4, -4, 2.8, 1.2, P.white, { sw: 0.5 }) + text(0, -3.1, 'WONTON', { size: 0.7, weight: 'bold', fill: P.red });
    },
  },
  'fried-chicken-box': {
    w: 6.6, h: 6.4, grip: [0, -2], label: 'Box of fried chicken',
    draw: () => {
      const leg = (x, y, a) => rot(a, x, y, path(`M${x - 1} ${y}Q${x - 1.3} ${y - 2.2} ${x} ${y - 2.4}Q${x + 1.3} ${y - 2.2} ${x + 1} ${y}Q${x + 0.4} ${y + 0.4} ${x + 0.3} ${y + 1}L${x - 0.3} ${y + 1}Q${x - 0.4} ${y + 0.4} ${x - 1} ${y}Z`, mix(P.mustard, P.wood, 0.4), { sw: 0.8 })
        + dots(Math.round(x * 10 + 30), 5, x - 0.8, x + 0.8, y - 2, y - 0.4, mix(P.wood, P.woodDark, 0.4), 0.13));
      return leg(-1.4, -3.6, -15) + leg(1.2, -3.8, 12) + leg(0, -4.2, 0)
        + poly([[-2.6, 0], [2.6, 0], [3.2, -4.2], [-3.2, -4.2]], P.red) + rep(3, i => poly([[-1.6 + i * 1.6 - 0.45, 0], [-1.6 + i * 1.6 + 0.45, 0], [-1.9 + i * 1.9 + 0.5, -4.2], [-1.9 + i * 1.9 - 0.5, -4.2]], P.white, { sw: 0 }))
        + poly([[-2.6, 0], [2.6, 0], [3.2, -4.2], [-3.2, -4.2]], 'none') + rect(-1.6, -2.8, 3.2, 1.3, P.white, { sw: 0.6, rx: 0.3 }) + text(0, -1.85, 'CHICKEN', { size: 0.8, fill: P.red, weight: 'bold' });
    },
  },
  'pasta-plate': {
    w: 9, h: 3.6, grip: [0, -0.3], label: 'Spaghetti and meatballs',
    draw: () => ellipse(0, -0.8, 4.5, 1.1, P.white, { sw: 1 }) + path('M-3.2 -0.9Q-3.2 -2.6 0 -2.8Q3.2 -2.6 3.2 -0.9Q0 -0.3 -3.2 -0.9Z', mix(P.yellow, P.cream, 0.5), { sw: 0.8 })
      + noodles(-2.8, 2.8, -1.9, 3, P.yellow, 0.25) + path('M-1.8 -2.2Q0 -3 1.8 -2.2Q0 -1.6 -1.8 -2.2Z', P.red, { sw: 0.6 })
      + circle(-0.9, -2.6, 0.65, MEAT, { sw: 0.7 }) + circle(0.6, -2.7, 0.65, MEAT, { sw: 0.7 }) + circle(-0.1, -3.1, 0.6, MEAT, { sw: 0.7 })
      + leafAt(1.3, -3, 2, -3.3, 0.25) + dots(4, 5, -1, 1, -3.4, -2.6, P.white, 0.1),
  },
  'fortune-cookie': {
    w: 3.4, h: 2, grip: [0, 0.6], label: 'Fortune cookie',
    draw: () => path('M-1.4 -0.2Q-1.6 -1.8 0 -1.9Q1.6 -1.8 1.4 -0.2Q0.6 -0.6 0 -0.2Q-0.6 -0.6 -1.4 -0.2Z', mix(P.mustard, P.yellow, 0.3))
      + path('M0 -0.2Q-0.3 -1 0 -1.6', 'none', { sw: 0.5 }) + rect(0.2, -0.75, 1.4, 0.3, P.white, { sw: 0.4, tf: 'rotate(-10 0.2 -0.6)' }) + ln(0.45, -0.64, 1.3, -0.78, 0.25, P.red),
  },


  // ===== drinks ===============================================================
  'soda-can': {
    w: 3.8, h: 6.8, grip: [0, -3.2], label: 'Can of soda',
    draw: o => can({ col: o.color || P.red, wave: P.white, lab: 'COLA' }),
  },
  'seltzer-can': {
    w: 3.8, h: 6.8, grip: [0, -3.2], label: 'Can of seltzer',
    draw: o => can({ col: P.white, band: o.color || mix(P.green, P.yellow, 0.4), lab: 'SELTZER', labC: INK }) + circle(-0.9, -5.5, 0.35, P.sky, { sw: 0.4 }) + circle(0.6, -5.7, 0.25, P.sky, { sw: 0.4 }) + circle(1, -1.6, 0.3, P.sky, { sw: 0.4 }),
  },
  'beer-can': {
    w: 3.8, h: 8.6, grip: [0, -4], label: 'Tall can of beer',
    draw: o => can({ h: 8.6, col: o.color || P.mustard, band: P.white, lab: 'LAGER', labC: P.red }) + ln(-1.9, -2.2, 1.9, -2.2, 0.6, P.red) + ln(-1.9, -6.4, 1.9, -6.4, 0.6, P.red),
  },
  'tall-boy-bag': {
    w: 4.6, h: 9.2, grip: [0, -3.4], label: 'Tall can in a brown paper bag',
    draw: () => mv(0, -0.2, can({ h: 8.8, col: P.blue, lab: '' })) + path('M-2.1 0L-2.3 -5.6L-1.6 -6.2L-1 -5.6L-0.2 -6.3L0.6 -5.7L1.4 -6.3L2.3 -5.6L2.1 0Z', KRAFT)
      + path('M-1.4 -5.4Q-1.2 -3 -1.5 -0.8M0.6 -5.2Q0.9 -3.6 0.5 -1.6M1.6 -4Q1.2 -2.6 1.6 -1', 'none', { sw: 0.5, op: 0.4 }),
  },
  'energy-drink': {
    w: 2.8, h: 8.2, grip: [0, -3.8], label: 'Energy drink',
    draw: o => can({ w: 2.8, h: 8.2, col: INK, lab: '', lid: P.steel }) + path('M-0.6 -6.6L0.6 -5L-0.2 -4.8L0.6 -2.4L-0.8 -4.4L0 -4.6Z', o.color || mix(P.green, P.yellow, 0.4), { sw: 0.5 }),
  },
  'juice-bottle': {
    w: 3, h: 6.2, grip: [0, -2.6], label: 'Small bottle of juice',
    draw: o => {
      const c = o.color || P.orange;
      return lathe([[1.25, 0], [1.4, -0.4], [1.4, -4], [1.15, -4.8], [0.8, -5.2]], mix(c, P.white, 0.15)) + rect(-0.95, -6.2, 1.9, 1.1, P.white, { rx: 0.25 }) + rep(4, i => ln(-0.6 + i * 0.4, -6, -0.6 + i * 0.4, -5.3, 0.3))
        + rect(-1.4, -3.6, 2.8, 2.4, P.white, { sw: 0.7 }) + circle(0, -2.4, 0.7, c, { sw: 0.5 }) + leafAt(0.2, -3.1, 0.9, -3.4, 0.2) + hi(-1, -4.2, -1, -1, 0.6, 0.6);
    },
  },
  'orange-juice': {
    w: 5.6, h: 13, grip: [0, -6], label: 'Half-gallon of orange juice',
    draw: o => carton(4.2, 9.6, 2.4, P.white, mix(P.orange, P.white, 0.3), P.orange) + rect(-2.1, -9.6, 4.2, 1.4, o.color || P.orange, { sw: 0.6 })
      + circle(0, -5, 1.4, P.orange) + path('M-1.1 -5.4Q0 -6.2 1.1 -5.4', 'none', { sw: 0.4 }) + leafAt(0.3, -6.3, 1.4, -7, 0.35) + text(0, -2.2, 'ORANGE JUICE', { size: 0.7, weight: 'bold', fill: P.orange })
      + text(0, -1.2, 'NO PULP', { size: 0.6 }),
  },
  'milk-carton': {
    w: 5.6, h: 13, grip: [0, -6], label: 'Half-gallon carton of milk',
    draw: o => carton(4.2, 9.6, 2.4, P.white, mix(P.blue, P.white, 0.6), mix(P.blue, P.white, 0.2)) + rect(-2.1, -3.8, 4.2, 1.9, o.color || P.blue, { sw: 0.6 })
      + text(0, -2.5, 'MILK', { size: 1.4, fill: P.white, weight: 'bold' }) + path('M-1.6 -7.6Q-0.8 -8.6 0 -7.6Q0.8 -6.6 1.6 -7.6', 'none', { sw: 0.6, stroke: P.blue }) + text(0, -5.4, 'WHOLE', { size: 0.8, fill: P.blue }) + text(0, -1, '1/2 GAL', { size: 0.55 }),
  },
  'chocolate-milk': {
    w: 3.6, h: 6, grip: [0, -2.4], label: 'Small carton of chocolate milk',
    draw: () => carton(2.6, 4.2, 1.4, mix(P.woodDark, P.wood, 0.3), mix(P.woodDark, INK, 0.2), P.white) + rect(-1.3, -3.2, 2.6, 1.6, P.white, { sw: 0.5 })
      + text(0, -2.55, 'CHOC', { size: 0.6, fill: P.woodDark, weight: 'bold' }) + text(0, -1.9, 'MILK', { size: 0.6, fill: P.woodDark, weight: 'bold' }),
  },
  'milk-gallon': {
    w: 7, h: 13.4, grip: [2.2, -11.2], label: 'Gallon jug of milk',
    draw: o => {
      const J = mix(P.white, P.sky, 0.12);
      return path('M-3 0L-3 -8.6Q-3 -10 -2 -10.6L-1 -11.2L-1 -12.2L0.4 -12.2L0.4 -11.4L3 -11.4Q3.4 -11.4 3.4 -11L3.4 -0.4Q3.4 0 3 0Z', J)
        + path('M1 -11.2L2.8 -11.2L2.8 -6.6L1.4 -6.6Q0.9 -8.6 1 -11.2Z', mix(J, P.gray, 0.3), { sw: 0.8 }) + rect(-1.2, -13.4, 1.8, 1.3, o.color || P.red, { rx: 0.3 })
        + rect(-2.6, -6, 5, 3.6, P.white, { sw: 0.7 }) + rect(-2.6, -6, 5, 1.1, o.color || P.red, { sw: 0.6 }) + text(-0.1, -3.4, 'MILK', { size: 1.3, weight: 'bold' })
        + ln(-2.6, -1.4, 3, -1.4, 0.4, undefined, 0.4) + ln(-2.4, -9.6, -2.4, -7, 0.7, P.white, 0.8);
    },
  },
  'juice-box': {
    w: 3, h: 6, grip: [0, -2], label: 'Juice box',
    draw: o => box3(2.4, 4, 1, o.color || P.green) + rect(-1.55, -3.2, 2.4, 1.6, P.white, { sw: 0.5 }) + circle(-0.35, -2.4, 0.5, P.red, { sw: 0.4 })
      + rot(12, 0.5, -4.5, rect(0.4, -6, 0.3, 2, P.white, { sw: 0.4 }) + ln(0.55, -5.4, 0.8, -5.9, 0.4)) ,
  },
  'bubble-tea': {
    w: 4.6, h: 11, grip: [0, -3.4], label: 'Bubble tea',
    draw: o => {
      const pts = [[1.6, 0], [2.2, -7.4]], c = o.color || mix(P.sand, P.wood, 0.25);
      return rot(8, 0, -8, capsule([[0.4, -3], [0.4, -10.8]], 0.9, P.green))
        + poly([[-1.6, 0], [1.6, 0], [2.2, -7.4], [-2.2, -7.4]], GLASS, { sw: 0, op: 0.5 }) + poly([[-1.5, -0.1], [1.5, -0.1], [1.95, -6.4], [-1.95, -6.4]], c, { sw: 0.5 })
        + rep(12, i => circle(-1.1 + (i % 5) * 0.55, -0.7 - Math.floor(i / 5) * 0.55, 0.3, mix(INK, P.woodDark, 0.3), { sw: 0 }))
        + poly([[-1.6, 0], [1.6, 0], [2.2, -7.4], [-2.2, -7.4]], 'none') + hi(-1.5, -6, -1.1, -1, 0.7, 0.6)
        + path('M-2.3 -7.4Q-2.4 -9.4 0 -9.6Q2.4 -9.4 2.3 -7.4Z', GLASS, { op: 0.8 }) + rect(-2.4, -7.7, 4.8, 0.5, GLASS, { sw: 0.7, rx: 0.2 });
    },
  },
  'iced-coffee': {
    w: 4.6, h: 10.6, grip: [0, -3.4], label: 'Iced coffee',
    draw: () => rot(6, 0, -8, capsule([[0.5, -3], [0.5, -10.6]], 0.45, P.green))
      + poly([[-1.6, 0], [1.6, 0], [2.2, -7.6], [-2.2, -7.6]], GLASS, { sw: 0, op: 0.5 }) + poly([[-1.5, -0.1], [1.5, -0.1], [1.95, -6.2], [-1.95, -6.2]], mix(P.woodDark, P.wood, 0.25), { sw: 0.5 })
      + path('M-1.8 -5Q-0.6 -5.8 0.4 -4.8Q1.2 -4 1.8 -4.8L1.9 -6.2L-1.9 -6.2Z', mix(P.sand, P.white, 0.3), { sw: 0 })
      + [[-1, -5.4], [0.6, -5.8], [-0.2, -4.4], [0.9, -3.4]].map(([x, y]) => rect(x - 0.55, y - 0.5, 1.1, 1, P.white, { sw: 0.5, op: 0.6, rx: 0.2 })).join('')
      + poly([[-1.6, 0], [1.6, 0], [2.2, -7.6], [-2.2, -7.6]], 'none') + hi(-1.5, -6.6, -1.1, -1, 0.7, 0.6) + rect(-2.4, -8, 4.8, 0.6, GLASS, { sw: 0.8, rx: 0.25 }),
  },
  'tea-glass': {
    w: 5, h: 4.4, grip: [0, -1.6], label: 'Glass of tea on a saucer',
    draw: () => ellipse(0, -0.5, 2.5, 0.5, P.white, { sw: 0.9 }) + glassy([[0.8, -0.7], [1.1, -1.4], [0.9, -2.4], [1.3, -3.6], [1.5, -4.2]], mix(P.brick, P.rust, 0.3), -3.4)
      + ellipse(0, -4.2, 1.5, 0.25, GLASS, { sw: 0.7 }) + hi(-0.7, -3.6, -0.6, -1.4, 0.5, 0.6) + capsule([[1.4, -1.6], [2.4, -4.4]], 0.2, P.steel),
  },
  latte: {
    w: 6, h: 3.6, grip: [0, -0.4], label: 'Latte in a cup and saucer',
    draw: () => ellipse(0, -0.5, 3, 0.55, P.white, { sw: 0.9 }) + capsule([[1.9, -2.8], [2.8, -2.6], [2.6, -1.6], [1.8, -1.4]], 0.5, P.white)
      + path('M-2.2 -3Q-2.1 -0.7 0 -0.7Q2.1 -0.7 2.2 -3Z', P.white) + ellipse(0, -3, 2.2, 0.55, mix(P.wood, P.sand, 0.3), { sw: 0.9 })
      + path('M0 -2.6Q-0.9 -3 -0.5 -3.3Q-0.2 -3.4 0 -3.15Q0.2 -3.4 0.5 -3.3Q0.9 -3 0 -2.6Z', P.white, { sw: 0 }),
  },
  'coconut-water': {
    w: 4.6, h: 8.6, grip: [0, -2], label: 'Green coconut with a straw',
    draw: () => rot(-10, 0, -6, capsule([[0.2, -4.6], [0.2, -8.6]], 0.5, P.pink))
      + path('M-2 -1Q-2.3 -3.4 -1.2 -4.8L1.2 -4.8Q2.3 -3.4 2 -1Q1.6 0 0 0Q-1.6 0 -2 -1Z', mix(P.green, P.yellow, 0.2))
      + path('M-1.2 -4.8L-0.6 -5.6L0.6 -5.6L1.2 -4.8Z', mix(P.cream, P.yellow, 0.3), { sw: 0.8 }) + ellipse(0, -5.6, 0.6, 0.2, P.white, { sw: 0.5 })
      + path('M-1.3 -3.8Q-1.7 -2.4 -1.3 -1.2', 'none', { sw: 0.6, stroke: P.white, op: 0.5 }) + path('M0 -4.8L0 -0.2M-0.8 -4.6Q-1.2 -2.4 -0.8 -0.3M0.8 -4.6Q1.2 -2.4 0.8 -0.3', 'none', { sw: 0.35, op: 0.4 }),
  },
  malta: {
    w: 2.8, h: 7, grip: [0, -2.4], label: 'Bottle of malta',
    draw: () => lathe([[1.3, 0], [1.3, -3.8], [1.1, -4.6], [0.55, -5.6], [0.5, -6.6]], mix(INK, P.woodDark, 0.25)) + rect(-0.6, -7, 1.2, 0.5, P.mustard, { sw: 0.7, rx: 0.1 })
      + rect(-1.3, -3.4, 2.6, 2, P.mustard, { sw: 0.6 }) + rect(-1.3, -2.8, 2.6, 0.8, P.red, { sw: 0.4 }) + text(0, -2.15, 'MALTA', { size: 0.62, fill: P.white, weight: 'bold' })
      + rect(-0.55, -5.6, 1.1, 0.5, P.red, { sw: 0.4 }) + hi(-0.9, -4.2, -0.9, -3.6, 0.5, 0.5),
  },
  'soda-bottle': {
    w: 4.8, h: 14, grip: [0, -9.6], label: 'Two-litre bottle of soda',
    draw: o => {
      const pts = [[1.8, 0], [2.3, -0.4], [2.3, -0.9], [2.15, -1.2], [2.3, -1.6], [2.3, -8.5], [2.1, -9.8], [1.4, -11.4], [0.8, -12.4], [0.8, -12.9]];
      return lathe(pts, mix(INK, P.woodDark, 0.4)) + lathe(pts.filter(([, y]) => y >= -11.2).map(([r, y]) => [r, y]), mix(INK, P.woodDark, 0.4), { sw: 0 })
        + lathe([[1.4, -11.4], [0.8, -12.4], [0.8, -12.9]], GLASS, { sw: 0.6 }) + rect(-2.3, -7.4, 4.6, 3.6, o.color || P.red, { sw: 0.7 }) + path('M-2.3 -5Q0 -6.6 2.3 -5', 'none', { sw: 0.8, stroke: P.white })
        + text(0, -5.4, 'COLA', { size: 1, fill: P.white, weight: 'bold' }) + ln(-2.2, -12.85, 2.2, -12.85, 0.01) + rect(-0.95, -14, 1.9, 1.2, o.color || P.red, { rx: 0.3 }) + rep(4, i => ln(-0.6 + i * 0.4, -13.8, -0.6 + i * 0.4, -13, 0.3))
        + rect(-1, -12.9, 2, 0.3, o.color || P.red, { sw: 0.5 }) + hi(-1.6, -8.6, -1.6, -2, 0.8, 0.45);
    },
  },
  'beer-bottle': {
    w: 2.8, h: 9.6, grip: [0, -6.8], label: 'Bottle of beer',
    draw: () => lathe([[1.35, 0], [1.4, -0.3], [1.4, -5.4], [1.2, -6.2], [0.6, -7.4], [0.5, -8.9], [0.58, -9.2]], mix(P.woodDark, P.rust, 0.25)) + rect(-0.65, -9.6, 1.3, 0.5, P.mustard, { sw: 0.7, rx: 0.1 })
      + rect(-1.4, -4, 2.8, 2.6, P.cream, { sw: 0.6 }) + ellipse(0, -2.7, 0.9, 0.7, 'none', { sw: 0.5, stroke: P.red }) + text(0, -2.5, 'ALE', { size: 0.6, fill: P.red, weight: 'bold' })
      + rect(-0.5, -7.4, 1, 0.6, P.cream, { sw: 0.4 }) + hi(-0.9, -5.2, -0.9, -4.3, 0.6, 0.5) + hi(-0.9, -1.1, -0.9, -0.5, 0.6, 0.5),
  },
  'wine-bottle': {
    w: 3.4, h: 13.4, grip: [0, -6], label: 'Bottle of wine',
    draw: o => lathe([[1.6, 0], [1.7, -0.3], [1.7, -7.6], [1.5, -8.6], [0.85, -9.6], [0.6, -10.4], [0.62, -13.2]], o.color || mix(P.green, INK, 0.45))
      + rect(-0.66, -13.4, 1.32, 2.6, ROSE, { sw: 0.8, rx: 0.15 }) + ln(-0.66, -11.4, 0.66, -11.4, 0.4)
      + rect(-1.7, -5.6, 3.4, 3.6, P.cream, { sw: 0.6 }) + text(0, -4.2, 'VINO', { size: 0.85, weight: 'bold' }) + ln(-1, -3.6, 1, -3.6, 0.3) + text(0, -2.7, 'TINTO', { size: 0.55 })
      + hi(-1.1, -7.4, -1.1, -6, 0.7, 0.45),
  },
  'wine-glass': {
    w: 3.4, h: 7.6, grip: [0, -2.4], label: 'Glass of red wine',
    draw: o => ellipse(0, -0.3, 1.6, 0.35, GLASS, { sw: 0.8 }) + ln(0, -0.4, 0, -3.8, 0.9) + ln(0, -0.4, 0, -3.8, 0.4, GLASS)
      + path('M-1.6 -7.4Q-1.9 -4.4 0 -3.8Q1.9 -4.4 1.6 -7.4Z', GLASS, { op: 0.6 }) + path('M-1.65 -5.8Q-1.6 -4.2 0 -4Q1.6 -4.2 1.65 -5.8Z', o.color || ROSE, { sw: 0.6 })
      + ellipse(0, -5.8, 1.65, 0.28, mix(o.color || ROSE, P.white, 0.2), { sw: 0.5 }) + path('M-1.6 -7.4Q-1.9 -4.4 0 -3.8Q1.9 -4.4 1.6 -7.4', 'none') + ellipse(0, -7.4, 1.6, 0.25, 'none', { sw: 0.7 })
      + hi(-1.1, -7, -1.2, -5.4, 0.5, 0.7),
  },
  'beer-glass': {
    w: 3.6, h: 6.8, grip: [0, -2.6], label: 'Pint of beer',
    draw: () => poly([[-1.4, 0], [1.4, 0], [1.8, -6.2], [-1.8, -6.2]], mix(P.mustard, P.orange, 0.2)) + path('M-1.85 -6Q-2.1 -6.9 -1 -6.8Q0 -7.2 1 -6.8Q2.1 -6.9 1.85 -6L1.75 -5.4L-1.75 -5.4Z', P.white, { sw: 0.8 })
      + seeds([[-0.6, -3], [0.5, -2], [0.2, -4.2], [-0.3, -1.4], [0.8, -3.6]], P.white, 0.12) + hi(-1.2, -5, -0.95, -0.8, 0.8, 0.5) + ln(-1.45, -0.6, 1.45, -0.6, 0.5, undefined, 0.4),
  },

  // ===== groceries ============================================================
  'egg-carton': {
    w: 9, h: 3.8, grip: [0, -1.2], label: 'Carton of eggs, lid open',
    draw: () => {
      const G = mix(P.gray, P.sand, 0.4);
      return poly([[-4, -2], [-3.4, -3.8], [3.8, -3.8], [4.4, -2]], mix(G, P.white, 0.3)) + rect(-4.2, -2, 8.4, 2, G, { rx: 0.4 })
        + rep(6, i => ln(-3.6 + i * 1.44, -2, -3.6 + i * 1.44, -0.2, 0.4, undefined, 0.4))
        + rep(6, i => ellipse(-3.3 + i * 1.32, -2.4, 0.62, 0.55, i === 4 ? P.white : mix(P.sand, P.white, 0.45), { sw: 0.7 }) + ellipse(-3.3 + i * 1.32, -2.1, 0.7, 0.18, G, { sw: 0 }))
        + rep(6, i => ellipse(-2.95 + i * 1.32, -3.1, 0.55, 0.45, mix(P.sand, P.white, 0.45), { sw: 0.6 }));
    },
  },
  'rice-sack': {
    w: 11, h: 20, grip: [0, -18.6], label: 'Twenty-pound sack of rice',
    draw: o => {
      const c = o.color || P.white;
      return path('M-5 -0.4Q-5.6 -9 -4.8 -18.4L-3.4 -19.6L3.4 -19.6L4.8 -18.4Q5.6 -9 5 -0.4Q0 0.4 -5 -0.4Z', c)
        + capsule([[-1.6, -18.8], [-1.2, -20], [1.2, -20], [1.6, -18.8]], 0.7, P.red) + ln(-4.8, -17.8, 4.8, -17.8, 0.5, undefined, 0.5, '0.5 0.4')
        + rect(-4.4, -15.6, 8.8, 1.2, P.red, { sw: 0.6 }) + rect(-4.4, -3.4, 8.8, 1.2, P.green, { sw: 0.6 })
        + text(0, -10.6, 'RICE', { size: 3, fill: P.red, weight: 'bold' }) + text(0, -8.4, 'EXTRA LONG GRAIN', { size: 0.85, fill: P.green, weight: 'bold' })
        + text(0, -6.2, '20 LB', { size: 1.6, weight: 'bold' }) + path('M-2.4 -12.6Q0 -14.2 2.4 -12.6', 'none', { sw: 0.6, stroke: P.green }) + path('M-4.2 -16.6Q-4.6 -10 -4 -2', 'none', { sw: 0.5, op: 0.35 });
    },
  },
  'bread-bag': {
    w: 12, h: 5, grip: [0, -2.6], label: 'Bag of sliced bread',
    draw: o => {
      const B = mix(P.white, P.sky, 0.15);
      return path('M-5 -0.2L-5 -3.4Q-5 -4.8 -3.6 -4.8L3.4 -4.8Q4.8 -4.8 4.8 -3.4L4.8 -0.2Z', mix(P.wood, P.mustard, 0.3)) + path('M-5 -0.2L-5 -3.4Q-5 -4.8 -3.6 -4.8L3.4 -4.8Q4.8 -4.8 4.8 -3.4L4.8 -0.2Z', B, { op: 0.55, sw: 0 })
        + rep(7, i => ln(-3.6 + i * 1.2, -4.6, -3.6 + i * 1.2, -0.4, 0.4, mix(P.wood, INK, 0.2), 0.5)) + path('M-5 -0.2L-5 -3.4Q-5 -4.8 -3.6 -4.8L3.4 -4.8Q4.8 -4.8 4.8 -3.4L4.8 -0.2Z', 'none')
        + rect(-2.6, -4, 5, 2.6, o.color || P.blue, { sw: 0.6, rx: 0.4 }) + text(-0.1, -2.4, 'WHITE BREAD', { size: 0.75, fill: P.white, weight: 'bold' }) + rect(-3, -1.1, 6, 0.4, P.red, { sw: 0 })
        + path('M4.8 -3.8L5.6 -3.2L5.4 -2.6L6 -2.2L5.5 -1.6L4.8 -1.4', P.white, { sw: 0.7 }) + rect(5.2, -3, 0.6, 1, P.yellow, { sw: 0.5 }) + rect(-5.1, -0.4, 10, 0.4, B, { sw: 0.5 });
    },
  },
  'cereal-box': {
    w: 7.4, h: 11.6, grip: [0, -5], label: 'Box of cereal',
    draw: o => {
      const c = o.color || P.yellow, [x, y, w] = face(6, 10.4, 2);
      return box3(6, 10.4, 2, c) + rect(x + 0.4, -10, w - 0.8, 2.2, P.red, { sw: 0.6, rx: 0.3 }) + text(x + w / 2, -8.5, 'OAT RINGS', { size: 1.1, fill: P.white, weight: 'bold' })
        + ellipse(x + w / 2, -4, 2.2, 1.2, P.white, { sw: 0.7 }) + ellipse(x + w / 2, -4.3, 1.9, 0.6, P.blue, { sw: 0.5 })
        + [[-0.9, -4.6], [0, -4.8], [0.8, -4.5], [-0.3, -4.2], [0.6, -4.1]].map(([a, b]) => circle(f2(x + w / 2 + a), b, 0.35, P.mustard, { sw: 0.4 }) + circle(f2(x + w / 2 + a), b, 0.12, P.white, { sw: 0 })).join('')
        + rect(x + 0.5, -1.6, 1.8, 1, P.white, { sw: 0.5 }) + text(x + 1.4, -0.9, 'NEW!', { size: 0.6, fill: P.red, weight: 'bold' });
    },
  },
  'can-of-beans': {
    w: 3.6, h: 4.6, grip: [0, -2], label: 'Can of beans',
    draw: o => tin(3.4, 4.4, o.color || P.red, ellipse(0, -2.2, 1.2, 0.8, P.white, { sw: 0.5 }) + seeds([[-0.4, -2.4], [0.3, -2.3], [-0.1, -1.9], [0.5, -1.9], [-0.6, -2]], mix(P.brick, P.woodDark, 0.4), 0.22)
      + text(0, -3.3, 'BEANS', { size: 0.65, fill: P.white, weight: 'bold' })),
  },
  'canned-tomatoes': {
    w: 4.8, h: 6, grip: [0, -2.6], label: 'Big can of tomatoes',
    draw: () => tin(4.6, 5.8, P.white, rect(-2.3, -5, 4.6, 1.2, P.green, { sw: 0.5 }) + circle(-0.7, -2.6, 1, P.red, { sw: 0.7 }) + circle(0.8, -2.3, 0.9, P.red, { sw: 0.7 })
      + path('M-0.9 -3.6L-0.7 -3.3L-0.4 -3.6', 'none', { sw: 0.5, stroke: P.green }) + text(0, -4.15, 'TOMATOES', { size: 0.75, fill: P.white, weight: 'bold' }) + text(0, -0.9, 'PEELED', { size: 0.6, fill: P.red })),
  },
  'soup-can': {
    w: 3.6, h: 4.6, grip: [0, -2], label: 'Can of soup',
    draw: () => tin(3.4, 4.4, P.white, rect(-1.7, -3.8, 3.4, 1.9, P.red, { sw: 0.5 }) + text(0, -2.6, 'SOUP', { size: 0.9, fill: P.white, weight: 'bold' })
      + ellipse(0, -1.2, 0.5, 0.3, P.mustard, { sw: 0.4 }) + text(0, -0.75, 'CHICKEN NOODLE', { size: 0.35, fill: P.red })),
  },
  'canned-fish': {
    w: 5, h: 2.6, grip: [0, 0.6], label: 'Tin of sardines, lid peeled back',
    draw: () => rect(-2.3, -1.1, 4.6, 1.1, P.steel, { rx: 0.5 }) + rect(-2.4, -1.8, 4.8, 0.9, mix(P.steel, P.white, 0.3), { rx: 0.45, sw: 0.9 })
      + rect(-2, -1.65, 3, 0.6, mix(P.sand, P.steel, 0.3), { rx: 0.3, sw: 0.5 })
      + rep(3, i => path(`M${-1.8 + i * 0.95} -1.35Q${-1.4 + i * 0.95} -1.6 ${-1 + i * 0.95} -1.35L${-0.85 + i * 0.95} -1.5L${-0.85 + i * 0.95} -1.2L${-1 + i * 0.95} -1.35Q${-1.4 + i * 0.95} -1.1 ${-1.8 + i * 0.95} -1.35Z`, P.steel, { sw: 0.35 }))
      + path('M1 -1.7Q1.6 -2.6 2.3 -2.2Q2.6 -1.6 2.2 -1.1', P.blue, { sw: 0.8 }) + capsule([[2.3, -1.6], [2.6, -1.7]], 0.4, P.steel)
      + rect(-2.3, -0.9, 2.4, 0.7, P.yellow, { sw: 0.4 }) + text(-1.1, -0.38, 'SARDINES', { size: 0.42, fill: P.blue, weight: 'bold' }),
  },

  'pasta-sauce': {
    w: 3.8, h: 6.2, grip: [0, -2.6], label: 'Jar of tomato sauce',
    draw: () => jar(1.8, 6, mix(P.red, P.brick, 0.3), P.yellow, rect(-1.8, -3.8, 3.6, 2.4, P.cream, { sw: 0.6 }) + text(0, -2.8, 'SAUCE', { size: 0.75, fill: P.red, weight: 'bold' }) + leafAt(-0.4, -2.2, 0.6, -2.1, 0.25)),
  },
  'peanut-butter': {
    w: 3.8, h: 4.8, grip: [0, -2], label: 'Jar of peanut butter',
    draw: () => jar(1.8, 4.6, mix(P.wood, P.mustard, 0.4), P.red, rect(-1.8, -3.2, 3.6, 2.2, P.white, { sw: 0.6 }) + ellipse(-0.3, -2.1, 0.55, 0.4, mix(P.wood, P.sand, 0.3), { sw: 0.4 }) + ellipse(0.4, -2.2, 0.45, 0.35, mix(P.wood, P.sand, 0.3), { sw: 0.4 })
      + text(0, -2.75, 'CREAMY', { size: 0.5, fill: P.red, weight: 'bold' })),
  },
  'spice-jars': {
    w: 6.4, h: 4.6, grip: [0, -1.6], label: 'Three spice jars',
    draw: () => [[-2.1, P.red, mix(P.rust, P.red, 0.3)], [0, P.dark, P.olive], [2.1, P.green, P.mustard]].map(([x, l, c]) => mv(x, 0, jar(0.95, 4.2, c, l, rect(-0.95, -2.4, 1.9, 1.2, P.white, { sw: 0.5 })))).join(''),
  },
  seasoning: {
    w: 3, h: 6, grip: [0, -2.4], label: 'Shaker of all-purpose seasoning',
    draw: o => lathe([[1.3, 0], [1.4, -0.3], [1.4, -4.4], [1.2, -4.8]], P.white) + rect(-1.45, -6, 2.9, 1.3, o.color || P.yellow, { rx: 0.3 }) + rep(3, i => circle(-0.6 + i * 0.6, -5.75, 0.12, INK, { sw: 0 }))
      + rect(-1.4, -4, 2.8, 2.6, o.color || P.yellow, { sw: 0.6 }) + text(0, -2.5, 'SAZÓN', { size: 0.7, fill: P.red, weight: 'bold' }) + ln(-1, -1.9, 1, -1.9, 0.4, P.red),
  },
  'cooking-oil': {
    w: 4.4, h: 11, grip: [1.2, -8.6], label: 'Bottle of vegetable oil',
    draw: () => {
      const O = mix(P.yellow, P.white, 0.25);
      return lathe([[1.8, 0], [2, -0.4], [2, -7.4], [1.6, -8.6], [0.7, -9.6], [0.7, -10]], O) + path('M0.5 -9.2Q1.8 -8.8 1.8 -7.6', 'none', { sw: 0.6 })
        + rect(-0.85, -11, 1.7, 1.1, P.red, { rx: 0.3 }) + rect(-2, -6, 4, 3.6, P.white, { sw: 0.6 }) + text(0, -4.6, 'VEGETABLE', { size: 0.6, fill: P.green, weight: 'bold' }) + text(0, -3.6, 'OIL', { size: 1, fill: P.green, weight: 'bold' })
        + hi(-1.4, -7, -1.4, -6.4, 0.8, 0.6) + hi(-1.4, -2, -1.4, -0.8, 0.8, 0.6);
    },
  },
  'olive-oil-tin': {
    w: 5, h: 8.4, grip: [0, -4], label: 'Tin of olive oil',
    draw: () => box3(4, 7.6, 1.6, P.green, mix(P.green, INK, 0.25), P.steel) + rect(0.3, -9.1, 0.8, 0.6, P.red, { sw: 0.6 })
      + rect(-2.2, -6.6, 3.2, 3.8, P.yellow, { sw: 0.6 }) + circle(-0.6, -5.2, 0.6, P.olive, { sw: 0.5 }) + leafAt(-0.4, -5.7, 0.4, -6.3, 0.2) + text(-0.6, -3.4, 'OLIVE OIL', { size: 0.55, fill: P.green, weight: 'bold' }),
  },
  'sugar-bag': {
    w: 4.8, h: 6.6, grip: [0, -3], label: 'Bag of sugar',
    draw: () => sack(4.6, 6.6, P.white, P.white) + rect(-2.3, -5, 4.6, 2.6, P.blue, { sw: 0.6 }) + text(0, -3.3, 'SUGAR', { size: 1.1, fill: P.white, weight: 'bold' })
      + text(0, -1.4, 'GRANULATED', { size: 0.55, fill: P.blue }) + text(0, -0.5, '4 LB', { size: 0.6, weight: 'bold' }),
  },
  'flour-bag': {
    w: 4.8, h: 7.4, grip: [0, -3.4], label: 'Bag of flour',
    draw: () => sack(4.6, 7.4, mix(P.sand, P.white, 0.6), mix(P.sand, P.white, 0.6)) + ellipse(0, -4.4, 1.6, 1.4, P.white, { sw: 0.6 })
      + path('M0 -5.4L0 -3.4M-0.5 -5L0 -4.6L0.5 -5M-0.5 -4.3L0 -3.9L0.5 -4.3', 'none', { sw: 0.5, stroke: P.mustard }) + text(0, -1.9, 'FLOUR', { size: 1.1, fill: P.red, weight: 'bold' })
      + text(0, -0.8, 'ALL PURPOSE', { size: 0.5 }) + dots(2, 5, -2, 2, -6.8, -6.3, P.white, 0.15),
  },
  tortillas: {
    w: 6.4, h: 1.8, grip: [0, 0.6], label: 'Pack of tortillas',
    draw: () => ellipse(0, -0.8, 3.2, 0.85, mix(P.cream, P.yellow, 0.35)) + rep(4, i => ln(-3, -0.5 - i * 0.12, 3, -0.5 - i * 0.12, 0.3, undefined, 0.4))
      + ellipse(0, -1.2, 3, 0.6, mix(P.cream, P.yellow, 0.35), { sw: 0.7 }) + dots(9, 6, -2, 2, -1.5, -0.9, mix(P.wood, P.mustard, 0.3), 0.12)
      + ellipse(0, -1, 3.3, 0.95, mix(P.white, P.sky, 0.2), { op: 0.35, sw: 0.8 }) + rect(-1.2, -1.7, 2.4, 0.9, P.green, { sw: 0.5, rx: 0.3 }) + text(0, -1.05, 'TORTILLAS', { size: 0.45, fill: P.white, weight: 'bold' }),
  },
  'instant-noodles': {
    w: 4.4, h: 5, grip: [0, -2], label: 'Cup of instant noodles',
    draw: o => poly([[-1.6, 0], [1.6, 0], [2.1, -4.6], [-2.1, -4.6]], o.color || P.white) + rect(-2.25, -5, 4.5, 0.6, mix(P.white, P.gray, 0.3), { sw: 0.7 })
      + rect(-1.9, -3.8, 3.8, 1.6, P.red, { sw: 0.5 }) + text(0, -2.7, 'NOODLES', { size: 0.7, fill: P.white, weight: 'bold' }) + path('M-1.2 -1.4Q-0.8 -1.8 -0.4 -1.4T0.4 -1.4T1.2 -1.4', 'none', { sw: 0.5, stroke: P.mustard })
      + rect(-2.25, -5, 1.6, 0.6, P.red, { sw: 0 }),
  },
  'ramen-pack': {
    w: 5.4, h: 3.8, grip: [0, -1.6], label: 'Pack of ramen noodles',
    draw: o => crinkle(5.2, 3.8, o.color || P.orange) + ellipse(0.6, -1.9, 1.5, 0.8, P.white, { sw: 0.5 }) + noodles(-0.6, 1.8, -2.1, 2, P.yellow, 0.15)
      + text(-1.4, -2.6, 'RAMEN', { size: 0.8, fill: P.white, weight: 'bold' }) + rect(-2.3, -1.4, 1.4, 0.6, P.red, { sw: 0.4 }),
  },
  'pasta-box': {
    w: 7.4, h: 3.6, grip: [0, -1.4], label: 'Box of spaghetti',
    draw: () => {
      const [x, y, w] = face(6.4, 2.4, 1.6);
      return box3(6.4, 2.4, 1.6, P.blue) + rect(x + 1.4, -2, 2.6, 1.6, P.white, { sw: 0.5, rx: 0.2 }) + rep(9, i => ln(x + 1.6 + i * 0.25, -1.7, x + 1.6 + i * 0.25, -0.7, 0.3, P.mustard))
        + text(x + 5, -1, 'PASTA', { size: 0.6, fill: P.white, weight: 'bold' });
    },
  },
  butter: {
    w: 5, h: 2.4, grip: [0, 0.6], label: 'Box of butter',
    draw: () => {
      const [x, y, w] = face(4.2, 1.4, 1.6);
      return box3(4.2, 1.4, 1.6, P.white, mix(P.yellow, P.white, 0.4), mix(P.white, P.sand, 0.2)) + rect(x + 0.3, -1.1, w - 0.6, 0.8, P.yellow, { sw: 0.4 }) + text(x + w / 2, -0.48, 'BUTTER', { size: 0.6, fill: P.blue, weight: 'bold' });
    },
  },
  'cheese-block': {
    w: 4.8, h: 2.8, grip: [0, 0.6], label: 'Wedge of cheese',
    draw: o => {
      const c = o.color || mix(P.yellow, P.white, 0.25);
      return poly([[-2.4, 0], [1.8, 0], [1.8, -1.6], [-2.4, -1.6]], c) + poly([[-2.4, -1.6], [1.8, -1.6], [2.4, -2.6], [0, -2.6]], mix(c, P.white, 0.3)) + poly([[1.8, 0], [2.4, -1], [2.4, -2.6], [1.8, -1.6]], mix(c, INK, 0.1))
        + circle(-1.2, -0.9, 0.35, mix(c, P.mustard, 0.5), { sw: 0.4 }) + circle(0.6, -0.6, 0.25, mix(c, P.mustard, 0.5), { sw: 0.4 }) + circle(0.2, -1.2, 0.2, mix(c, P.mustard, 0.5), { sw: 0.4 }) + ellipse(1, -2.1, 0.3, 0.12, mix(c, P.mustard, 0.5), { sw: 0.3 });
    },
  },
  yogurt: {
    w: 3.4, h: 3.4, grip: [0, -1.2], label: 'Cup of yogurt',
    draw: o => poly([[-1.2, 0], [1.2, 0], [1.6, -3], [-1.6, -3]], P.white) + ellipse(0, -3, 1.6, 0.35, P.steel, { sw: 0.8 }) + rect(-1.4, -2.4, 2.8, 1.5, o.color || P.rose, { sw: 0.5 })
      + circle(-0.3, -1.6, 0.4, P.red, { sw: 0.4 }) + leafAt(-0.2, -2, 0.3, -2.2, 0.15) + text(0.6, -1.4, 'YO', { size: 0.5, fill: P.white, weight: 'bold' }),
  },
  'coffee-can': {
    w: 4.4, h: 5.4, grip: [0, -2.4], label: 'Can of ground coffee',
    draw: o => tin(4.2, 5.2, o.color || P.yellow, rect(-2.1, -4.2, 4.2, 1.2, P.red, { sw: 0.5 }) + text(0, -3.35, 'CAFÉ', { size: 0.9, fill: P.white, weight: 'bold' })
      + ellipse(0, -1.8, 0.8, 0.5, P.woodDark, { sw: 0.5 }) + ln(-0.5, -1.8, 0.5, -1.8, 0.3, P.wood) + text(0, -0.85, 'ESPRESSO', { size: 0.45, weight: 'bold' })),
  },
  'tea-box': {
    w: 4.8, h: 3.4, grip: [0, -1.2], label: 'Box of tea bags',
    draw: () => {
      const [x, y, w] = face(3.8, 2.6, 1.4);
      return box3(3.8, 2.6, 1.4, P.green) + rect(x + 0.3, -2.2, w - 0.6, 1, P.white, { sw: 0.4 }) + text(x + w / 2, -1.45, 'TEA', { size: 0.7, fill: P.green, weight: 'bold' })
        + rect(x + w - 0.5, -3.2, 0.7, 0.8, P.white, { sw: 0.4, tf: `rotate(-10 ${x + w} -2.8)` }) + ln(x + w - 0.1, -3.2, x + w - 0.6, -2.6, 0.3);
    },
  },
  honey: {
    w: 3, h: 4.2, grip: [0, -1.6], label: 'Jar of honey',
    draw: () => jar(1.4, 4, mix(P.mustard, P.orange, 0.3), P.yellow, path('M-0.6 -2.6L0 -2.9L0.6 -2.6L0.6 -2L0 -1.7L-0.6 -2Z', P.white, { sw: 0.4 }) + text(0, -1, 'HONEY', { size: 0.5, weight: 'bold' })),
  },
  'dried-beans': {
    w: 3.8, h: 5.4, grip: [0, -4.8], label: 'Bag of dried beans',
    draw: () => path('M-1.6 0Q-1.9 -2.6 -1.6 -4.4L-0.6 -4.8L0.6 -4.8L1.6 -4.4Q1.9 -2.6 1.6 0Z', mix(P.white, P.sky, 0.15), { op: 0.5 })
      + dots(33, 40, -1.6, 1.6, -4.4, -0.2, mix(INK, P.plum, 0.25), 0.22) + path('M-1.6 0Q-1.9 -2.6 -1.6 -4.4L-0.6 -4.8L0.6 -4.8L1.6 -4.4Q1.9 -2.6 1.6 0Z', 'none')
      + path('M-0.6 -4.8L-1 -5.4L1 -5.4L0.6 -4.8', 'none', { sw: 0.7 }) + rect(-1.3, -2.6, 2.6, 1, P.yellow, { sw: 0.5 }) + text(0, -1.85, 'BEANS', { size: 0.55, fill: P.red, weight: 'bold' }),
  },

  // ===== condiments ===========================================================
  ketchup: {
    w: 3, h: 8, grip: [0, -3.2], label: 'Squeeze bottle of ketchup',
    draw: () => path('M-1.3 0L-1.4 -5.4Q-1.4 -6.3 -0.6 -6.5L0.6 -6.5Q1.4 -6.3 1.4 -5.4L1.3 0Z', P.red) + poly([[-0.7, -6.5], [0.7, -6.5], [0.4, -7.4], [-0.4, -7.4]], P.white, { sw: 0.8 })
      + poly([[-0.15, -7.4], [0.15, -7.4], [0.05, -8], [-0.05, -8]], P.white, { sw: 0.6 }) + rect(-1.4, -4.4, 2.8, 2, P.white, { sw: 0.6 }) + circle(0, -3.4, 0.6, P.red, { sw: 0.4 })
      + leafAt(0.1, -4, 0.7, -4.2, 0.2) + hi(-0.9, -5.6, -0.9, -4.8, 0.6, 0.5),
  },
  mustard: {
    w: 3, h: 8, grip: [0, -3.2], label: 'Squeeze bottle of mustard',
    draw: () => path('M-1.3 0L-1.4 -5.4Q-1.4 -6.3 -0.6 -6.5L0.6 -6.5Q1.4 -6.3 1.4 -5.4L1.3 0Z', P.yellow) + poly([[-0.4, -6.5], [0.4, -6.5], [0.2, -8], [-0.2, -8]], P.red, { sw: 0.8 })
      + rect(-1.4, -4.4, 2.8, 2, P.white, { sw: 0.6 }) + text(0, -3.2, 'MUSTARD', { size: 0.5, fill: P.yellow, weight: 'bold' }) + hi(-0.9, -5.6, -0.9, -4.8, 0.6, 0.6),
  },
  'hot-sauce': {
    w: 2, h: 7, grip: [0, -2], label: 'Bottle of hot sauce',
    draw: o => lathe([[0.85, 0], [0.9, -0.3], [0.9, -3.4], [0.6, -4.2], [0.35, -4.8], [0.35, -5.6]], o.color || mix(P.red, P.brick, 0.2)) + rect(-0.4, -7, 0.8, 1.5, P.green, { sw: 0.7, rx: 0.15 })
      + rect(-0.9, -3, 1.8, 1.8, P.white, { sw: 0.5 }) + path('M-0.3 -1.6Q-0.5 -2.4 0.1 -2.7Q0.5 -2 -0.3 -1.6Z', P.red, { sw: 0.3 }) + ln(0.1, -2.7, 0.3, -2.9, 0.4, P.green) + hi(-0.5, -4.2, -0.5, -3.3, 0.4, 0.5),
  },
  mayonnaise: {
    w: 4.2, h: 5.2, grip: [0, -2.2], label: 'Jar of mayonnaise',
    draw: () => jar(2, 5, P.white, P.blue, rect(-2, -3.4, 4, 2, P.blue, { sw: 0.6 }) + text(0, -2.2, 'MAYO', { size: 0.9, fill: P.white, weight: 'bold' }) + ln(-1.6, -1.8, 1.6, -1.8, 0.4, P.yellow)),
  },
  'sauce-packets': {
    w: 5, h: 2.4, grip: [0, 0.6], label: 'Pile of sauce packets',
    draw: () => [[-1.2, -0.8, -15, P.red], [1, -0.7, 12, mix(P.orange, P.mustard, 0.3)], [0, -1.4, 4, P.yellow], [-0.4, -0.6, -4, mix(INK, P.woodDark, 0.3)], [1.4, -1.5, 30, P.red]].map(([x, y, a, c]) =>
      rot(a, x, y, rect(x - 1.1, y - 0.55, 2.2, 1.1, c, { sw: 0.6, rx: 0.15 }) + rep(2, i => ln(x - 1 + i * 2, y - 0.5, x - 1 + i * 2, y + 0.5, 0.3, P.white, 0.6)) + rect(x - 0.5, y - 0.3, 1, 0.6, P.white, { sw: 0, op: 0.7 }))).join(''),
  },

  'sugar-pourer': {
    w: 3, h: 6, grip: [0, -2.4], label: 'Diner sugar pourer',
    draw: () => lathe([[1.2, 0], [1.3, -0.3], [1.3, -3.6], [1.1, -4]], GLASS, { op: 0.6 }) + rect(-1.15, -2.4, 2.3, 2.2, P.white, { sw: 0, rx: 0.3 }) + lathe([[1.2, 0], [1.3, -0.3], [1.3, -3.6], [1.1, -4]], 'none')
      + rep(4, i => ln(-0.9 + i * 0.6, -3.6, -0.9 + i * 0.6, -0.5, 0.35, undefined, 0.4)) + path('M-1.2 -4Q-1.2 -5 0 -5L0.6 -5L1.6 -5.8L1.4 -4.4L1.2 -4Z', P.steel) + ln(-0.6, -4.5, 0.6, -4.5, 0.4, undefined, 0.6),
  },

  // ===== snacks ===============================================================
  'chips-bag': {
    w: 5.6, h: 7.6, grip: [0, -6.6], label: 'Bag of potato chips',
    draw: o => crinkle(5.4, 7.6, o.color || P.yellow) + ellipse(0, -4, 2, 1.5, P.red, { sw: 0.6 }) + text(0, -3.7, 'CHIPS', { size: 1, fill: P.white, weight: 'bold' })
      + [[-1, -1.8], [0.2, -1.6], [1.2, -2]].map(([x, y]) => ellipse(x, y, 0.7, 0.45, mix(P.yellow, P.mustard, 0.4), { sw: 0.5 })).join('') + text(0, -5.9, 'SALTED', { size: 0.55, weight: 'bold' }),
  },
  'candy-bar': {
    w: 5.6, h: 1.6, grip: [0, 0.5], label: 'Candy bar',
    draw: o => path('M-2.8 -0.2L-2.4 -0.2L-2.4 -1.4L-2.8 -1.4L-2.6 -1.1L-2.8 -0.8L-2.6 -0.5Z', mix(o.color || P.red, P.white, 0.2), { sw: 0.6 }) + path('M2.8 -0.2L2.4 -0.2L2.4 -1.4L2.8 -1.4L2.6 -1.1L2.8 -0.8L2.6 -0.5Z', mix(o.color || P.red, P.white, 0.2), { sw: 0.6 })
      + rect(-2.4, -1.5, 4.8, 1.4, o.color || P.red, { rx: 0.2 }) + text(0, -0.5, 'CHOCO', { size: 0.8, fill: P.white, weight: 'bold' }) + hi(-2, -1.25, 1.8, -1.25, 0.4, 0.5),
  },
  popcorn: {
    w: 4.4, h: 6.6, grip: [0, -2], label: 'Bag of popcorn',
    draw: () => [[-1.2, -5.4], [0, -5.8], [1.2, -5.4], [-0.6, -6.1], [0.7, -6.2], [-1.6, -4.9], [1.6, -4.9]].map(([x, y]) => path(`M${x - 0.5} ${y + 0.3}Q${x - 0.7} ${y - 0.3} ${x - 0.2} ${y - 0.4}Q${x} ${y - 0.8} ${x + 0.4} ${y - 0.4}Q${x + 0.8} ${y - 0.2} ${x + 0.5} ${y + 0.3}Z`, P.white, { sw: 0.5 }) + circle(x, y, 0.12, P.yellow, { sw: 0 })).join('')
      + poly([[-1.6, 0], [1.6, 0], [2.1, -5], [-2.1, -5]], P.white) + rep(3, i => poly([[-1.2 + i * 1.2 - 0.3, 0], [-1.2 + i * 1.2 + 0.3, 0], [-1.6 + i * 1.6 + 0.4, -5], [-1.6 + i * 1.6 - 0.4, -5]], P.red, { sw: 0 }))
      + poly([[-1.6, 0], [1.6, 0], [2.1, -5], [-2.1, -5]], 'none') + rect(-1.2, -3.2, 2.4, 1, P.yellow, { sw: 0.5 }) + text(0, -2.5, 'POPCORN', { size: 0.5, fill: P.red, weight: 'bold' }),
  },
  'cookies-pack': {
    w: 6.4, h: 2.4, grip: [0, 0.5], label: 'Sleeve of sandwich cookies',
    draw: () => rect(-3.2, -2.2, 6.4, 2.2, P.blue, { rx: 1.1 }) + rep(4, i => ln(2 + i * 0.3, -2.1, 2 + i * 0.3, -0.1, 0.4, INK, 0.5))
      + ellipse(2.6, -1.1, 0.5, 1.05, P.white, { sw: 0.6 }) + rect(-2.4, -1.8, 3.8, 1.4, P.white, { sw: 0.5, rx: 0.3 })
      + [-1.6, -0.6, 0.4].map(x => circle(x, -1.1, 0.5, mix(INK, P.woodDark, 0.3), { sw: 0.4 }) + ln(x - 0.5, -1.1, x + 0.5, -1.1, 0.3, P.white)).join(''),
  },
  gum: {
    w: 3.4, h: 1.6, grip: [0, 0.5], label: 'Pack of gum',
    draw: o => rect(-1.7, -1.4, 3.4, 1.3, o.color || P.green, { rx: 0.2 }) + rect(-1.7, -0.9, 3.4, 0.35, P.white, { sw: 0.4 }) + rect(1.3, -1.5, 0.4, 1.4, P.steel, { sw: 0.4 })
      + path('M-1.3 -1.1L-0.9 -1.3L-0.6 -1.1', 'none', { sw: 0.4, stroke: P.white }),
  },
  lollipop: {
    w: 3, h: 7.6, grip: [0, -1.4], label: 'Lollipop',
    draw: o => ln(0, 0, 0, -4.8, 1) + ln(0, 0, 0, -4.8, 0.55, P.white) + circle(0, -6.1, 1.45, o.color || P.red)
      + path('M0 -6.1Q0.5 -6.6 0 -7Q-0.9 -6.9 -0.8 -6Q-0.6 -5 0.4 -5.1Q1.2 -5.4 1.2 -6.2', 'none', { sw: 0.6, stroke: P.white }) + ellipse(0, -4.7, 0.6, 0.2, P.white, { sw: 0.4, op: 0.7 }),
  },
  peanuts: {
    w: 4.4, h: 2.2, grip: [0, 0.5], label: 'Handful of peanuts in the shell',
    draw: () => {
      const nut = (x, y, a) => rot(a, x, y, path(`M${x - 1.1} ${y}Q${x - 1.2} ${y - 0.6} ${x - 0.6} ${y - 0.55}Q${x} ${y - 0.3} ${x + 0.6} ${y - 0.55}Q${x + 1.2} ${y - 0.6} ${x + 1.1} ${y}Q${x + 1.2} ${y + 0.6} ${x + 0.6} ${y + 0.55}Q${x} ${y + 0.3} ${x - 0.6} ${y + 0.55}Q${x - 1.2} ${y + 0.6} ${x - 1.1} ${y}Z`, mix(P.sand, P.wood, 0.35), { sw: 0.6 })
        + dots(Math.round(x * 7 + 40), 5, x - 0.9, x + 0.9, y - 0.3, y + 0.3, mix(P.wood, INK, 0.2), 0.08));
      return nut(-1, -0.6, -10) + nut(1.1, -0.65, 15) + nut(0, -1.4, 3);
    },
  },

  // ===== sweets ===============================================================
  'birthday-cake': {
    w: 12, h: 10.6, grip: [0, -0.4], label: 'Birthday cake with candles',
    draw: o => {
      const c = o.color || P.white;
      return ellipse(0, -0.5, 6, 1.1, P.steel, { sw: 0.9 }) + path('M-5.2 -6L-5.2 -1.8Q-5.2 -0.6 0 -0.6Q5.2 -0.6 5.2 -1.8L5.2 -6Z', c) + ellipse(0, -6, 5.2, 1.3, mix(c, P.white, 0.3), { sw: 1 })
        + path('M-5.2 -5.6Q-4.8 -4.4 -4.2 -5.3Q-3.6 -4 -2.8 -5Q-2 -3.8 -1.2 -4.8Q-0.2 -3.6 0.6 -4.8Q1.4 -3.8 2.2 -5Q3 -4 3.6 -5.2Q4.4 -4.2 5.2 -5.6', 'none', { sw: 1.2, stroke: P.pink })
        + rep(7, i => circle(-4.2 + i * 1.4, -1.9 + Math.abs(i - 3) * 0.05, 0.3, [P.pink, P.sky, P.yellow][i % 3], { sw: 0.5 })) + ln(-5, -1.2, 5, -1.2, 1, P.pink)
        + rep(5, i => { const x = -2.8 + i * 1.4, y = -6.6 + Math.abs(i - 2) * 0.25; return rect(x - 0.25, y - 2, 0.5, 2, [P.blue, P.yellow, P.red, P.green, P.sky][i], { sw: 0.6 })
          + ln(x, y - 2, x, y - 2.4, 0.4) + path(`M${x} ${y - 3.6}Q${x - 0.4} ${y - 2.9} ${x} ${y - 2.4}Q${x + 0.4} ${y - 2.9} ${x} ${y - 3.6}Z`, P.glow, { sw: 0.5 }); })
        + text(0, -2.9, 'HAPPY BIRTHDAY', { size: 0.9, fill: P.blue, weight: 'bold' });
    },
  },
  pie: {
    w: 8.4, h: 2.8, grip: [0, -0.3], label: 'Pie with a lattice top',
    draw: o => path('M-4 -1.6L-3.4 -0.1L3.4 -0.1L4 -1.6Z', P.steel) + ellipse(0, -1.7, 4.2, 1, mix(P.mustard, P.wood, 0.35), { sw: 1 })
      + ellipse(0, -1.8, 3.5, 0.75, o.color || mix(P.red, P.plum, 0.3), { sw: 0.6 })
      + ellHatch(0, -1.8, 3.4, 0.72, 70, 0.9, 1.1, mix(P.mustard, P.wood, 0.25)) + ellHatch(0, -1.8, 3.4, 0.72, 0, 0.5, 1.1, mix(P.mustard, P.wood, 0.25))
      + ellipse(0, -1.8, 3.5, 0.75, 'none', { sw: 0.6 }) + rep(12, i => { const [x, y] = arc(0, -1.75, 3.85, 0.88, i * 30, i * 30, 1)[0]; return circle(f2(x), f2(y), 0.32, mix(P.mustard, P.wood, 0.3), { sw: 0.4 }); }),
  },
  'ice-cream-cone': {
    w: 3, h: 7, grip: [0, -1.4], label: 'Ice cream cone',
    draw: o => poly([[-1.2, -3.8], [1.2, -3.8], [0, 0]], mix(P.mustard, P.wood, 0.3)) + rep(3, i => ln(-1 + i * 0.6, -3.6, 0.2 + i * 0.4, -0.6, 0.35, undefined, 0.5) + ln(1 - i * 0.6, -3.6, -0.2 - i * 0.4, -0.6, 0.35, undefined, 0.5))
      + path('M-1.5 -3.6Q-1.8 -4.4 -1.2 -4.6Q-1.6 -6.4 0 -6.5Q1.6 -6.4 1.2 -4.6Q1.8 -4.4 1.5 -3.6Q1 -3.3 0.6 -3.7Q0.2 -3.2 -0.3 -3.7Q-0.9 -3.3 -1.5 -3.6Z', o.color || P.pink)
      + path('M-1 -5.5Q-0.6 -6.1 0 -6.2', 'none', { sw: 0.6, stroke: P.white, op: 0.6 }) + path('M0.5 -3.7Q0.6 -3.1 0.4 -2.8', 'none', { sw: 0.7, stroke: o.color || P.pink }),
  },
  'ice-cream-pint': {
    w: 3.6, h: 4.2, grip: [0, -1.6], label: 'Pint of ice cream',
    draw: o => path('M-1.5 0L-1.75 -3.6L1.75 -3.6L1.5 0Z', P.white) + ellipse(0, -3.7, 1.8, 0.4, o.color || P.plum, { sw: 0.8 }) + rect(-1.82, -4.1, 3.64, 0.45, o.color || P.plum, { sw: 0.7, rx: 0.1 })
      + rect(-1.6, -2.8, 3.2, 1.3, o.color || P.plum, { sw: 0.5 }) + text(0, -1.9, 'ICE CREAM', { size: 0.5, fill: P.white, weight: 'bold' }) + circle(0.9, -0.8, 0.35, P.pink, { sw: 0.4 }) + circle(0.2, -0.7, 0.35, mix(P.woodDark, P.wood, 0.3), { sw: 0.4 }),
  },
  popsicle: {
    w: 2.4, h: 6.4, grip: [0, -0.8], label: 'Ice pop',
    draw: o => rect(-0.3, -2.2, 0.6, 2.2, mix(P.sand, P.wood, 0.15), { sw: 0.6, rx: 0.3 }) + path('M-1.1 -1.6L-1.1 -5.4Q-1.1 -6.4 0 -6.4Q1.1 -6.4 1.1 -5.4L1.1 -1.6Z', o.color || P.orange)
      + rect(-1.1, -3.4, 2.2, 1.8, P.white, { sw: 0.5 }) + hi(-0.6, -5.6, -0.6, -4.2, 0.6, 0.6) + path('M0.5 -1.6Q0.6 -1 0.4 -0.8', 'none', { sw: 0.6, stroke: P.white }),
  },
  cheesecake: {
    w: 5, h: 3, grip: [0, 0.5], label: 'Slice of cheesecake',
    draw: o => ellipse(0, -0.25, 2.5, 0.4, P.white, { sw: 0.7 }) + poly([[-2, -0.5], [2.2, -0.5], [2.2, -1], [-2, -1]], mix(P.wood, P.mustard, 0.35), { sw: 0.7 })
      + poly([[-2, -1], [2.2, -1], [2.2, -2.6], [-2, -1.5]], mix(P.cream, P.white, 0.3)) + poly([[-2, -1.5], [2.2, -2.6], [2.6, -2.8], [-1.6, -1.6]], mix(P.cream, P.yellow, 0.3), { sw: 0.7 })
      + path('M2.2 -2.6L2.6 -2.8L2.6 -1.2L2.2 -1', mix(P.mustard, P.wood, 0.25), { sw: 0.6 }) + circle(1.6, -2.9, 0.4, o.color || P.red, { sw: 0.5 }) + circle(2.2, -3, 0.3, o.color || P.red, { sw: 0.4 }),
  },
  flan: {
    w: 5, h: 2.6, grip: [0, 0.5], label: 'Flan',
    draw: () => ellipse(0, -0.35, 2.5, 0.45, P.white, { sw: 0.8 }) + path('M-2 -0.6Q-1.8 -2.2 -1.4 -2.3L1.4 -2.3Q1.8 -2.2 2 -0.6Q0 -0.2 -2 -0.6Z', mix(P.yellow, P.cream, 0.35))
      + ellipse(0, -2.3, 1.4, 0.3, mix(P.woodDark, P.mustard, 0.4), { sw: 0.7 }) + path('M-1.5 -2.2Q-1.6 -1.7 -1.4 -1.5M0.8 -2.1Q0.9 -1.6 0.8 -1.2M1.5 -2.2Q1.7 -1.6 1.9 -1.4', 'none', { sw: 0.7, stroke: mix(P.woodDark, P.mustard, 0.4) })
      + path('M-2.3 -0.4Q-1.8 -0.2 -1.2 -0.4Q0 -0.1 1.2 -0.4Q1.8 -0.2 2.3 -0.4', 'none', { sw: 0.8, stroke: mix(P.woodDark, P.mustard, 0.4) }) + hi(-1.3, -1.9, -1.4, -1, 0.6, 0.6),
  },
  // ---- bialys (Lower East Side by way of Białystok): a flat roll, no hole, a well of onion --------
  bialy: {
    w: 4.6, h: 1.9, grip: [0, 0.6], label: 'Bialy',
    draw: () => {
      const b = mix(P.wood, P.mustard, 0.45), fl = mix(P.cream, P.white, 0.35);
      // a squat floury disc seen from a little above, its rim puffed, the centre pressed down
      return path('M-2.3 -0.9Q-2.35 -1.75 0 -1.85Q2.35 -1.75 2.3 -0.9L2.25 -0.5Q2.1 0 0 0Q-2.1 0 -2.25 -0.5Z', b)
        + path('M-2.2 -0.75Q0 0.05 2.2 -0.75', 'none', { sw: 0.45, op: 0.45 })
        + dots(7101, 12, -2, 2, -1.7, -0.3, fl, 0.075)
        + ellipse(0, -1.32, 1.05, 0.34, mix(b, P.woodDark, 0.35), { sw: 0.6 })
        + ellipse(0.05, -1.36, 0.82, 0.24, mix(P.cream, P.mustard, 0.25), { sw: 0 })
        + rep(6, i => rect(f2(-0.7 + i * 0.27), f2(-1.48 + (i % 2) * 0.13), 0.2, 0.14, i % 3 ? mix(P.cream, P.wood, 0.25) : mix(P.woodDark, P.wood, 0.4), { sw: 0.25 }))
        + circle(0.55, -1.2, 0.05, INK, { sw: 0 }) + circle(-0.35, -1.25, 0.05, INK, { sw: 0 })
        + path('M-1.7 -1.5Q-1.2 -1.72 -0.5 -1.76', 'none', { sw: 0.55, stroke: P.white, op: 0.55 });
    },
  },
  'bialy-cream-cheese': {
    w: 4.8, h: 3.2, grip: [0, 0.7], label: 'Bialy with cream cheese',
    draw: () => {
      const b = mix(P.wood, P.mustard, 0.45), cut = mix(P.cream, P.white, 0.15);
      // bottom half, a thick wavy schmear, the onion-topped top half
      return path('M-2.3 -0.9Q-2.3 -0.05 0 0Q2.3 -0.05 2.3 -0.9L2.3 -1.15L-2.3 -1.15Z', b) + ln(-2.2, -1.08, 2.2, -1.08, 0.7, cut)
        + path('M-2.45 -1.15Q-2.65 -1.7 -2.25 -2Q-1.8 -1.65 -1.15 -2Q-0.45 -1.65 0.25 -2Q1 -1.65 1.7 -2Q2.55 -1.75 2.45 -1.15Q1.7 -0.9 1.1 -1.12Q0.2 -0.88 -0.6 -1.12Q-1.5 -0.9 -2.45 -1.15Z', P.white, { sw: 0.8 })
        + path('M-1.9 -1.6Q-1.3 -1.75 -0.7 -1.6', 'none', { sw: 0.4, op: 0.35 })
        + path('M-2.3 -2.05Q-2.35 -3.1 0 -3.2Q2.35 -3.1 2.3 -2.05L2.2 -1.9L-2.2 -1.9Z', b) + ln(-2.1, -1.98, 2.1, -1.98, 0.6, cut)
        + ellipse(0, -2.75, 1, 0.3, mix(b, P.woodDark, 0.35), { sw: 0.55 }) + ellipse(0.05, -2.78, 0.78, 0.2, mix(P.cream, P.mustard, 0.25), { sw: 0 })
        + rep(5, i => rect(f2(-0.6 + i * 0.27), f2(-2.88 + (i % 2) * 0.1), 0.19, 0.13, i % 3 ? mix(P.cream, P.wood, 0.25) : mix(P.woodDark, P.wood, 0.4), { sw: 0.22 }))
        + dots(7102, 6, -2, 2, -3, -2.15, mix(P.cream, P.white, 0.35), 0.075, (x, y) => Math.abs(x) > 1.1)
        + path('M-1.7 -2.9Q-1.2 -3.1 -0.5 -3.14', 'none', { sw: 0.5, stroke: P.white, op: 0.55 });
    },
  },
  'cream-cheese-tub': {
    w: 4.2, h: 2.8, grip: [0, -1.2], label: 'Tub of cream cheese',
    draw: o => {
      const lid = o.color || mix(P.sky, P.blue, 0.35);
      // a squat white plastic tub, slightly tapered, with a snap-on coloured lid
      return path('M-1.75 0L-1.95 -2.2L1.95 -2.2L1.75 0Z', P.white) + ellipse(0, -0.05, 1.75, 0.2, 'none', { sw: 0.5, op: 0.5 })
        + rect(-1.9, -1.75, 3.8, 0.95, lid, { sw: 0.5 }) + text(0, -1.06, 'CREAM CHEESE', { size: 0.42, fill: P.white, weight: 'bold' })
        + path('M-0.9 -0.45Q0 -0.65 0.9 -0.45', 'none', { sw: 0.35, stroke: lid, op: 0.8 })
        + rect(-2.1, -2.55, 4.2, 0.45, lid, { sw: 0.7, rx: 0.15 }) + ellipse(0, -2.55, 2.05, 0.28, mix(lid, P.white, 0.25), { sw: 0.7 })
        + ellipse(0, -2.58, 1.3, 0.14, 'none', { sw: 0.35, op: 0.5 })
        + hi(-1.55, -0.3, -1.7, -1.85, 0.5, 0.7);
    },
  },
};
