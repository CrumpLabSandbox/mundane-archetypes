// props/leisure.js — see dev/STUDIO.md §3 and the header of js/props.js.
// Play, culture, faith, celebration, plants and pets. Origin bottom-centre, y up negative,
// a standing adult is 100 tall. Religious objects are drawn plainly, with no figures.
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, mix, g, scaled } from '../ink.js';

// ---- small helpers ------------------------------------------------------
const n = v => +v.toFixed(2);
const ln = (x1, y1, x2, y2, w = 0.8, stroke, op, dash) => line(n(x1), n(y1), n(x2), n(y2), { sw: w, stroke, op, dash });
const rep = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
const rot = (deg, cx, cy, inner) => g(inner, { tf: `rotate(${n(deg)} ${n(cx)} ${n(cy)})` });
const mv = (dx, dy, inner) => g(inner, { tf: `translate(${n(dx)} ${n(dy)})` });
// points along an ellipse arc; 0 = right, 90 = down, 270 = up
const arc = (cx, cy, rx, ry, a0, a1, k = 8) => Array.from({ length: k + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / k) * Math.PI / 180;
  return [n(cx + rx * Math.cos(a)), n(cy + ry * Math.sin(a))];
});
const col = (o, d) => (o && o.color) || d;
const dk = (c, t = 0.3) => mix(c, INK, t);
const lt = (c, t = 0.45) => mix(c, P.white, t);
const K = mix(P.wood, P.sand, 0.55); // cardboard
// scale a list of local points to (x,y) by s
const at = (pts, x, y, s = 1, sy = s) => pts.map(([a, b]) => [n(x + a * s), n(y + b * sy)]);
const heart = (x, y, r, fill, o = { sw: 0 }) => path(`M${n(x)} ${n(y + r)}C${n(x - 1.7 * r)} ${n(y - 0.1 * r)} ${n(x - 0.9 * r)} ${n(y - 1.3 * r)} ${n(x)} ${n(y - 0.45 * r)}C${n(x + 0.9 * r)} ${n(y - 1.3 * r)} ${n(x + 1.7 * r)} ${n(y - 0.1 * r)} ${n(x)} ${n(y + r)}Z`, fill, o);
const spade = (x, y, r, fill) => path(`M${n(x)} ${n(y - r)}C${n(x - 1.7 * r)} ${n(y + 0.1 * r)} ${n(x - 0.9 * r)} ${n(y + 1.3 * r)} ${n(x)} ${n(y + 0.45 * r)}C${n(x + 0.9 * r)} ${n(y + 1.3 * r)} ${n(x + 1.7 * r)} ${n(y + 0.1 * r)} ${n(x)} ${n(y - r)}Z`, fill, { sw: 0 })
  + poly(at([[0, 0.2], [-0.5, 1.25], [0.5, 1.25]], x, y, r), fill, { sw: 0 });
const star = (x, y, r, fill, o = { sw: 0.6 }, k = 5, inner = 0.45) => poly(Array.from({ length: k * 2 }, (_, i) => {
  const a = (-90 + i * 180 / k) * Math.PI / 180, rr = i % 2 ? r * inner : r;
  return [n(x + rr * Math.cos(a)), n(y + rr * Math.sin(a))];
}), fill, o);
const flame = (x, y, h, o = { sw: 0.6 }) => path(`M${n(x)} ${n(y - h)}Q${n(x - h * 0.45)} ${n(y - h * 0.35)} ${n(x)} ${n(y)}Q${n(x + h * 0.45)} ${n(y - h * 0.35)} ${n(x)} ${n(y - h)}Z`, P.glow, o)
  + path(`M${n(x)} ${n(y - h * 0.55)}Q${n(x - h * 0.18)} ${n(y - h * 0.2)} ${n(x)} ${n(y - h * 0.05)}Q${n(x + h * 0.18)} ${n(y - h * 0.2)} ${n(x)} ${n(y - h * 0.55)}Z`, P.orange, { sw: 0 });

// a board seen from the front at an angle: front edge W wide at y=-t, back edge W*k wide, D deep
const bpt = (W, D, t, k, u, v) => [n((u - 0.5) * W * (1 - (1 - k) * v)), n(-t - D * v)];
const board = (W, D, t, k, N, cA, cB, edge) => {
  const q = (u, v) => bpt(W, D, t, k, u, v);
  let s = poly([[-W / 2, 0], [W / 2, 0], q(1, 0), q(0, 0)], edge) + poly([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], cA);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if ((i + j) % 2) s += poly([q(i / N, j / N), q((i + 1) / N, j / N), q((i + 1) / N, (j + 1) / N), q(i / N, (j + 1) / N)], cB, { sw: 0 });
  return s + poly([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], 'none', { sw: 1 });
};
// chess pieces, base at (x,y), size s
const PAWN = [[-1, 0], [1, 0], [0.85, -0.45], [0.45, -0.6], [0.3, -1.6], [0.6, -1.8], [-0.6, -1.8], [-0.3, -1.6], [-0.45, -0.6], [-0.85, -0.45]];
const pawn = (x, y, s, c) => poly(at(PAWN, x, y, s), c, { sw: 0.7 }) + circle(n(x), n(y - 2.3 * s), n(0.6 * s), c, { sw: 0.7 });
const rook = (x, y, s, c) => poly(at([[-1.1, 0], [1.1, 0], [0.9, -0.5], [0.6, -0.7], [0.6, -2.2], [0.9, -2.4], [0.9, -3.1], [0.5, -3.1], [0.5, -2.8], [0.15, -2.8], [0.15, -3.1], [-0.15, -3.1], [-0.15, -2.8], [-0.5, -2.8], [-0.5, -3.1], [-0.9, -3.1], [-0.9, -2.4], [-0.6, -2.2], [-0.6, -0.7], [-0.9, -0.5]], x, y, s), c, { sw: 0.7 });
const king = (x, y, s, c) => poly(at([[-1.2, 0], [1.2, 0], [1, -0.5], [0.6, -0.7], [0.4, -2.8], [0.8, -3.1], [0.6, -3.5], [-0.6, -3.5], [-0.8, -3.1], [-0.4, -2.8], [-0.6, -0.7], [-1, -0.5]], x, y, s), c, { sw: 0.7 })
  + ln(x, y - 3.5 * s, x, y - 4.6 * s, 0.9 * s) + ln(x - 0.4 * s, y - 4.1 * s, x + 0.4 * s, y - 4.1 * s, 0.9 * s);
const queen = (x, y, s, c) => poly(at([[-1.15, 0], [1.15, 0], [0.95, -0.5], [0.55, -0.7], [0.35, -2.6], [0.9, -3.4], [0.45, -3.1], [0.25, -3.5], [0, -3.1], [-0.25, -3.5], [-0.45, -3.1], [-0.9, -3.4], [-0.35, -2.6], [-0.55, -0.7], [-0.95, -0.5]], x, y, s), c, { sw: 0.7 })
  + circle(n(x), n(y - 3.75 * s), n(0.28 * s), c, { sw: 0.6 });
const knight = (x, y, s, c) => poly(at([[-1.1, 0], [1.1, 0], [0.9, -0.5], [0.7, -0.7], [0.8, -2.2], [0.5, -3.2], [-0.1, -3.6], [-0.3, -3.3], [-0.9, -2.7], [-1, -2.3], [-0.6, -2.2], [-0.2, -2.4], [-0.6, -1.4], [-0.7, -0.7], [-0.9, -0.5]], x, y, s), c, { sw: 0.7 })
  + circle(n(x + 0.1 * s), n(y - 2.8 * s), n(0.13 * s), c === INK || c === P.dark ? P.white : INK, { sw: 0 });
// a puzzle-piece outline on a w x h tile at (x,y top-left); tabs right and bottom
const piece = (x, y, w, h, fill) => {
  const r = w * 0.17;
  return path(`M${n(x)} ${n(y)}H${n(x + w)}V${n(y + h * 0.35)}C${n(x + w + r * 1.8)} ${n(y + h * 0.2)} ${n(x + w + r * 1.8)} ${n(y + h * 0.8)} ${n(x + w)} ${n(y + h * 0.65)}V${n(y + h)}H${n(x + w * 0.65)}C${n(x + w * 0.8)} ${n(y + h + r * 1.8)} ${n(x + w * 0.2)} ${n(y + h + r * 1.8)} ${n(x + w * 0.35)} ${n(y + h)}H${n(x)}V${n(y + h * 0.65)}C${n(x + r * 1.6)} ${n(y + h * 0.8)} ${n(x + r * 1.6)} ${n(y + h * 0.2)} ${n(x)} ${n(y + h * 0.35)}Z`, fill, { sw: 0.8 });
};
// a printed cover block of text lines
const lines = (x, y, w, k, gap = 0.8, wd = 0.45, stroke) => rep(k, i => ln(x, y + i * gap, x + w * (i % 3 === 2 ? 0.6 : 1), y + i * gap, wd, stroke));

// a closed symmetric outline from (0,0) up to (0,top): segs are cubic [c1x,c1y,c2x,c2y,x,y] for the LEFT half
const symPath = (segs, sx = 1, sy = sx, dx = 0, dy = 0) => {
  const X = x => n(x * sx + dx), Y = y => n(y * sy + dy);
  let d = `M${X(0)} ${Y(0)}`, prev = [0, 0];
  const pts = [];
  for (const [a, b, c, e, x, y] of segs) { d += `C${X(a)} ${Y(b)} ${X(c)} ${Y(e)} ${X(x)} ${Y(y)}`; pts.push([prev, [a, b, c, e]]); prev = [x, y]; }
  for (let i = pts.length - 1; i >= 0; i--) { const [[px, py], [a, b, c, e]] = pts[i]; d += `C${X(-c)} ${Y(e)} ${X(-a)} ${Y(b)} ${X(-px)} ${Y(py)}`; }
  return d + 'Z';
};
// a tube of varying width along a polyline, as polygon points
const tube = (pts, ws) => {
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m;
    const w = (Array.isArray(ws) ? ws[i] : ws) / 2;
    L.push([n(p[0] - ty * w), n(p[1] + tx * w)]); R.push([n(p[0] + ty * w), n(p[1] - tx * w)]);
  });
  return [...L, ...R.reverse()];
};
// smooth a few control points into many along quadratic midpoints
const smooth = (pts, k = 6) => {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = i === 1 ? pts[0] : [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2];
    const c = i === pts.length - 2 ? pts[i + 1] : [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    for (let j = 1; j <= k; j++) { const t = j / k, u = 1 - t; out.push([n(u * u * a[0] + 2 * u * t * pts[i][0] + t * t * c[0]), n(u * u * a[1] + 2 * u * t * pts[i][1] + t * t * c[1])]); }
  }
  if (pts.length === 2) out.push(pts[1]);
  return out;
};
const lerpW = (k, w0, w1, pw = 1) => Array.from({ length: k }, (_, i) => n(w0 + (w1 - w0) * Math.pow(i / (k - 1), pw)));
// guitar-family body outlines (bottom at 0)
const ACOUSTIC = [[-7, 0, -11, -3.5, -11, -8], [-11, -11.5, -7.5, -12.5, -6.5, -14], [-5.6, -15.5, -8.5, -16, -8.5, -19.5], [-8.5, -23, -4.5, -25, 0, -25]];
const VIOLIN = [[-3.6, 0, -5, -2, -5, -4.6], [-5, -6.4, -4.6, -7.2, -4.2, -7.6], [-3, -8.2, -3, -10.8, -3.8, -11.4], [-4.4, -12, -4.4, -13, -4.4, -14.2], [-4.4, -16.6, -2.4, -18, 0, -18]];
const pegs = (x, y0, k, gap, side, c = P.steel) => rep(k, i => ln(x, y0 - i * gap, x + side * 1.4, y0 - i * gap, 0.6) + circle(n(x + side * 1.8), n(y0 - i * gap), 0.55, c, { sw: 0.5 }));

// leaves in a local frame (base at 0,0, tip at 0,-L), placed by translate + rotate
const place = (x, y, deg, inner) => g(inner, { tf: `translate(${n(x)} ${n(y)}) rotate(${n(deg)})` });
const leafPath = (L, W, fill, o = { sw: 0.8 }) => path(`M0 0C${n(-W)} ${n(-L * 0.2)} ${n(-W)} ${n(-L * 0.75)} 0 ${n(-L)}C${n(W)} ${n(-L * 0.75)} ${n(W)} ${n(-L * 0.2)} 0 0Z`, fill, o)
  + ln(0, 0, 0, -L * 0.85, 0.4, undefined, 0.45);
const fiddleLeaf = (L, W, fill) => path(`M0 0C${n(-W * 0.4)} ${n(-L * 0.2)} ${n(-W * 0.9)} ${n(-L * 0.45)} ${n(-W)} ${n(-L * 0.75)}C${n(-W)} ${n(-L * 1.02)} ${n(-W * 0.2)} ${n(-L * 1.02)} 0 ${n(-L * 0.94)}C${n(W * 0.2)} ${n(-L * 1.02)} ${n(W)} ${n(-L * 1.02)} ${n(W)} ${n(-L * 0.75)}C${n(W * 0.9)} ${n(-L * 0.45)} ${n(W * 0.4)} ${n(-L * 0.2)} 0 0Z`, fill, { sw: 0.8 })
  + ln(0, 0, 0, -L * 0.9, 0.45, P.sage) + rep(3, i => ln(0, -L * (0.3 + i * 0.2), -W * 0.6, -L * (0.42 + i * 0.2), 0.35, P.sage) + ln(0, -L * (0.3 + i * 0.2), W * 0.6, -L * (0.42 + i * 0.2), 0.35, P.sage));
// a split monstera leaf: lobes radiating from the midrib with gaps between
const monLeaf = (L, W, fill) => {
  let s = '';
  const k = 5, wv = v => W * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.05)), 0.7);
  for (const sd of [-1, 1]) for (let i = 0; i < k; i++) {
    const a = i / k, b = (i + 1) / k - 0.035, oa = Math.min(1, a + 0.12), ob = Math.min(1, b + 0.12);
    s += poly([[0, n(-L * a)], [0, n(-L * b)], [n(sd * wv(ob)), n(-L * ob)], [n(sd * wv(oa) * (i === 0 ? 0.9 : 1)), n(-L * oa)]], fill, { sw: 0.7 });
  }
  return s + ln(0, 0, 0, -L * 0.98, 0.9, dk(fill, 0.2)) + rep(4, i => circle(n((i % 2 ? 1 : -1) * W * 0.45), n(-L * (0.3 + i * 0.15)), 0.0, fill, { sw: 0 }));
};
const pot = (w, h, c, rim = 1.4) => poly([[-w * 0.4, 0], [w * 0.4, 0], [w / 2, -h + rim], [-w / 2, -h + rim]], c, { sw: 1 }) + rect(-w / 2 - 0.5, -h, w + 1, rim, c, { rx: 0.4, sw: 1 })
  + ln(-w * 0.36, -h + rim + 0.8, -w * 0.3, -1, 0.7, P.white, 0.35);

// ---- a large plane tree, mostly bare, a few yellow leaves left; trunk mottled ----
function oldTree(o, broken) {
  const bark = '#8e8676', patch = '#c9c2ad', leaf = ['#d9a441', '#ecc94b', '#c8713f', '#a9b89a'];
  // limbs as tapered capsules: [points, width]
  const limbs = [
    [[[0, -70], [-10, -110], [-34, -150], [-52, -176]], 10], [[[0, -78], [14, -116], [40, -150], [56, -170]], 10],
    [[[-4, -96], [-24, -118], [-44, -126]], 5.6], [[[6, -104], [2, -140], [-6, -186]], 7], [[[-18, -132], [-12, -160], [-22, -184]], 4],
    [[[24, -132], [34, -156], [28, -182]], 4], [[[-34, -150], [-58, -152]], 3], [[[40, -150], [60, -146]], 3],
  ];
  let s = '';
  for (const [pts, w] of limbs) s += capsule(pts, w, bark);
  // twigs at the tips
  for (const [pts] of limbs) { const [x, y] = pts.at(-1); for (let k = -1; k <= 1; k++) s += ln(x, y, x + k * 6, y - 8 - Math.abs(k) * 2, 0.7, '#6e675a'); }
  if (broken) {
    // the snapped limb: torn stub on the trunk, the limb hanging down by a strip of bark
    s += capsule([[10, -92], [22, -98]], 8, bark) + poly([[22, -101], [25, -97], [21, -95], [24, -99]], '#e8dcc0', { sw: 0.6 })
      + capsule([[23, -98], [30, -80], [34, -52], [32, -30]], 7.5, bark) + capsule([[33, -64], [44, -48], [50, -34]], 4, bark)
      + capsule([[32, -40], [22, -24], [16, -16]], 3.2, bark) + ln(23, -98, 25, -92, 1.2, '#e8dcc0');
    for (const [x, y] of [[50, -34], [16, -16], [32, -30]]) for (let k = -1; k <= 1; k++) s += ln(x, y, x + k * 5, y + 6, 0.6, '#6e675a');
  }
  s += path('M-12 0Q-10 -40 -8 -72Q0 -84 8 -72Q10 -40 12 0Z', bark, { sw: 1.4 });
  for (const [x, y, r] of [[-3, -20, 3], [3, -38, 2.6], [-2, -55, 2.2], [4, -12, 2]]) s += ellipse(x, y, r, r * 1.6, patch, { sw: 0, op: 0.8 });
  // the last leaves
  let i = 0;
  for (const [pts] of limbs) { const [x, y] = pts.at(-1); for (let k = 0; k < 4; k++, i++) s += ellipse(x + ((i * 37) % 22) - 11, y + ((i * 19) % 18) - 6, 2.4, 1.5, leaf[i % 4], { sw: 0.5 }); }
  return s;
}

export default {
  // ---- games and media --------------------------------------------------
  'deck-of-cards': {
    w: 6.4, h: 6.6, grip: [0, -1.6], label: 'deck of cards',
    draw: o => {
      const back = col(o, P.red);
      const card = (deg, face) => rot(deg, 0, 0, rect(-1.9, -6, 3.8, 5.4, face ? P.white : back, { rx: 0.4, sw: 0.8 })
        + (face ? '' : rect(-1.5, -5.6, 3, 4.6, 'none', { sw: 0.4, stroke: P.white, rx: 0.2 }) + path('M-1.5 -5.6L1.5 -1M1.5 -5.6L-1.5 -1M0 -5.6V-1M-1.5 -3.3H1.5', 'none', { sw: 0.3, stroke: P.white, op: 0.8 })));
      return card(-24) + card(-12) + card(12, true) + rot(12, 0, 0, text(-1.2, -5, 'A', { size: 1.1, weight: 'bold' }) + spade(0, -3.6, 0.9, INK) + text(1.2, -1.2, 'A', { size: 1.1, weight: 'bold', rot: 180 }))
        + card(0, true) + text(-1.3, -5, 'K', { size: 1.1, weight: 'bold', fill: P.red }) + heart(0, -3.4, 0.95, P.red) + heart(-1.25, -4.2, 0.35, P.red);
    },
  },
  'chess-set': {
    w: 17, h: 11, grip: [0, -1],
    draw: () => {
      const W = 16, D = 6, t = 1.2, k = 0.72, q = (u, v) => bpt(W, D, t, k, u, v);
      const light = mix(P.sand, P.white, 0.3), dark = P.woodDark;
      const pc = (f, u, v, c, s = 0.9) => { const [x, y] = q(u, v); return f(x, y, s * (1 - 0.25 * v), c); };
      return board(W, D, t, k, 8, light, dark, P.wood)
        + pc(rook, 0.12, 0.85, INK, 0.8) + pc(pawn, 0.3, 0.75, INK, 0.8) + pc(king, 0.5, 0.88, INK, 0.85) + pc(pawn, 0.68, 0.72, INK, 0.8) + pc(knight, 0.86, 0.86, INK, 0.8)
        + pc(pawn, 0.42, 0.5, P.white, 0.85) + pc(queen, 0.22, 0.2, P.white) + pc(knight, 0.62, 0.2, P.white) + pc(rook, 0.84, 0.14, P.white) + pc(pawn, 0.06, 0.1, P.white, 0.85);
    },
  },
  checkers: {
    w: 17, h: 7, grip: [0, -1],
    draw: () => {
      const W = 16, D = 6, t = 1, k = 0.72, q = (u, v) => bpt(W, D, t, k, u, v);
      let s = board(W, D, t, k, 8, P.cream, P.red, P.dark);
      const spots = [[1, 7, INK], [3, 7, INK], [5, 7, INK], [7, 7, INK], [0, 6, INK], [4, 6, INK], [3, 5, INK], [6, 4, INK], [2, 2, P.red], [5, 3, P.red], [1, 1, P.red], [3, 1, P.red], [7, 1, P.red], [0, 0, P.red], [4, 0, P.red], [6, 0, P.red]];
      // draw back rows first so near checkers overlap
      for (const [i, j, c] of spots.sort((a, b) => b[1] - a[1])) {
        const [x, y] = q((i + 0.5) / 8, (j + 0.5) / 8), r = 0.85 * (1 - 0.25 * j / 8), h = 0.45;
        const fc = c === INK ? P.dark : mix(P.red, P.white, 0.15);
        s += rect(n(x - r), n(y - h), n(2 * r), h, fc, { sw: 0.5 }) + ellipse(x, n(y - h), n(r), n(r * 0.45), fc, { sw: 0.6 }) + ellipse(x, n(y - h), n(r * 0.55), n(r * 0.25), 'none', { sw: 0.35 });
      }
      return s + ((x, y) => rect(n(x - 0.85), n(y - 0.9), 1.7, 0.45, P.dark, { sw: 0.5 }) + ellipse(x, n(y - 0.9), 0.85, 0.38, P.dark, { sw: 0.6 }) + star(x, n(y - 0.9), 0.4, P.mustard, { sw: 0 }))(...q(4.5 / 8, 4.5 / 8));
    },
  },
  'board-game': {
    w: 18, h: 11, grip: [0, -5], label: 'board game',
    draw: o => {
      const c = col(o, P.blue);
      const track = [[-6, -2.4], [-4.4, -2.4], [-2.8, -2.4], [-1.2, -2.4], [0.4, -2.4], [0.4, -4], [0.4, -5.6], [-1.2, -5.6], [-2.8, -5.6], [-4.4, -5.6], [-4.4, -7.2]];
      const tc = [P.red, P.yellow, P.green, P.white, P.red, P.yellow, P.green, P.white, P.red, P.yellow, P.green];
      return poly([[8.4, -10.4], [9.2, -9.8], [9.2, -0.4], [8.4, 0]], dk(c)) + rect(-8.6, -10.4, 17, 10.4, c, { rx: 0.4 })
        + rect(-7.8, -9.6, 15.4, 8.8, lt(c, 0.7), { sw: 0.6 })
        + track.map(([x, y], i) => rect(x, y, 1.5, 1.5, tc[i], { sw: 0.5 })).join('')
        + text(4.4, -7.6, 'GAME', { size: 2.2, weight: 'bold', fill: P.red }) + text(4.4, -5.6, 'NIGHT', { size: 2.2, weight: 'bold', fill: P.red })
        + rot(-12, 3.6, -3, rect(2.6, -4, 2, 2, P.white, { rx: 0.4, sw: 0.7 }) + circle(3.1, -3.5, 0.22, INK, { sw: 0 }) + circle(3.6, -3, 0.22, INK, { sw: 0 }) + circle(4.1, -2.5, 0.22, INK, { sw: 0 }))
        + rot(10, 6, -3, rect(5.2, -3.8, 2, 2, P.white, { rx: 0.4, sw: 0.7 }) + circle(5.7, -3.3, 0.22, INK, { sw: 0 }) + circle(6.7, -2.3, 0.22, INK, { sw: 0 }))
        + pawn(-3.5, -7.4, 0.7, P.red) + ln(-8.6, -0.6, 8.6, -0.6, 0.5, undefined, 0.4);
    },
  },
  'jigsaw-puzzle': {
    w: 18, h: 12, grip: [-3, -5], label: 'jigsaw puzzle',
    draw: () => {
      const pic = rect(-8.6, -11.4, 12, 11, P.sky, { sw: 0 }) + circle(0.6, -8.4, 1.4, P.yellow, { sw: 0.6 })
        + poly([[-8.6, -3], [-5, -8], [-2.4, -5.2], [0, -7], [3.4, -3.4], [3.4, -0.4], [-8.6, -0.4]], P.green, { sw: 0.8 })
        + poly([[-5, -8], [-4.2, -6.9], [-5, -7.2], [-5.8, -6.8]], P.white, { sw: 0.5 }) + rect(-8.6, -3.2, 12, 2.8, P.teal, { sw: 0.6 });
      return rect(-9, -12, 12.8, 12, P.dark, { rx: 0.4 }) + pic
        + path('M-4.6 -11.4V-7.2Q-3.4 -6.8 -4.6 -6.4V-0.4M-0.6 -11.4V-8Q0.6 -7.6 -0.6 -7.2V-0.4M-8.6 -6H-6.8Q-6.4 -4.8 -6 -6H3.4', 'none', { sw: 0.45, op: 0.6 })
        + rect(-8.6, -11.4, 12, 11, 'none', { sw: 0.8 }) + text(1.6, -10.2, '1000', { size: 1.2, weight: 'bold', fill: P.white })
        + rot(-14, 6, -2, piece(4.6, -4, 2.6, 2.6, P.green)) + rot(20, 7.4, -6, piece(6, -8.6, 2.6, 2.6, P.sky)) + piece(4.2, -8.2, 2.2, 2.2, P.yellow);
    },
  },
  'game-console': {
    w: 18, h: 8, grip: [4, -2], label: 'video game console',
    draw: o => {
      const c = col(o, P.dark);
      return poly([[-8, -5.2], [2.4, -5.2], [4.6, -8.4], [-5.8, -8.4]], lt(c, 0.25)) + poly([[2.4, -5.2], [4.6, -8.4], [4.6, -4.2], [2.4, -1]], dk(c, 0.25))
        + rect(-8, -5.2, 10.4, 4.2, c, { rx: 0.3 }) + rect(-7, -1, 1.4, 1, INK, { sw: 0 }) + rect(0.6, -1, 1.4, 1, INK, { sw: 0 })
        + ln(-7.2, -3.6, -1, -3.6, 0.6, P.sky) + rect(-6.6, -2.6, 4.6, 0.45, INK, { sw: 0, rx: 0.2 }) + circle(1.2, -3.2, 0.45, P.sky, { sw: 0.4 })
        + path('M-3 -7.6L0.4 -7.6M-3.6 -6.6L1 -6.6', 'none', { sw: 0.4, op: 0.5 })
        + capsule([[3.6, -5.6], [5.4, -5.2], [5.2, -4]], 0.35, INK)
        + path('M1.6 -3.2Q2.4 -4.6 4.8 -4.4L7.6 -4.4Q10 -4.6 10.4 -2Q10.6 0 9.2 0Q8.2 0 7.2 -1.6L5.2 -1.6Q4.2 0 3.2 0Q1.6 0 1.6 -1.8Z', P.gray, { sw: 1 })
        + rect(3, -3.3, 0.6, 1.6, INK, { sw: 0 }) + rect(2.5, -2.8, 1.6, 0.6, INK, { sw: 0 })
        + circle(8.6, -3.4, 0.4, P.red, { sw: 0.3 }) + circle(9.3, -2.7, 0.4, P.blue, { sw: 0.3 }) + circle(7.9, -2.7, 0.4, P.green, { sw: 0.3 }) + circle(8.6, -2, 0.4, P.yellow, { sw: 0.3 })
        + circle(5.1, -2.2, 0.55, P.dark, { sw: 0.4 }) + circle(6.9, -1.3, 0.55, P.dark, { sw: 0.4 });
    },
  },
  'handheld-game': {
    w: 6, h: 9, grip: [0, -2], label: 'handheld game',
    draw: o => {
      const c = col(o, P.teal);
      return rect(-3, -9, 6, 9, c, { rx: 0.9 }) + rect(-2.4, -8.4, 4.8, 4, P.dark, { rx: 0.3, sw: 0.7 }) + rect(-1.9, -7.9, 3.8, 3, P.sage, { sw: 0 })
        + rect(-1.2, -6.1, 0.8, 0.8, P.dark, { sw: 0 }) + rect(0.2, -7, 0.8, 0.8, P.dark, { sw: 0 }) + rect(-0.6, -5.7, 2.4, 0.4, P.dark, { sw: 0 }) + circle(-0.4, -7.2, 0.25, P.dark, { sw: 0 })
        + rect(-2, -3.2, 0.6, 1.8, INK, { sw: 0 }) + rect(-2.6, -2.6, 1.8, 0.6, INK, { sw: 0 })
        + circle(1.4, -2.9, 0.48, P.red, { sw: 0.5 }) + circle(2.3, -2.2, 0.48, P.red, { sw: 0.5 })
        + rect(-0.9, -1, 0.7, 0.25, INK, { sw: 0, rx: 0.1 }) + rect(0.3, -1, 0.7, 0.25, INK, { sw: 0, rx: 0.1 }) + circle(-2, -4, 0.15, P.red, { sw: 0 });
    },
  },
  'vinyl-record': {
    w: 23, h: 18, grip: [-6, -9], label: 'vinyl record',
    draw: o => {
      const c = col(o, P.orange);
      return circle(4.6, -9, 8.6, INK, { sw: 1 }) + rep(5, i => circle(4.6, -9, n(7.6 - i * 1.1), 'none', { sw: 0.35, stroke: P.gray, op: 0.7 }))
        + circle(4.6, -9, 2.6, P.red, { sw: 0.6 }) + circle(4.6, -9, 0.35, P.white, { sw: 0.3 }) + path('M7.4 -15Q10.6 -13 11.4 -10', 'none', { sw: 0.8, stroke: P.white, op: 0.5 })
        + rect(-11, -18, 17.4, 17.6, c, { rx: 0.3 }) + circle(-2.3, -9.2, 5.4, P.yellow, { sw: 0.8 }) + circle(-2.3, -9.2, 3.2, c, { sw: 0.6 })
        + rect(-11, -18, 17.4, 2, dk(c, 0.15), { sw: 0 }) + text(-10.2, -16.5, 'SIDE A', { size: 1.3, anchor: 'start', fill: P.white, weight: 'bold' })
        + rect(-11, -18, 17.4, 17.6, 'none', { rx: 0.3 }) + ln(-10.2, -1.4, -6, -1.4, 0.5, undefined, 0.5);
    },
  },
  'record-player': {
    w: 26, h: 11, grip: [0, -3], label: 'record player',
    draw: o => {
      const c = col(o, P.wood);
      return poly([[-12.6, -3.6], [12.6, -3.6], [10.4, -10.6], [-10.4, -10.6]], lt(c, 0.15)) + rect(-12.6, -3.6, 25.2, 3, c) + ln(-12, -2.1, 12, -2.1, 0.5, undefined, 0.35)
        + rect(-11.4, -0.6, 2.4, 0.6, P.dark, { sw: 0.6 }) + rect(9, -0.6, 2.4, 0.6, P.dark, { sw: 0.6 })
        + ellipse(-2.4, -7.2, 7.6, 2.9, P.gray, { sw: 0.9 }) + ellipse(-2.4, -7.4, 7, 2.6, INK, { sw: 0.6 }) + ellipse(-2.4, -7.4, 5.2, 1.9, 'none', { sw: 0.3, stroke: P.gray })
        + ellipse(-2.4, -7.4, 2, 0.8, P.red, { sw: 0.4 }) + circle(-2.4, -7.6, 0.25, P.steel, { sw: 0.3 })
        + circle(8.6, -8.6, 1, P.steel, { sw: 0.7 }) + capsule([[8.6, -8.6], [7.8, -6.4], [3.4, -5.4]], 0.45, P.steel) + rect(2.6, -5.9, 1.2, 0.9, P.dark, { sw: 0.5 })
        + circle(9.2, -4.8, 0.6, P.dark, { sw: 0.5 }) + circle(10.8, -5.4, 0.45, P.dark, { sw: 0.5 }) + text(-10.6, -1.4, '33 45', { size: 1, anchor: 'start', fill: P.cream });
    },
  },
  cassette: {
    w: 7, h: 4.6, grip: [0, -2],
    draw: o => {
      const c = col(o, P.dark);
      return rect(-3.5, -4.4, 7, 4.4, c, { rx: 0.35 }) + rect(-3, -4, 6, 2.5, P.white, { sw: 0.5 }) + rect(-3, -4, 6, 0.6, P.orange, { sw: 0 })
        + ln(-2.6, -3, 2.6, -3, 0.35, P.blue) + rect(-1.8, -2.6, 3.6, 1.1, INK, { sw: 0.4, rx: 0.5 })
        + circle(-1.1, -2.05, 0.42, P.white, { sw: 0.35 }) + circle(1.1, -2.05, 0.42, P.white, { sw: 0.35 }) + rect(-0.5, -2.35, 1, 0.6, mix(P.wood, INK, 0.4), { sw: 0 })
        + poly([[-2.2, 0], [2.2, 0], [1.7, -1], [-1.7, -1]], dk(c, 0.2), { sw: 0.5 }) + circle(-1, -0.45, 0.2, INK, { sw: 0 }) + circle(1, -0.45, 0.2, INK, { sw: 0 });
    },
  },
  cd: {
    w: 9, h: 7.6, grip: [-1.5, -3.6], label: 'CD',
    draw: () => circle(1.2, -3.8, 3.6, P.steel, { sw: 0.9 }) + path('M1.2 -7.2A3.4 3.4 0 0 1 4.4 -4.8L1.2 -3.8Z', P.sky, { sw: 0, op: 0.8 }) + path('M1.2 -0.4A3.4 3.4 0 0 1 -2 -2.8L1.2 -3.8Z', P.pink, { sw: 0, op: 0.8 })
      + circle(1.2, -3.8, 1.2, P.white, { sw: 0.5 }) + circle(1.2, -3.8, 0.45, P.cream, { sw: 0.5 })
      + rect(-4.5, -7.4, 6.6, 7.4, mix(P.sky, P.white, 0.7), { rx: 0.2, op: 0.9 }) + rect(-4.5, -7.4, 0.9, 7.4, P.dark, { sw: 0.6 })
      + rect(-3.3, -6.8, 4.9, 4.9, P.plum, { sw: 0.6 }) + circle(-0.85, -4.35, 1.5, P.mustard, { sw: 0.5 }) + ln(-3, -1.2, 1.2, -1.2, 0.4) + ln(-3, -0.6, 0.2, -0.6, 0.4)
      + ln(-3.2, -6.6, -2.4, -2.4, 0.6, P.white, 0.6),
  },
  dvd: {
    w: 9, h: 12, grip: [0, -5], label: 'DVD',
    draw: o => {
      const c = col(o, P.navy);
      return circle(2.8, -8, 3.6, P.steel, { sw: 0.8 }) + circle(2.8, -8, 1.1, P.white, { sw: 0.5 })
        + rect(-4.2, -11.8, 8.2, 11.8, c, { rx: 0.5 }) + rect(-3.6, -11.2, 7, 10.6, INK, { sw: 0.6 })
        + circle(1.2, -7.4, 2, P.orange, { sw: 0 }) + poly([[-3.6, -3.4], [-1.4, -6.8], [0.6, -4.6], [2.2, -6], [3.4, -3.4]], P.dark, { sw: 0.6 })
        + rect(-3.6, -3.4, 7, 2.8, INK, { sw: 0 }) + text(0, -9.6, 'THE LONG NIGHT', { size: 0.9, fill: P.white, weight: 'bold' })
        + ln(-2.6, -2.4, 2.6, -2.4, 0.35, P.white) + ln(-2, -1.6, 2, -1.6, 0.35, P.white) + rect(-4.2, -11.8, 8.2, 11.8, 'none', { rx: 0.5 })
        + ln(-3.9, -11.2, -3.9, -0.6, 0.6, P.white, 0.4);
    },
  },
  magazine: {
    w: 12, h: 16, grip: [-2, -6],
    draw: o => {
      const c = col(o, P.red);
      return rect(-5.4, -15.6, 11, 15.6, P.white, { sw: 0.6 }) + rect(-6, -16, 11.2, 15.8, P.pink, { rx: 0.2 })
        + path('M-2.4 -0.2Q-2.4 -6 0.6 -6.6Q4 -6.6 4.2 -0.2Z', c, { sw: 0.8 }) + ellipse(0.6, -9, 2, 2.4, '#e6b790', { sw: 0.8 })
        + path('M-1.6 -9.4Q-1.8 -12.4 0.8 -12.2Q3 -12 2.8 -9.2Q2.4 -10.6 0.6 -10.8Q-0.8 -10.8 -1.6 -9.4Z', P.woodDark, { sw: 0.6 })
        + rect(-6, -16, 11.2, 3.6, c, { sw: 0 }) + text(-0.4, -13.1, 'WEEKLY', { size: 3, weight: 'bold', fill: P.white })
        + text(-5.4, -10.6, 'CITY', { size: 1.2, anchor: 'start', weight: 'bold' }) + text(-5.4, -9.4, 'SECRETS', { size: 1.2, anchor: 'start', weight: 'bold' })
        + lines(-5.4, -8.2, 2.6, 3, 0.6, 0.35) + circle(-4.2, -3.6, 1.2, P.yellow, { sw: 0.5 }) + text(-4.2, -3.3, 'NEW', { size: 0.8, weight: 'bold' })
        + rect(-6, -16, 11.2, 15.8, 'none', { rx: 0.2 }) + ln(-5.6, -15.4, -5.6, -0.6, 0.4, P.white, 0.6);
    },
  },
  'comic-book': {
    w: 10, h: 15, grip: [0, -5], label: 'comic book',
    draw: () => rect(-5, -15, 10, 15, P.white, { rx: 0.2 }) + rect(-5, -15, 10, 2.6, P.yellow, { sw: 0.6 }) + text(-0.6, -12.9, 'AMAZING', { size: 1.8, weight: 'bold', fill: P.red })
      + rect(3, -14.7, 1.7, 2, P.white, { sw: 0.4 }) + text(3.85, -13.2, '25¢', { size: 0.7 })
      + rect(-4.4, -11.8, 8.8, 6.4, P.sky, { sw: 0.7 }) + star(-0.4, -8.6, 3, P.orange, { sw: 0.7 }, 9, 0.6) + text(-0.4, -7.9, 'POW!', { size: 1.8, weight: 'bold', fill: P.red })
      + rect(-4.4, -4.8, 4.2, 4.2, P.mustard, { sw: 0.7 }) + rect(0.2, -4.8, 4.2, 4.2, P.green, { sw: 0.7 })
      + path('M-3.6 -3.8H-1Q-0.6 -3.8 -0.6 -3.4V-2.4Q-0.6 -2 -1 -2H-2.2L-2.8 -1.4V-2H-3.6Q-4 -2 -4 -2.4V-3.4Q-4 -3.8 -3.6 -3.8Z', P.white, { sw: 0.4 })
      + path('M1 -0.6L2.2 -3.6L3.6 -0.6Z', P.dark, { sw: 0.5 }) + circle(2.2, -3.8, 0.6, P.dark, { sw: 0.5 }),
  },
  'library-book': {
    w: 11, h: 15, grip: [0, -5], label: 'library book',
    draw: o => {
      const c = col(o, P.teal);
      return rect(-4.2, -14.2, 9, 13.8, P.cream, { sw: 0.8 }) + rect(-5.2, -14.8, 9.6, 14.8, c, { rx: 0.3 })
        + rect(-5.2, -14.8, 2, 14.8, dk(c, 0.25), { sw: 0.8 }) + rect(-5.1, -3.8, 1.8, 2.6, P.white, { sw: 0.5 })
        + text(-4.2, -2.9, '813', { size: 0.6 }) + text(-4.2, -2.1, 'HAR', { size: 0.6 }) + ln(-5.1, -3.2, -3.3, -3.2, 0.3)
        + rect(-1.6, -12.8, 4.8, 3.4, P.cream, { sw: 0.6 }) + ln(-1, -11.6, 2.6, -11.6, 0.7) + ln(-0.6, -10.4, 2.2, -10.4, 0.45)
        + circle(0.8, -6, 1.8, P.mustard, { sw: 0.6 }) + path('M-0.4 -6Q0.8 -7.6 2 -6Q0.8 -4.4 -0.4 -6Z', c, { sw: 0.4 })
        + rect(-2.4, -2.6, 3.8, 1.5, P.white, { sw: 0.4 }) + rep(9, i => ln(-2.1 + i * 0.4, -2.4, -2.1 + i * 0.4, -1.4, i % 3 ? 0.25 : 0.45))
        + path('M2.4 -14.4L3.8 -14.4L3.8 -0.4', 'none', { sw: 1, stroke: P.white, op: 0.55 }) + rect(-5.2, -14.8, 9.6, 14.8, 'none', { rx: 0.3 });
    },
  },
  crossword: {
    w: 13, h: 11, grip: [-3, -4],
    draw: () => {
      const np = mix(P.white, P.gray, 0.25), N = 7, cs = 1.05, x0 = -1.2, y0 = -9.6;
      const blk = new Set(['0,3', '1,1', '1,5', '2,3', '3,0', '3,6', '4,3', '5,1', '5,5', '6,3']);
      const lets = { '0,0': 'C', '0,1': 'A', '0,2': 'T', '2,0': 'O', '1,0': 'A', '4,0': 'E', '6,0': 'S', '0,4': 'R', '0,5': 'E', '0,6': 'D' };
      let s = rect(-6.4, -10.6, 12.8, 10.6, np, { rx: 0.2 }) + text(-3.8, -9.2, 'PUZZLES', { size: 1.3, weight: 'bold' })
        + lines(-6, -8.2, 4, 9, 0.85, 0.35);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const k = `${j},${i}`, x = x0 + i * cs, y = y0 + j * cs;
        s += rect(n(x), n(y), cs, cs, blk.has(k) ? INK : P.white, { sw: 0.3 }) + (lets[k] ? text(n(x + cs / 2), n(y + cs * 0.82), lets[k], { size: 0.85, fill: P.blue }) : '');
      }
      return s + rect(x0, y0, N * cs, N * cs, 'none', { sw: 0.6 })
        + rot(-35, 4, -2, rect(3.6, -6, 0.9, 6.4, P.yellow, { sw: 0.7 }) + poly([[3.6, 0.4], [4.5, 0.4], [4.05, 1.8]], P.sand, { sw: 0.6 }) + rect(3.6, -6.9, 0.9, 0.9, P.rose, { sw: 0.6 }));
    },
  },
  'sudoku-book': {
    w: 9, h: 12, grip: [0, -4], label: 'sudoku book',
    draw: o => {
      const c = col(o, P.green);
      let s = rect(-4.5, -12, 9, 12, c, { rx: 0.3 }) + text(0, -9.8, 'SUDOKU', { size: 2.1, weight: 'bold', fill: P.white }) + text(0, -8.6, '300 PUZZLES', { size: 0.8, fill: P.white })
        + rect(-3.3, -7.8, 6.6, 6.6, P.white, { sw: 0.7 });
      for (let r = 0; r < 9; r++) for (let q = 0; q < 9; q++) if ((r * 7 + q * 3) % 5 === 0) s += text(n(-3.3 + q * 0.733 + 0.37), n(-7.8 + r * 0.733 + 0.6), String((r * 3 + Math.floor(r / 3) + q) % 9 + 1), { size: 0.6 });
      return s + rep(8, i => ln(-3.3 + (i + 1) * 0.733, -7.8, -3.3 + (i + 1) * 0.733, -1.2, (i + 1) % 3 ? 0.25 : 0.6)) + rep(8, i => ln(-3.3, -7.8 + (i + 1) * 0.733, 3.3, -7.8 + (i + 1) * 0.733, (i + 1) % 3 ? 0.25 : 0.6))
        + rect(-4.5, -12, 9, 12, 'none', { rx: 0.3 }) + ln(-4.1, -11.6, -4.1, -0.4, 0.5, P.white, 0.5);
    },
  },
  // ---- toys -------------------------------------------------------------
  'teddy-bear': {
    w: 13, h: 17, grip: [0, -9], label: 'teddy bear',
    draw: o => {
      const c = col(o, mix(P.wood, P.mustard, 0.35)), m = lt(c, 0.5);
      return ellipse(-4.6, -1.8, 2.6, 1.9, c) + ellipse(4.6, -1.8, 2.6, 1.9, c) + ellipse(-5.4, -1.9, 1.2, 1.2, m, { sw: 0.6 }) + ellipse(5.4, -1.9, 1.2, 1.2, m, { sw: 0.6 })
        + ellipse(0, -5.6, 4.6, 5, c) + ellipse(0, -5, 2.8, 3.2, m, { sw: 0 })
        + rot(25, -4.6, -8, ellipse(-5, -6.4, 1.6, 3, c)) + rot(-25, 4.6, -8, ellipse(5, -6.4, 1.6, 3, c))
        + circle(-3.6, -15, 1.6, c) + circle(3.6, -15, 1.6, c) + circle(-3.6, -15, 0.8, m, { sw: 0 }) + circle(3.6, -15, 0.8, m, { sw: 0 })
        + circle(0, -12, 4.2, c) + ellipse(0, -10.6, 1.9, 1.4, m, { sw: 0.7 }) + ellipse(0, -11.3, 0.7, 0.5, INK, { sw: 0 })
        + path('M0 -10.8V-10.1M-0.7 -9.8Q0 -9.4 0 -10.1Q0 -9.4 0.7 -9.8', 'none', { sw: 0.5 }) + circle(-1.6, -12.9, 0.45, INK, { sw: 0 }) + circle(1.6, -12.9, 0.45, INK, { sw: 0 })
        + path('M-2.6 -8.2L0 -7.4L2.6 -8.2L2.4 -6.6L0 -7.4L-2.4 -6.6Z', P.red, { sw: 0.6 }) + circle(0, -7.4, 0.6, P.red, { sw: 0.6 });
    },
  },
  doll: {
    w: 8, h: 18, grip: [0, -9],
    draw: o => {
      const c = col(o, P.rose), sk = '#e6b790', hr = P.woodDark;
      return capsule([[-1.1, -6], [-1.2, -1.2]], 1.2, sk) + capsule([[1.1, -6], [1.2, -1.2]], 1.2, sk) + rect(-2.2, -1.2, 2, 1.2, INK, { rx: 0.5, sw: 0.6 }) + rect(0.2, -1.2, 2, 1.2, INK, { rx: 0.5, sw: 0.6 })
        + capsule([[-2.4, -11.2], [-3.6, -7]], 0.9, sk) + capsule([[2.4, -11.2], [3.6, -7]], 0.9, sk)
        + path('M-1.8 -11.8L1.8 -11.8L4 -5.4Q0 -4.6 -4 -5.4Z', c) + path('M-4 -5.4Q0 -4.6 4 -5.4', 'none', { sw: 0.6, stroke: P.white }) + rect(-1.8, -11.8, 3.6, 1.4, P.white, { sw: 0.6 })
        + capsule([[-2.6, -14.6], [-3.2, -11.6]], 0.9, hr) + capsule([[2.6, -14.6], [3.2, -11.6]], 0.9, hr) + circle(-3.2, -11.4, 0.45, P.red, { sw: 0.4 }) + circle(3.2, -11.4, 0.45, P.red, { sw: 0.4 })
        + circle(0, -14.6, 2.7, sk) + path('M-2.7 -14.6Q-2.8 -17.6 0 -17.5Q2.8 -17.6 2.7 -14.6Q1.6 -16.4 0 -16.2Q-1.6 -16.4 -2.7 -14.6Z', hr, { sw: 0.8 })
        + circle(-0.9, -14.5, 0.35, INK, { sw: 0 }) + circle(0.9, -14.5, 0.35, INK, { sw: 0 }) + path('M-0.6 -13.3Q0 -12.9 0.6 -13.3', 'none', { sw: 0.45 })
        + circle(-1.5, -13.5, 0.4, P.rose, { sw: 0, op: 0.8 }) + circle(1.5, -13.5, 0.4, P.rose, { sw: 0, op: 0.8 });
    },
  },
  'action-figure': {
    w: 8, h: 12.6, grip: [0, -4], label: 'action figure',
    draw: o => {
      const c = col(o, P.blue), sk = '#cf9a6c';
      return rect(-4, -12, 8, 12, P.red, { rx: 0.4 }) + circle(0, -11.1, 0.5, P.cream, { sw: 0.5 }) + text(0, -9.4, 'HERO', { size: 1.6, weight: 'bold', fill: P.yellow })
        + rect(-3.2, -8.8, 6.4, 8.2, lt(P.sky, 0.5), { rx: 1, op: 0.85 })
        + capsule([[-0.6, -4.2], [-1.2, -1.6]], 0.8, P.dark) + capsule([[0.6, -4.2], [1.2, -1.6]], 0.8, P.dark)
        + capsule([[-1.2, -6.6], [-2.2, -4.6]], 0.7, sk) + capsule([[1.2, -6.6], [2.2, -7.8]], 0.7, sk)
        + path('M-1.3 -6.8L1.3 -6.8L0.9 -4.2L-0.9 -4.2Z', c, { sw: 0.6 }) + path('M-1.2 -6.8L-1.8 -3.4L-0.8 -4.2Z', P.red, { sw: 0.4 })
        + circle(0, -7.6, 0.8, sk, { sw: 0.6 }) + path('M-0.8 -7.8Q0 -8.8 0.8 -7.8', P.dark, { sw: 0.4 })
        + ln(-2.6, -8.2, -2.2, -1.6, 0.5, P.white, 0.8) + rect(-3.2, -8.8, 6.4, 8.2, 'none', { rx: 1, sw: 0.6 })
        + star(2.6, -1.2, 0.8, P.yellow, { sw: 0.4 });
    },
  },
  'toy-car': {
    w: 6.6, h: 3.2, grip: [0, -1.6], label: 'toy car',
    draw: o => {
      const c = col(o, P.red);
      return path('M-3.2 -0.8L-3.2 -1.8Q-3 -2.2 -2 -2.3L-1.2 -3.1Q-0.8 -3.3 0.6 -3.3Q1.4 -3.3 1.9 -2.4L2.9 -2.2Q3.3 -2 3.3 -1.4L3.3 -0.8Z', c, { sw: 0.7 })
        + path('M-1 -2.4L-0.7 -2.95L0.3 -2.95L0.3 -2.4ZM0.7 -2.4L0.7 -2.95Q1.3 -2.95 1.5 -2.4Z', P.sky, { sw: 0.4 })
        + ln(-2.8, -1.6, 2.8, -1.6, 0.4, P.white, 0.8) + circle(-1.9, -0.75, 0.75, INK, { sw: 0 }) + circle(1.9, -0.75, 0.75, INK, { sw: 0 })
        + circle(-1.9, -0.75, 0.3, P.steel, { sw: 0 }) + circle(1.9, -0.75, 0.3, P.steel, { sw: 0 }) + text(0, -1.25, '7', { size: 0.7, fill: P.white, weight: 'bold' });
    },
  },
  'toy-truck': {
    w: 17, h: 9.4, grip: [-3, -6], label: 'toy truck',
    draw: o => {
      const c = col(o, P.yellow);
      return poly([[-8.2, -3], [3, -3], [4.6, -8.6], [-7, -9.2]], c) + rep(3, i => ln(-6 + i * 3.2, -8.6, -5.6 + i * 3, -3.4, 0.5, undefined, 0.4))
        + rect(-8.4, -3.6, 17, 1.8, P.red) + path('M3.6 -3.6L3.6 -7.6L6.4 -7.6L8.4 -5L8.4 -3.6Z', P.red) + path('M4.4 -4.8L4.4 -6.8L6 -6.8L7.4 -4.8Z', P.sky, { sw: 0.6 })
        + rect(7.8, -3.4, 0.8, 0.8, P.yellow, { sw: 0.4 })
        + [-5.6, -2.6, 5.4].map(x => circle(x, -1.8, 1.8, INK, { sw: 0.6 }) + circle(x, -1.8, 0.9, P.white, { sw: 0.5 }) + circle(x, -1.8, 0.3, P.red, { sw: 0 })).join('');
    },
  },
  'building-blocks': {
    w: 10, h: 9.4, grip: [0, -3], label: 'building blocks',
    draw: () => {
      const blk = (x, y, s, c, ch, d = 0) => rot(d, x, y - s / 2, poly([[x - s / 2, y - s], [x - s / 2 + s * 0.3, y - s * 1.25], [x + s / 2 + s * 0.3, y - s * 1.25], [x + s / 2, y - s]], lt(c, 0.35), { sw: 0.7 })
        + poly([[x + s / 2, y - s], [x + s / 2 + s * 0.3, y - s * 1.25], [x + s / 2 + s * 0.3, y - s * 0.25], [x + s / 2, y]], dk(c, 0.2), { sw: 0.7 })
        + rect(x - s / 2, y - s, s, s, mix(P.sand, P.white, 0.4), { sw: 0.8 }) + rect(n(x - s / 2 + 0.4), n(y - s + 0.4), n(s - 0.8), n(s - 0.8), 'none', { sw: 0.6, stroke: c })
        + text(x, n(y - s * 0.22), ch, { size: n(s * 0.7), weight: 'bold', fill: c }));
      return blk(-2.6, 0, 3.4, P.red, 'A') + blk(1.3, 0, 3.4, P.blue, 'B') + blk(-0.8, -4.25, 3.4, P.green, 'C', -6) + blk(4.6, 0, 2.6, P.mustard, '3', 8);
    },
  },
  'rubber-ball': {
    w: 9, h: 9, grip: [0, -4.5], label: 'rubber ball',
    draw: o => {
      const c = col(o, P.red);
      return circle(0, -4.5, 4.5, c) + rep(22, i => { const a = i * 2.4, r = 1 + (i * 0.17) % 3.2; return circle(n(Math.cos(a) * r), n(-4.5 + Math.sin(a) * r), 0.16, dk(c, 0.3), { sw: 0 }); })
        + path('M-4.4 -3.6Q0 -2 4.4 -3.6', 'none', { sw: 0.5, op: 0.5 }) + path('M-2.8 -7.2Q-1.6 -8.4 0 -8.5', 'none', { sw: 0.9, stroke: P.white, op: 0.55 });
    },
  },
  'beach-ball': {
    w: 14, h: 14, grip: [0, -7], label: 'beach ball',
    draw: () => {
      const cs = [P.red, P.white, P.blue, P.yellow, P.green, P.white];
      return circle(0, -7, 7, P.white) + cs.map((c, i) => {
        const a0 = -90 + i * 60, a1 = a0 + 60, p0 = arc(0, -7, 7, 7, a0, a1, 6);
        return path(`M0 -12.2Q${n(7 * 0.55 * Math.cos((a0 + 30) * Math.PI / 180))} ${n(-7 + 7 * 0.55 * Math.sin((a0 + 30) * Math.PI / 180))} ${p0[0].join(' ')}L${p0.slice(1).map(p => p.join(' ')).join('L')}Q${n(7 * 0.55 * Math.cos((a0 + 30) * Math.PI / 180))} ${n(-7 + 7 * 0.55 * Math.sin((a0 + 30) * Math.PI / 180))} 0 -12.2Z`, c, { sw: 0.6 });
      }).join('') + ellipse(0, -12.2, 1.6, 0.8, P.white, { sw: 0.7 }) + circle(0, -7, 7, 'none') + path('M-4.6 -10.6Q-3 -12.4 -1 -12.8', 'none', { sw: 0.9, stroke: P.white, op: 0.6 });
    },
  },
  'bubble-wand': {
    w: 10, h: 14, grip: [-2, -3], label: 'bubbles',
    draw: o => {
      const c = col(o, P.pink);
      return poly([[-4, 0], [0, 0], [0.2, -6.4], [-4.2, -6.4]], lt(P.sky, 0.4), { sw: 0.8 }) + poly([[-3.9, -0.4], [-0.1, -0.4], [0.05, -4], [-4.05, -4]], lt(c, 0.4), { sw: 0, op: 0.8 })
        + rect(-3.6, -5.4, 3.2, 1.6, P.white, { sw: 0.5 }) + text(-2, -4.2, 'BUBBLES', { size: 0.65, weight: 'bold', fill: P.blue }) + rect(-3.7, -7.6, 3.4, 1.3, c, { rx: 0.3, sw: 0.8 })
        + capsule([[-0.6, -7], [2.6, -10.2]], 0.35, c) + circle(3.3, -11, 1.1, 'none', { sw: 1.6, stroke: INK }) + circle(3.3, -11, 1.1, 'none', { sw: 0.6, stroke: c })
        + circle(5.6, -12.3, 1.5, lt(P.sky, 0.6), { sw: 0.5, op: 0.8 }) + circle(3.4, -13.4, 0.8, lt(P.sky, 0.6), { sw: 0.5, op: 0.8 }) + circle(6.4, -9.6, 0.7, lt(P.sky, 0.6), { sw: 0.5, op: 0.8 })
        + path('M5 -13.1Q5.4 -13.5 5.9 -13.4', 'none', { sw: 0.5, stroke: P.white });
    },
  },
  'yo-yo': {
    w: 4.4, h: 11, grip: [0, -10.6], label: 'yo-yo',
    draw: o => {
      const c = col(o, P.red);
      return circle(0, -10.6, 0.5, 'none', { sw: 0.5 }) + ln(0, -10.1, 0, -4, 0.4) + circle(0, -2.2, 2.2, c) + circle(0, -2.2, 1.3, lt(c, 0.4), { sw: 0.6 })
        + circle(0, -2.2, 0.4, P.white, { sw: 0.4 }) + path('M-1.6 -3.4Q-0.9 -4.1 0 -4.2', 'none', { sw: 0.5, stroke: P.white, op: 0.7 });
    },
  },
  'stuffed-bunny': {
    w: 10, h: 18, grip: [0, -8], label: 'stuffed bunny',
    draw: o => {
      const c = col(o, mix(P.white, P.gray, 0.3)), m = P.pink;
      return rot(-12, -1.6, -12, ellipse(-1.6, -15, 1.4, 3.6, c) + ellipse(-1.6, -15, 0.6, 2.6, m, { sw: 0 }))
        + rot(28, 1.8, -12, ellipse(1.8, -15, 1.4, 3.6, c) + ellipse(1.8, -15, 0.6, 2.6, m, { sw: 0 }))
        + ellipse(-3.2, -1.2, 2.2, 1.3, c) + ellipse(3.2, -1.2, 2.2, 1.3, c) + ellipse(0, -4.4, 3.6, 4.2, c) + ellipse(0, -4, 2, 2.6, lt(c, 0.6), { sw: 0 })
        + ellipse(-3.4, -5.4, 1.1, 2.2, c) + ellipse(3.4, -5.4, 1.1, 2.2, c)
        + circle(0, -10, 3.2, c) + circle(-1.2, -10.4, 0.4, INK, { sw: 0 }) + circle(1.2, -10.4, 0.4, INK, { sw: 0 })
        + path('M-0.45 -9.3L0.45 -9.3L0 -8.8Z', m, { sw: 0.4 }) + path('M0 -8.8V-8.4M-0.6 -8.1Q0 -7.8 0 -8.4Q0 -7.8 0.6 -8.1', 'none', { sw: 0.4 })
        + ln(-1.6, -9, -3, -9.2, 0.3) + ln(1.6, -9, 3, -9.2, 0.3) + path('M-2 -7.2Q0 -6.2 2 -7.2', 'none', { sw: 1, stroke: P.sky });
    },
  },
  'toy-train': {
    w: 20, h: 8.4, grip: [-4, -5], label: 'toy train',
    draw: o => {
      const c = col(o, P.red);
      return rect(-10, -0.8, 20, 0.8, P.wood, { sw: 0.6 }) + rep(9, i => rect(-9.4 + i * 2.2, -1.2, 1.2, 0.5, P.woodDark, { sw: 0 }))
        + rect(-9.2, -5.6, 7, 4, P.blue) + rect(-8.6, -6.8, 5.8, 1.2, P.yellow, { sw: 0.6 }) + circle(-7.6, -7.6, 0.6, P.red, { sw: 0.5 }) + circle(-5.6, -7.8, 0.6, P.green, { sw: 0.5 }) + circle(-3.8, -7.5, 0.6, P.yellow, { sw: 0.5 })
        + ln(-2.2, -3, -0.8, -3, 0.7)
        + rect(-0.8, -4.6, 6, 3, c) + rect(4.6, -8, 5, 6.4, c) + rect(5.4, -7.2, 3.4, 2.6, P.sky, { sw: 0.6 }) + rect(4.2, -8.6, 5.8, 0.8, P.dark, { sw: 0.6 })
        + rect(0.8, -7.4, 1.6, 2.8, P.dark, { sw: 0.7 }) + rect(0.4, -8, 2.4, 0.8, P.dark, { sw: 0.6 }) + circle(-0.6, -3.2, 0.5, P.yellow, { sw: 0.4 })
        + [-7.8, -3.6, 0.8, 3.6, 7.4].map(x => circle(x, -1.3, 1.1, INK, { sw: 0 }) + circle(x, -1.3, 0.4, P.gray, { sw: 0 })).join('');
    },
  },
  'play-kitchen': {
    w: 30, h: 34, grip: [-13, -20], ground: true, label: 'play kitchen',
    draw: o => {
      const c = col(o, P.white), acc = P.sky;
      return rect(-14, -34, 28, 12, lt(acc, 0.3)) + rep(3, i => ln(-14, -30 + i * 3, 14, -30 + i * 3, 0.4, undefined, 0.4)) + rect(-11, -32, 7, 4, P.yellow, { sw: 0.6 })
        + capsule([[-7.5, -32], [-7.5, -34.6], [-6.6, -36]], 0.6, P.steel) + rect(-2, -33, 4, 4.4, P.white, { sw: 0.6 }) + circle(0, -30.8, 1.6, P.white, { sw: 0.5 }) + ln(0, -30.8, 0, -32, 0.4) + ln(0, -30.8, 0.9, -30.8, 0.4)
        + rect(-14, -22, 28, 22, c) + rect(-14.6, -23, 29.2, 1.6, P.wood, { rx: 0.5 })
        + rect(-12.4, -22, 10, 1.4, P.steel, { sw: 0.6 }) + ellipse(-7.4, -22.4, 3.4, 0.6, lt(P.sky, 0.4), { sw: 0.6 })
        + ellipse(4.4, -22.4, 2.4, 0.6, INK, { sw: 0.5 }) + ellipse(9.6, -22.4, 2.4, 0.6, INK, { sw: 0.5 }) + ellipse(4.4, -22.4, 1.4, 0.35, P.red, { sw: 0 }) + ellipse(9.6, -22.4, 1.4, 0.35, P.red, { sw: 0 })
        + rect(1.6, -19.8, 10.8, 1.4, P.dark, { sw: 0 }) + [3.4, 7, 10.6].map(x => circle(x, -19.1, 0.55, P.white, { sw: 0.4 })).join('')
        + rect(1.6, -17.4, 10.8, 13.4, acc, { rx: 0.6 }) + rect(3.2, -15.4, 7.6, 7, INK, { rx: 0.6, sw: 0.7 }) + rect(3.6, -10.6, 6.8, 0.4, P.steel, { sw: 0 }) + capsule([[3.4, -16.4], [10.6, -16.4]], 0.6, P.steel)
        + rect(-12.4, -19.8, 12, 15.8, acc, { rx: 0.6 }) + capsule([[-2.4, -16], [-2.4, -9]], 0.6, P.steel) + rect(-12.4, -12, 12, 0.4, dk(acc, 0.2), { sw: 0 })
        + rect(-14, -3, 28, 3, P.wood) + ln(-13, -1.5, 13, -1.5, 0.4, undefined, 0.4);
    },
  },
  balloon: {
    w: 9, h: 41, grip: [0, -4],
    draw: o => {
      const c = col(o, P.red);
      return path('M0 0Q1.6 -7 -0.8 -14Q-2.6 -22 0 -30.2', 'none', { sw: 0.5 })
        + mv(0, -9, poly([[-0.7, -21.2], [0.7, -21.2], [0, -22.4]], c, { sw: 0.6 })
          + path('M0 -22Q-4.6 -23.6 -4.4 -27.6Q-4.2 -32 0 -32Q4.2 -32 4.4 -27.6Q4.6 -23.6 0 -22Z', c)
          + path('M-2.6 -29.4Q-2 -30.8 -0.6 -31', 'none', { sw: 1, stroke: P.white, op: 0.6 }));
    },
  },
  'balloon-bunch': {
    w: 18, h: 44, grip: [0, -4], label: 'balloon bunch',
    draw: o => {
      const cs = [P.yellow, P.blue, P.red, P.green, P.orange, P.pink];
      const bl = [[-5.4, -35.6, 0], [5, -36.4, 1], [0, -39.6, 2], [-3, -30.6, 3], [3.4, -30.4, 4], [-0.4, -34, 5]];
      return bl.map(([x, y]) => path(`M0 -1Q${n(x * 0.2)} -10 ${n(x)} ${n(y + 4.6)}`, 'none', { sw: 0.45 })).join('') + rect(-0.6, -1.6, 1.2, 1.6, P.white, { sw: 0.5 })
        + bl.map(([x, y, i]) => poly(at([[-0.6, 4.6], [0.6, 4.6], [0, 3.8]], x, y), cs[i], { sw: 0.5 })
          + path(`M${n(x)} ${n(y + 4)}Q${n(x - 3.9)} ${n(y + 2.6)} ${n(x - 3.7)} ${n(y - 0.6)}Q${n(x - 3.6)} ${n(y - 4.2)} ${n(x)} ${n(y - 4.2)}Q${n(x + 3.6)} ${n(y - 4.2)} ${n(x + 3.7)} ${n(y - 0.6)}Q${n(x + 3.9)} ${n(y + 2.6)} ${n(x)} ${n(y + 4)}Z`, cs[i], { sw: 0.9 })
          + path(`M${n(x - 2.2)} ${n(y - 1.6)}Q${n(x - 1.6)} ${n(y - 3)} ${n(x - 0.4)} ${n(y - 3.2)}`, 'none', { sw: 0.8, stroke: P.white, op: 0.6 })).join('');
    },
  },
  kite: {
    w: 14, h: 30, grip: [0, -2],
    draw: o => {
      const c = col(o, P.red);
      return path('M0 0Q-3 -10 0 -16', 'none', { sw: 0.4 }) + path('M0 -16Q2 -12 -1 -9Q-3 -6 -1 -3', 'none', { sw: 0.4 })
        + [[0.6, -12.6], [-1.6, -7.6], [-1.4, -4.2]].map(([x, y], i) => rot(i * 40, x, y, poly(at([[-0.8, -0.5], [0, 0], [-0.8, 0.5], [0.8, -0.5], [0, 0], [0.8, 0.5]], x, y), i % 2 ? P.yellow : P.blue, { sw: 0.4 }))).join('')
        + poly([[0, -30], [6.4, -22.4], [0, -16], [-6.4, -22.4]], c) + poly([[0, -30], [6.4, -22.4], [0, -22.4]], P.yellow, { sw: 0 }) + poly([[0, -16], [-6.4, -22.4], [0, -22.4]], P.yellow, { sw: 0 })
        + poly([[0, -30], [6.4, -22.4], [0, -16], [-6.4, -22.4]], 'none') + ln(0, -30, 0, -16, 0.6) + ln(-6.4, -22.4, 6.4, -22.4, 0.6);
    },
  },
  // ---- music ------------------------------------------------------------
  'acoustic-guitar': {
    w: 23, h: 58, grip: [0, -44], label: 'acoustic guitar',
    draw: o => {
      const c = col(o, mix(P.mustard, P.wood, 0.35));
      return rect(-1.3, -50, 2.6, 22, P.woodDark, { sw: 1 }) + rep(8, i => ln(-1.3, -48 + i * 2.5 + i * i * 0.04, 1.3, -48 + i * 2.5 + i * i * 0.04, 0.4, P.steel))
        + path('M-1.5 -50L-2.2 -57.2Q0 -58 2.2 -57.2L1.5 -50Z', P.woodDark) + pegs(-2, -51.6, 3, 2, -1) + pegs(2, -51.6, 3, 2, 1)
        + path(symPath(ACOUSTIC, 1.03, 1.15), c, { sw: 1.4 }) + path(symPath(ACOUSTIC, 0.96, 1.09, 0, -0.7), 'none', { sw: 0.4, op: 0.5 })
        + path('M2.8 -16.4Q7.4 -14.4 7 -19Q6.4 -22.6 3.6 -23Z', dk(c, 0.35), { sw: 0.6 })
        + circle(0, -20, 3.6, 'none', { sw: 0.9, stroke: P.woodDark }) + circle(0, -20, 3, INK, { sw: 0.6 })
        + rect(-1.3, -28.8, 2.6, 5, P.woodDark, { sw: 0 }) + rect(-3.8, -8.8, 7.6, 1.5, P.woodDark, { rx: 0.5, sw: 0.8 })
        + rep(6, i => ln(-1 + i * 0.4, -49.8, -1.2 + i * 0.48, -8, 0.25, P.white, 0.9));
    },
  },
  'electric-guitar': {
    w: 20, h: 56, grip: [0, -40], label: 'electric guitar',
    draw: o => {
      const c = col(o, P.red);
      return rect(-1.2, -49, 2.4, 29, mix(P.wood, P.sand, 0.4), { sw: 1 }) + rep(10, i => ln(-1.2, -47 + i * 2.6, 1.2, -47 + i * 2.6, 0.4, P.steel))
        + rep(4, i => circle(0, -41.8 + i * 5.2, 0.3, P.white, { sw: 0 }))
        + path('M-1.3 -49L-2 -51L-1.6 -56.4Q0.6 -56.8 2.6 -55.6L3.2 -54L1.3 -49Z', mix(P.wood, P.sand, 0.4)) + pegs(2, -50.4, 6, 0.95, 1, P.steel).replace(/<line[^>]*>/g, '')
        + path('M0 0C-6 0 -9.6 -2 -9.4 -6.6C-9.2 -10.6 -6 -11 -6.4 -14.2C-6.8 -17 -8.8 -18.6 -8.6 -22C-8.4 -24.6 -6.8 -25.4 -5.6 -24.2C-4.6 -23 -4.4 -21.2 -2.6 -20.6L2.6 -20.6C4.6 -21.4 5.6 -26.6 7.4 -27.2C8.6 -27.6 8.6 -24.6 7.4 -21C6.4 -18 6.2 -15.6 7.6 -13C9.6 -9.6 9.8 -5 7.4 -2.6C5.6 -0.6 3.2 0 0 0Z', c, { sw: 1.4 })
        + path('M-1.6 -20.6L-5 -18Q-6.6 -12 -4.4 -8.4Q-1.6 -4.6 3.6 -5.6Q5 -8.6 2 -10.4L1.6 -20.6Z', P.white, { sw: 0.7 })
        + rect(-2, -18.6, 4, 1.6, INK, { rx: 0.3, sw: 0.5 }) + rect(-2, -13.6, 4, 1.6, INK, { rx: 0.3, sw: 0.5 }) + rect(-2.2, -7.6, 4.4, 1.2, P.steel, { sw: 0.6 })
        + circle(4.6, -8.4, 0.8, P.dark, { sw: 0.5 }) + circle(5.8, -5.8, 0.8, P.dark, { sw: 0.5 }) + circle(3.4, -3.8, 0.8, P.dark, { sw: 0.5 })
        + ln(-2.6, -12, -5.4, -14.6, 0.6, P.steel)
        + rep(6, i => ln(-0.8 + i * 0.32, -48.8, -1.2 + i * 0.48, -6.8, 0.25, P.white, 0.9));
    },
  },
  'bass-guitar': {
    w: 20, h: 64, grip: [0, -46], label: 'bass guitar',
    draw: o => {
      const c = col(o, P.navy);
      return rect(-1.3, -57, 2.6, 36, P.woodDark, { sw: 1 }) + rep(12, i => ln(-1.3, -55 + i * 2.8, 1.3, -55 + i * 2.8, 0.4, P.steel))
        + path('M-1.4 -57L-1.6 -64L2.6 -63.4L3.4 -58.6L1.4 -57Z', P.woodDark) + rep(4, i => ln(2.4, -58.6 - i * 1.3, 4, -58.6 - i * 1.3, 0.6) + rect(3.8, -59.2 - i * 1.3, 1.4, 1.2, P.steel, { sw: 0.5, rx: 0.2 }))
        + path('M0 0C-6.4 0 -9.6 -3 -9 -8C-8.4 -12 -5.8 -12.6 -6.2 -16C-6.6 -19 -8.6 -21 -7.6 -24.6C-6.8 -27 -5 -25.4 -4.4 -23.6C-3.8 -22 -2.6 -21.6 -1.6 -21.6L2 -21.6C4.6 -22.6 5.8 -30 8.2 -30C9.4 -29.6 8.4 -25.6 7.6 -22.6C6.6 -18.6 6.4 -15.6 7.8 -12.6C9.6 -8 8.6 -2.6 5.4 -1C3.8 -0.2 2 0 0 0Z', c, { sw: 1.4 })
        + path('M-1.6 -21.6L-4.6 -19Q-5.6 -12 -3.4 -9Q0 -6 4.2 -8L1.8 -21.6Z', P.white, { sw: 0.7 })
        + rect(-2.2, -16.4, 4.4, 2.2, INK, { rx: 0.4, sw: 0.5 }) + rect(-2.6, -6.6, 5.2, 1.6, P.steel, { sw: 0.6 })
        + circle(4.8, -6, 0.8, P.dark, { sw: 0.5 }) + circle(5.4, -3.6, 0.8, P.dark, { sw: 0.5 })
        + rep(4, i => ln(-0.7 + i * 0.46, -56.8, -1.2 + i * 0.8, -5.8, 0.35, P.white, 0.9));
    },
  },
  'music-keyboard': {
    w: 56, h: 9, grip: [0, -4], label: 'keyboard',
    draw: o => {
      const c = col(o, P.dark), K0 = -24, kw = 48 / 36;
      return rect(-27.6, -8.6, 55.2, 8.6, c, { rx: 1 }) + rect(-25.6, -8, 51, 2.4, dk(c, 0.2), { sw: 0 })
        + rect(-25, -7.6, 8, 1.6, P.sage, { sw: 0.5 }) + text(-21, -6.4, 'PIANO 01', { size: 1.1 })
        + rep(6, i => circle(-14 + i * 2.2, -6.8, 0.6, P.gray, { sw: 0.4 })) + rep(10, i => rect(4 + i * 1.6, -7.4, 1.1, 0.8, i % 3 ? P.gray : P.red, { sw: 0.3 }))
        + rect(K0, -5.4, 48, 4.6, P.white, { sw: 0.8 }) + rep(35, i => ln(K0 + (i + 1) * kw, -5.4, K0 + (i + 1) * kw, -0.8, 0.35))
        + rep(36, i => ([0, 1, 3, 4, 5].includes(i % 7) && i < 35 ? rect(n(K0 + (i + 1) * kw - kw * 0.3), -5.4, n(kw * 0.6), 2.8, INK, { sw: 0 }) : ''))
        + rect(-27.6, -0.8, 55.2, 0.8, c, { sw: 0 }) + rect(-27.6, -8.6, 55.2, 8.6, 'none', { rx: 1 }) + circle(-26.4, -3, 0.5, P.gray, { sw: 0.4 }) + circle(-26.4, -1.6, 0.5, P.gray, { sw: 0.4 });
    },
  },
  violin: {
    w: 14, h: 36, grip: [0, -24],
    draw: o => {
      const c = col(o, mix(P.rust, P.wood, 0.4));
      return path(symPath(VIOLIN, 1, 1, 0, 0), c, { sw: 1.2 }) + path(symPath(VIOLIN, 0.9, 0.93, 0, -0.6), 'none', { sw: 0.35, op: 0.5 })
        + path('M-2.2 -11.4Q-1.4 -10.4 -2.2 -9.4Q-3 -8.4 -2.2 -7.4M2.2 -11.4Q1.4 -10.4 2.2 -9.4Q3 -8.4 2.2 -7.4', 'none', { sw: 0.6 })
        + circle(-2.2, -11.4, 0.3, INK, { sw: 0 }) + circle(-2.2, -7.4, 0.3, INK, { sw: 0 }) + circle(2.2, -11.4, 0.3, INK, { sw: 0 }) + circle(2.2, -7.4, 0.3, INK, { sw: 0 })
        + rect(-0.9, -29, 1.8, 11, c, { sw: 0.8 }) + poly([[-0.8, -27.6], [0.8, -27.6], [1.3, -9.6], [-1.3, -9.6]], INK, { sw: 0 })
        + path('M-1.2 -2.4L1.2 -2.4L0.9 -6L-0.9 -6Z', INK, { sw: 0.5 }) + ellipse(-2.4, -1.6, 1.6, 1, INK, { sw: 0.4 }) + rect(-1.6, -8, 3.2, 0.5, P.cream, { sw: 0.4 })
        + rect(-1, -32.6, 2, 3.8, dk(c, 0.15), { sw: 0.8 }) + ln(-1, -31.6, -1.8, -31.6, 0.7) + ln(-1, -30.2, -1.8, -30.2, 0.7) + ln(1, -31, 1.8, -31, 0.7) + ln(1, -29.6, 1.8, -29.6, 0.7)
        + circle(0, -34.2, 1.3, c, { sw: 0.8 }) + circle(0.2, -34.4, 0.5, 'none', { sw: 0.4 })
        + rep(4, i => ln(-0.45 + i * 0.3, -28.8, -0.75 + i * 0.5, -2.4, 0.2, P.white, 0.8))
        + capsule([[-6.4, -2], [6.2, -33.4]], 0.4, P.woodDark) + ln(-6, -1.4, 5.6, -32.4, 0.3, P.white) + rect(-7.2, -2.6, 1.4, 1.6, INK, { sw: 0.4 });
    },
  },
  cello: {
    w: 26, h: 72, grip: [0, -54], ground: true,
    draw: o => {
      const c = col(o, mix(P.rust, P.wood, 0.55));
      return ln(0, 0, 0, -4, 0.9, P.steel) + path(symPath(VIOLIN, 2.4, 2.55, 0, -4), c, { sw: 1.4 }) + path(symPath(VIOLIN, 2.2, 2.42, 0, -5.2), 'none', { sw: 0.4, op: 0.5 })
        + path('M-5.2 -33.6Q-3.4 -31 -5.2 -28.6Q-7 -26 -5.2 -23.4M5.2 -33.6Q3.4 -31 5.2 -28.6Q7 -26 5.2 -23.4', 'none', { sw: 0.9 })
        + rect(-1.6, -68, 3.2, 22, c, { sw: 1 }) + poly([[-1.5, -66], [1.5, -66], [2.4, -24], [-2.4, -24]], INK, { sw: 0 })
        + path('M-2.4 -9.6L2.4 -9.6L1.8 -17L-1.8 -17Z', INK, { sw: 0.6 }) + rect(-3.6, -22, 7.2, 1, P.cream, { sw: 0.5 })
        + rect(-1.5, -73, 3, 5.4, dk(c, 0.15), { sw: 0.9 }) + rep(2, i => ln(-1.5, -71.8 + i * 2.6, -3, -71.8 + i * 2.6, 0.9) + ln(1.5, -70.6 + i * 2.6, 3, -70.6 + i * 2.6, 0.9))
        + circle(0, -75, 1.8, c, { sw: 0.9 }) + circle(0.3, -75.2, 0.7, 'none', { sw: 0.5 })
        + rep(4, i => ln(-0.75 + i * 0.5, -67.6, -1.35 + i * 0.9, -9.6, 0.3, P.white, 0.8))
        + rect(-1.4, -0.4, 2.8, 0.4, P.dark, { sw: 0 });
    },
  },
  trumpet: {
    w: 28, h: 11, grip: [-1, -6],
    draw: o => {
      const c = col(o, P.mustard), d = dk(c, 0.2);
      return capsule([[-11, -7.4], [6, -7.4]], 1, c) + capsule([[-6, -7.4], [-8, -5.6], [-8, -3.4], [-6, -1.8], [5, -1.8], [6.6, -3.4], [6.6, -5.6], [5, -7.4]], 1, c)
        + capsule([[-3.6, -4.6], [8, -4.6]], 1, c)
        + poly([[6, -8.2], [6, -6.6], [10.6, -6], [13.6, -3.4], [13.6, -11.4], [10.6, -8.8]], c, { sw: 1 }) + ellipse(13.6, -7.4, 0.9, 4, d, { sw: 1 })
        + [-2.2, 0, 2.2].map(x => rect(x - 0.8, -9.4, 1.6, 7.6, c, { sw: 0.9 }) + rect(x - 0.35, -11, 0.7, 1.6, P.steel, { sw: 0.5 }) + ellipse(x, -11.2, 0.9, 0.35, P.white, { sw: 0.6 }) + rect(x - 0.9, -8.6, 1.8, 0.6, d, { sw: 0.4 })).join('')
        + rect(-13.6, -8.1, 2.8, 1.4, P.steel, { sw: 0.7, rx: 0.4 }) + ellipse(-13.8, -7.4, 0.4, 1.1, P.steel, { sw: 0.6 })
        + ln(-9, -7.6, 4.6, -7.6, 0.4, P.white, 0.7) + ln(8.4, -9, 12.6, -10.2, 0.5, P.white, 0.7);
    },
  },
  saxophone: {
    w: 15, h: 40, grip: [-1, -22],
    draw: o => {
      const c = col(o, P.mustard), d = dk(c, 0.2);
      const cl = smooth([[-2.6, -35], [-1, -30], [-0.6, -12], [-0.2, -3], [2.6, -1.4], [4.8, -3.6], [5, -9], [6.4, -14]], 6);
      const ws = lerpW(cl.length, 1.4, 6.4, 1.6);
      return poly(tube(cl, ws), c, { sw: 1.2 }) + ellipse(6.4, -14.4, 3.4, 1.1, d, { sw: 1 })
        + capsule([[-2.6, -35], [-3.6, -36.6], [-6, -37.4]], 0.9, c) + poly([[-6, -38], [-8.4, -37.8], [-8.4, -37], [-6, -36.8]], INK, { sw: 0.5 }) + ln(-5.6, -38.2, -5.6, -36.6, 0.7, P.steel)
        + [[-1, -28, 0.8], [-0.8, -24.6, 0.9], [-0.7, -21.2, 1], [-0.6, -16, 1.1], [-0.5, -12.6, 1.2], [-0.3, -9.2, 1.2]].map(([x, y, r]) => circle(x - 1.6, y, r, P.white, { sw: 0.6 }) + circle(x - 1.6, y, r * 0.5, d, { sw: 0 })).join('')
        + capsule([[0.6, -27], [1.2, -10]], 0.3, P.steel) + rect(3.6, -8.4, 2.4, 3, d, { sw: 0.6, rx: 0.8 }) + rect(-0.6, -4.6, 2.4, 1.6, d, { sw: 0.6, rx: 0.6 })
        + ln(-1.8, -33, -1.4, -26, 0.5, P.white, 0.7);
    },
  },
  trombone: {
    w: 42, h: 13, grip: [6, -5],
    draw: o => {
      const c = col(o, P.mustard), d = dk(c, 0.2);
      return capsule([[14, -4.6], [-19.4, -4.6], [-20.4, -3.6], [-19.4, -2.4], [8, -2.4]], 0.8, c) + rect(7, -5.4, 1, 3.8, d, { sw: 0.6 }) + capsule([[6, -2.4], [6, -4.6]], 0.6, c)
        + capsule([[14, -4.6], [17, -5.4], [17.4, -8.2], [15, -9.4], [0, -9.4]], 1, c)
        + poly([[0.4, -10.2], [0.4, -8.6], [-4, -8], [-7.6, -5.4], [-7.6, -13.4], [-4, -10.8]], c, { sw: 1 }) + ellipse(-7.6, -9.4, 0.9, 4, d, { sw: 1 })
        + capsule([[3, -9.4], [3, -4.6]], 0.4, c) + rect(14, -5.2, 3, 1.2, P.steel, { sw: 0.6, rx: 0.3 }) + ellipse(17.2, -4.6, 0.4, 1, P.steel, { sw: 0.5 })
        + rect(-20.8, -3.9, 1.6, 1.4, d, { sw: 0.5, rx: 0.5 }) + ln(-16, -4.8, 4, -4.8, 0.35, P.white, 0.7) + ln(-3, -10.4, -6, -12, 0.5, P.white, 0.7);
    },
  },
  'drum-kit': {
    w: 67, h: 58, grip: [-20, -35], ground: true, label: 'drum kit',
    draw: o => {
      const c = col(o, P.red);
      const shell = (x, y, rx, h, ry = rx * 0.32) => rect(x - rx, y - h, rx * 2, h, c, { sw: 1 }) + ellipse(x, y, rx, ry, c, { sw: 1 }) + rect(x - rx, y - h, rx * 2, h, c, { sw: 0 })
        + ln(x - rx, y - h, x - rx, y, 1) + ln(x + rx, y - h, x + rx, y, 1) + rep(3, i => ln(x - rx * 0.6 + i * rx * 0.6, y - h + 0.6, x - rx * 0.6 + i * rx * 0.6, y - 0.4 + ry * 0.4, 0.7, P.steel))
        + ellipse(x, y - h, rx, ry, P.white, { sw: 1 }) + ellipse(x, y, rx, ry, 'none', { sw: 0.6, stroke: P.steel });
      const cym = (x, y, r, tilt) => rot(tilt, x, y, ellipse(x, y, r, r * 0.16, P.mustard, { sw: 0.9 }) + ellipse(x, y - 0.3, r * 0.2, r * 0.08, P.mustard, { sw: 0.6 }));
      return scaled(0, 0, 1.45, () => ln(-18, 0, -18, -27, 0.8, P.steel) + ln(-21, 0, -18, -6, 0.7, P.steel) + ln(-15, 0, -18, -6, 0.7, P.steel) + cym(-18, -27, 5, 0) + cym(-18, -25.8, 5, 0)
        + ln(18, 0, 16, -36, 0.8, P.steel) + ln(20.6, 0, 17.6, -6, 0.7, P.steel) + ln(14, 0, 17.6, -6, 0.7, P.steel) + cym(15.6, -36, 7, -10)
        + ln(-12.4, 0, -12.4, -14, 0.8, P.steel) + ln(-15, 0, -12.4, -5, 0.7, P.steel) + ln(-9.8, 0, -12.4, -5, 0.7, P.steel) + shell(-12.4, -14, 5, 3.2)
        + shell(-3.6, -24.4, 4.2, 4.2) + shell(4.8, -25, 4.6, 4.6) + ln(0.6, -22, 0.6, -20, 1.2, P.steel)
        + circle(0, -10.6, 10.4, c, { sw: 1.4 }) + circle(0, -10.6, 9.2, P.white, { sw: 0.8 }) + circle(0, -10.6, 3.6, c, { sw: 0.6 }) + rep(8, i => { const a = i * Math.PI / 4; return circle(n(Math.cos(a) * 9.8), n(-10.6 + Math.sin(a) * 9.8), 0.45, P.steel, { sw: 0.4 }); })
        + ln(-7, -1, -9, 0, 0.8, P.steel) + ln(7, -1, 9, 0, 0.8, P.steel)
        + shell(14, -4, 5.6, 10) + ln(9.4, -4, 9.4, 0, 0.8, P.steel) + ln(18.6, -4, 18.6, 0, 0.8, P.steel)
        + capsule([[-9, -20], [-4, -16]], 0.6, P.wood) + capsule([[-15, -19], [-11, -16.6]], 0.6, P.wood));
    },
  },
  'snare-drum': {
    w: 20, h: 12, grip: [-9, -5], label: 'snare drum',
    draw: o => {
      const c = col(o, P.steel);
      return rect(-9, -8, 18, 6.4, c, { sw: 0 }) + ellipse(0, -1.6, 9, 1.6, c, { sw: 1 }) + rect(-9, -8, 18, 6.4, c, { sw: 0 }) + ln(-9, -8, -9, -1.6, 1) + ln(9, -8, 9, -1.6, 1)
        + rect(-9.2, -2.6, 18.4, 1, P.gray, { sw: 0.6 }) + rect(-9.2, -8.4, 18.4, 1, P.gray, { sw: 0.6 })
        + rep(6, i => rect(-7.6 + i * 3, -6.4, 0.9, 3, P.white, { sw: 0.5, rx: 0.3 }) + ln(-7.15 + i * 3, -7.4, -7.15 + i * 3, -2.6, 0.5))
        + ln(-8.4, -4.6, -8.4, -2.6, 0.6, P.white, 0.7) + ellipse(0, -8, 9, 1.6, P.white, { sw: 1 })
        + rot(-14, 0, -10, capsule([[-7, -9.8], [7, -9.8]], 0.6, P.wood) + ellipse(7.4, -9.8, 0.6, 0.45, P.wood, { sw: 0.5 }))
        + rot(10, 0, -10, capsule([[-7, -10.4], [7, -10.4]], 0.6, P.wood) + ellipse(7.4, -10.4, 0.6, 0.45, P.wood, { sw: 0.5 }));
    },
  },
  congas: {
    w: 26, h: 46, grip: [-6, -30], ground: true,
    draw: o => {
      const c = col(o, mix(P.wood, P.rust, 0.4));
      const conga = (x, h, r) => path(`M${x - r * 0.7} 0Q${x - r * 1.25} ${-h * 0.55} ${x - r} ${-h}L${x + r} ${-h}Q${x + r * 1.25} ${-h * 0.55} ${x + r * 0.7} 0Z`, c, { sw: 1.2 })
        + rep(5, i => path(`M${n(x - r * 0.42 + i * r * 0.21)} 0Q${n(x - r * 0.74 + i * r * 0.37)} ${n(-h * 0.55)} ${n(x - r * 0.6 + i * r * 0.3)} ${-h}`, 'none', { sw: 0.4, op: 0.4 }))
        + rect(x - r - 0.4, -h - 1.2, 2 * r + 0.8, 1.4, P.steel, { sw: 0.8, rx: 0.4 }) + ellipse(x, -h - 1.2, r, r * 0.25, P.cream, { sw: 0.9 })
        + rep(4, i => { const xx = x - r * 0.8 + i * r * 0.53; return ln(xx, -h, n(xx * 0.98 + x * 0.02), -h + 7, 0.7, P.steel) + rect(n(xx - 0.4), -h + 6.6, 0.8, 1.4, P.steel, { sw: 0.4 }); })
        + ln(x - r * 0.7, -0.8, x + r * 0.7, -0.8, 0.8, P.steel);
      return conga(6.4, 42, 5.6) + conga(-6.2, 38, 6.2);
    },
  },
  djembe: {
    w: 18, h: 34, grip: [0, -18], ground: true,
    draw: o => {
      const c = col(o, mix(P.wood, P.woodDark, 0.4));
      return path(symPath([[-4, 0, -5.4, -2, -4.6, -5], [-3.8, -8, -2.4, -10, -2.6, -14], [-3, -18, -8.6, -22, -8.4, -27.6], [-8.4, -31, -4, -32, 0, -32]]), c, { sw: 1.2 })
        + path('M-4.4 -4Q0 -2.8 4.4 -4M-2.8 -14Q0 -13.2 2.8 -14', 'none', { sw: 0.6, op: 0.6 }) + path('M-3 -9L-1.5 -11L0 -9L1.5 -11L3 -9', 'none', { sw: 0.5, stroke: P.cream })
        + rep(9, i => ln(-7.4 + i * 1.85, -31, n(-2.6 + i * 0.65), -15.4, 0.4, P.cream)) + rep(8, i => ln(-6.5 + i * 1.85, -31, n(-1.6 + i * 0.65), -15.4, 0.4, P.cream))
        + path('M-8.2 -14.8Q0 -13.4 8.2 -14.8', 'none', { sw: 0 }) + ellipse(0, -15.2, 3, 0.7, 'none', { sw: 0.8, stroke: P.cream })
        + ellipse(0, -32, 8.6, 2, P.sand, { sw: 1 }) + ellipse(0, -31.6, 8.8, 2.2, 'none', { sw: 0.9, stroke: P.red }) + ellipse(0, -30.4, 8.5, 1.8, 'none', { sw: 0.7, stroke: P.red });
    },
  },
  'steel-pan': {
    w: 30, h: 14, grip: [-13, -8], label: 'steel pan',
    draw: o => {
      const c = col(o, P.steel);
      return path('M-14 -8L-14 -3Q0 2 14 -3L14 -8Z', c, { sw: 1.1 }) + ellipse(0, -8, 14, 4.6, lt(c, 0.25), { sw: 1.1 }) + ellipse(0, -7.6, 12.6, 3.8, c, { sw: 0.5 })
        + [[-8, -8, 2.6], [-2.6, -9.6, 2.4], [3, -9.6, 2.4], [8, -7.8, 2.6], [-3.4, -6.2, 2.2], [2.8, -6.2, 2.2], [0, -8, 1.4]].map(([x, y, r]) => ellipse(x, y, r, r * 0.38, lt(c, 0.5), { sw: 0.5 })).join('')
        + path('M-13.6 -4Q0 0.8 13.6 -4', 'none', { sw: 0.5, stroke: P.white, op: 0.6 })
        + capsule([[4, -14], [10, -9.4]], 0.4, P.wood) + circle(3.6, -14.4, 1, P.red, { sw: 0.6 }) + capsule([[9, -15.4], [13.6, -10.6]], 0.4, P.wood) + circle(8.6, -15.8, 1, P.red, { sw: 0.6 });
    },
  },
  guiro: {
    w: 20, h: 8, grip: [-4, -4],
    draw: o => {
      const c = col(o, P.mustard);
      return path('M-9 -3.6Q-9 -7.2 -4 -7.4L4 -7Q9 -6.6 9.6 -3.8Q9.6 -0.6 4.4 -0.6L-4 -0.4Q-9 -0.4 -9 -3.6Z', c, { sw: 1.1 })
        + rep(14, i => ln(-5 + i * 0.8, -6.8, -5.2 + i * 0.8, -4.6, 0.45, dk(c, 0.5))) + ellipse(-6.4, -2.4, 1.2, 0.7, INK, { sw: 0.5 }) + ellipse(-3.4, -2.2, 1.2, 0.7, INK, { sw: 0.5 })
        + path('M-8 -6L-6 -6.4M7 -6.2L8.6 -5', 'none', { sw: 0.5, stroke: P.red }) + rep(3, i => ln(-1 + i * 3, -1.6, 0.6 + i * 3, -1.6, 0.6, P.red))
        + rot(-18, 4, -8, capsule([[-1, -8.2], [9, -8.2]], 0.4, P.woodDark) + rect(-2.4, -8.8, 1.6, 1.2, P.woodDark, { sw: 0.5, rx: 0.4 }));
    },
  },
  maracas: {
    w: 11, h: 15, grip: [-0.4, -2],
    draw: o => {
      const c = col(o, P.red);
      const one = (deg, cc) => rot(deg, 0, -1, capsule([[0, 0], [0, -6]], 0.9, P.wood) + ellipse(0, -9.6, 2.8, 3.8, cc, { sw: 1 }) + path('M-2.6 -10.6Q0 -9 2.6 -10.6M-2.7 -8.4Q0 -6.8 2.7 -8.4', 'none', { sw: 0.7, stroke: P.yellow })
        + rep(3, i => circle(-1 + i, -12, 0.3, P.green, { sw: 0 })) + path('M-1.4 -11.8Q-1 -12.8 0 -13.1', 'none', { sw: 0.6, stroke: P.white, op: 0.6 }));
      return one(-18, P.green) + one(16, c);
    },
  },
  tambourine: {
    w: 16, h: 13, grip: [-7, -5],
    draw: o => {
      const c = col(o, P.red);
      const jing = a => { const x = n(Math.cos(a) * 7.6), y = n(-6 + Math.sin(a) * 5.2 + 1); return rect(x - 1.1, y - 1, 2.2, 1.6, INK, { sw: 0 }) + ellipse(x - 0.4, y - 0.2, 0.7, 0.6, P.steel, { sw: 0.4 }) + ellipse(x + 0.4, y - 0.2, 0.7, 0.6, P.steel, { sw: 0.4 }); };
      return path('M-7.6 -6L-7.6 -4Q-7.6 1.2 0 1.2Q7.6 1.2 7.6 -4L7.6 -6', c, { sw: 1 }) + ellipse(0, -6, 7.6, 5.2, c, { sw: 1 })
        + ellipse(0, -6.4, 6.6, 4.4, P.cream, { sw: 0.8 }) + rep(5, i => jing((40 + i * 25) * Math.PI / 180))
        + path('M-4 -8.4Q-2 -10 1 -10.2', 'none', { sw: 0.5, op: 0.4 });
    },
  },
  harmonica: {
    w: 6.4, h: 2, grip: [0, -1],
    draw: () => rect(-3.2, -2, 6.4, 2, P.steel, { rx: 0.3, sw: 0.8 }) + rect(-3, -1.25, 6, 0.75, P.woodDark, { sw: 0.4 })
      + rep(10, i => rect(n(-2.85 + i * 0.6), -1.12, 0.36, 0.5, INK, { sw: 0 })) + ln(-2.8, -1.7, 2.8, -1.7, 0.3, P.white, 0.7),
  },
  ukulele: {
    w: 12, h: 32, grip: [0, -22],
    draw: o => {
      const c = col(o, P.mustard);
      return rect(-0.9, -27, 1.8, 13.4, P.woodDark, { sw: 0.9 }) + rep(6, i => ln(-0.9, -25.6 + i * 1.9, 0.9, -25.6 + i * 1.9, 0.35, P.steel))
        + path('M-1 -27L-1.7 -31.6Q0 -32.2 1.7 -31.6L1 -27Z', P.woodDark) + pegs(-1.5, -28.6, 2, 1.6, -1) + pegs(1.5, -28.6, 2, 1.6, 1)
        + path(symPath(ACOUSTIC, 0.52, 0.56), c, { sw: 1.1 }) + circle(0, -9.8, 1.9, INK, { sw: 0.6 }) + circle(0, -9.8, 2.4, 'none', { sw: 0.5, stroke: P.red })
        + rect(-2, -4.2, 4, 0.9, P.woodDark, { rx: 0.3, sw: 0.6 }) + rep(4, i => ln(-0.5 + i * 0.33, -26.8, -0.9 + i * 0.6, -3.8, 0.25, P.white, 0.9));
    },
  },
  accordion: {
    w: 26, h: 24, grip: [8, -12],
    draw: o => {
      const c = col(o, P.red);
      return rect(-12.6, -22, 6, 21, c, { rx: 0.8 }) + rep(12, i => circle(-10.6 + (i % 2) * 2, -19 + Math.floor(i / 2) * 2.8, 0.6, P.white, { sw: 0.4 }))
        + rect(-7, -21, 12, 19, P.dark, { sw: 0.9 }) + rep(9, i => ln(-7 + (i + 1) * 1.2, -21, -7 + (i + 1) * 1.2, -2, 0.7, i % 2 ? P.white : P.gray))
        + ln(-7, -11.5, 5, -11.5, 0.5, P.gray, 0.6) + rect(-7.2, -21.6, 12.4, 0.6, P.white, { sw: 0.4 }) + rect(-7.2, -2.2, 12.4, 0.6, P.white, { sw: 0.4 })
        + rect(5, -22.6, 7.6, 22, c, { rx: 0.8 }) + rect(6.6, -21.6, 5, 19.8, P.white, { sw: 0.6 }) + rep(10, i => ln(6.6, -21.6 + (i + 1) * 1.8, 11.6, -21.6 + (i + 1) * 1.8, 0.35))
        + rep(5, i => rect(6.6, -21.6 + (i * 2 + 0.6) * 1.8 - 0.4, 2.6, 1, INK, { sw: 0 }))
        + capsule([[10.6, -23.2], [12.6, -12], [10.6, -0.4]], 0.7, P.dark) + rect(-12, -2.2, 4.8, 0.9, P.mustard, { sw: 0.4 });
    },
  },
  'mic-stand': {
    w: 22, h: 92, grip: [0, -55], ground: true, label: 'microphone stand',
    draw: o => capsule([[0, -2], [0, -66]], 0.7, P.dark) + capsule([[-8, 0], [0, -6], [8, 0]], 0.6, P.dark) + capsule([[0, -6], [1, 0.2]], 0.6, P.dark)
      + rect(-0.9, -36, 1.8, 2, P.steel, { sw: 0.6 }) + rect(-0.8, -66.6, 1.6, 1.8, P.steel, { sw: 0.6 })
      + capsule([[-6, -60], [10, -76]], 0.6, P.dark) + circle(0, -66, 0.9, P.steel, { sw: 0.6 }) + rect(-7, -60.4, 2.4, 2.4, P.dark, { sw: 0.6, rx: 0.6 })
      + rot(-45, 11, -77, rect(9.6, -79.6, 2.8, 4.6, P.dark, { rx: 0.6, sw: 0.8 }) + ellipse(11, -81, 2.1, 2.6, P.gray, { sw: 0.9 }) + rep(4, i => ln(9.2 + i * 1.2, -83.2, 9.2 + i * 1.2, -78.8, 0.3, undefined, 0.6)) + ln(8.9, -80.6, 13.1, -80.6, 0.4))
      + path('M11.4 -75Q14 -60 4 -50Q-1 -44 2 -30Q4 -10 12 0', 'none', { sw: 0.5 }),
  },
  'guitar-amp': {
    w: 30, h: 28, grip: [0, -26], ground: true, label: 'guitar amp',
    draw: o => {
      const c = col(o, P.dark);
      return capsule([[-5, -24.6], [-4, -27], [4, -27], [5, -24.6]], 1.2, INK) + rect(-14, -24.6, 28, 23.6, c, { rx: 1.2 }) + rect(-1, -1, 2, 1, INK, { sw: 0 })
        + rect(-14, -1.2, 3, 1.2, INK, { sw: 0.6 }) + rect(11, -1.2, 3, 1.2, INK, { sw: 0.6 })
        + rect(-12.6, -23.4, 25.2, 4.4, P.cream, { sw: 0.7 }) + rep(6, i => circle(-6 + i * 3.4, -21.2, 0.9, INK, { sw: 0.4 }) + ln(-6 + i * 3.4, -21.2, -5.6 + i * 3.4, -21.8, 0.35, P.white))
        + circle(-10.6, -21.2, 0.7, P.white, { sw: 0.4 }) + circle(-9, -21.2, 0.4, P.red, { sw: 0.3 })
        + rect(-12.6, -18, 25.2, 15.6, mix(P.wood, P.sand, 0.5), { rx: 0.6, sw: 0.9 }) + rep(9, i => ln(-12, -16.6 + i * 1.7, 12, -16.6 + i * 1.7, 0.35, INK, 0.35)) + rep(14, i => ln(-11.4 + i * 1.75, -17.6, -11.4 + i * 1.75, -2.6, 0.35, INK, 0.25))
        + text(8.6, -3.8, 'AMP', { size: 1.4, weight: 'bold', fill: P.white });
    },
  },
  // ---- faith and culture ------------------------------------------------
  'prayer-rug': {
    w: 40, h: 8, grip: [0, -4], label: 'prayer rug (rolled)',
    draw: o => {
      const c = col(o, P.red);
      return rep(9, i => ln(-19.4, -7 + i * 0.75, -20.8, -7.2 + i * 0.8, 0.45, P.cream)) + rep(9, i => ln(19.6, -7 + i * 0.75, 21, -7.2 + i * 0.8, 0.45, P.cream))
        + rect(-19.6, -7.4, 38.2, 7, c, { rx: 0.6 }) + rect(-19.6, -6.2, 38.2, 0.9, P.navy, { sw: 0 }) + rect(-19.6, -2.2, 38.2, 0.9, P.navy, { sw: 0 })
        + rep(12, i => poly(at([[0, -1.2], [1.2, 0], [0, 1.2], [-1.2, 0]], -16 + i * 3, -3.8), i % 2 ? P.mustard : P.cream, { sw: 0.35 }))
        + rect(-19.6, -7.4, 38.2, 7, 'none', { rx: 0.6 })
        + ellipse(18.6, -3.9, 1.4, 3.5, dk(c, 0.15), { sw: 0.9 }) + path('M18.6 -3.9Q19.4 -4.6 18.8 -5.6Q17.8 -6.4 17.6 -4.6Q17.6 -2.6 18.8 -1.6', 'none', { sw: 0.45, stroke: P.cream });
    },
  },
  menorah: {
    w: 22, h: 22, grip: [0, -6], label: 'menorah',
    draw: o => {
      const c = col(o, P.steel);
      const xs = [-9, -6.75, -4.5, -2.25, 2.25, 4.5, 6.75, 9];
      return poly([[-4, 0], [4, 0], [2.6, -1.6], [-2.6, -1.6]], c, { sw: 0.9 }) + rect(-0.6, -14, 1.2, 12.6, c, { sw: 0.8 })
        + xs.map(x => path(`M0 -6Q${x} -6 ${x} -12`, 'none', { sw: 2.4 }) + path(`M0 -6Q${x} -6 ${x} -12`, 'none', { sw: 1, stroke: c })).join('')
        + xs.map((x, i) => rect(x - 0.9, -12.8, 1.8, 0.9, c, { sw: 0.6 }) + rect(x - 0.45, -16.2, 0.9, 3.4, [P.sky, P.white, P.yellow, P.blue][i % 4], { sw: 0.5 })
          + (i < 5 ? ln(x, -16.2, x, -16.7, 0.4) + flame(x, -16.6, 2) : '')).join('')
        + rect(-1.1, -15, 2.2, 1, c, { sw: 0.6 }) + rect(-0.45, -18.4, 0.9, 3.4, P.white, { sw: 0.5 }) + flame(0, -18.8, 2.2);
    },
  },
  'shabbat-candlesticks': {
    w: 10, h: 21, grip: [-2.6, -6], label: 'shabbat candlesticks',
    draw: o => {
      const c = col(o, P.steel);
      const stick = x => ellipse(x, -0.6, 2, 0.6, c, { sw: 0.8 }) + path(`M${x - 1.6} -0.6Q${x - 0.4} -1.4 ${x - 0.4} -4L${x - 0.6} -9Q${x - 1.4} -10 ${x - 1.2} -10.6L${x + 1.2} -10.6Q${x + 1.4} -10 ${x + 0.6} -9L${x + 0.4} -4Q${x + 0.4} -1.4 ${x + 1.6} -0.6Z`, c, { sw: 0.8 })
        + ellipse(x, -6.4, 0.9, 0.4, lt(c, 0.3), { sw: 0.5 }) + ln(x - 0.2, -8.6, x - 0.2, -2, 0.4, P.white, 0.7)
        + rect(x - 0.65, -18, 1.3, 7.4, P.white, { sw: 0.6 }) + ln(x, -18, x, -18.6, 0.4) + flame(x, -18.4, 2.4);
      return stick(-2.6) + stick(2.6);
    },
  },
  'kiddush-cup': {
    w: 5.4, h: 9, grip: [0, -3], label: 'kiddush cup',
    draw: o => {
      const c = col(o, P.steel);
      return ellipse(0, -0.5, 2.2, 0.6, c, { sw: 0.8 }) + path('M-1.8 -0.5Q-0.4 -1 -0.4 -2.6L-0.4 -4.4L0.4 -4.4L0.4 -2.6Q0.4 -1 1.8 -0.5Z', c, { sw: 0.8 }) + ellipse(0, -3.4, 0.8, 0.3, c, { sw: 0.5 })
        + path('M-2.6 -9L2.6 -9L2.2 -5.6Q1.6 -4.4 0 -4.4Q-1.6 -4.4 -2.2 -5.6Z', c, { sw: 0.9 }) + path('M-2.3 -7.4L2.3 -7.4L2.1 -5.8Q1.5 -4.9 0 -4.9Q-1.5 -4.9 -2.1 -5.8Z', P.plum, { sw: 0, op: 0.9 })
        + ln(-2.4, -8.2, 2.4, -8.2, 0.35, P.white) + ln(-1.6, -6.8, -1.2, -5.4, 0.5, P.white, 0.7) + ellipse(0, -9, 2.6, 0.45, lt(c, 0.3), { sw: 0.7 });
    },
  },
  'quran-stand': {
    w: 18, h: 12, grip: [0, -3], label: 'Quran on stand',
    draw: o => {
      const c = col(o, P.wood);
      const script = (x0, y0) => rep(5, i => path(`M${x0} ${y0 + i * 1.1}q0.8 -0.5 1.6 0t1.6 0t1.6 0t1.4 0`, 'none', { sw: 0.35 }) + circle(x0 + 1 + (i % 3) * 1.6, y0 + i * 1.1 - 0.5, 0.12, INK, { sw: 0 }));
      return poly([[-7, 0], [-5.4, 0], [5.6, -8], [4, -8]], c, { sw: 0.9 }) + poly([[7, 0], [5.4, 0], [-5.6, -8], [-4, -8]], dk(c, 0.15), { sw: 0.9 })
        + rep(3, i => circle(-6.2 + i * 6.2, -1.2, 0.35, P.mustard, { sw: 0 })) + path('M-1.4 -4Q0 -3.2 1.4 -4', 'none', { sw: 0.5, stroke: P.mustard })
        + poly([[-8.6, -8.8], [0, -7.4], [0, -11.6], [-8.2, -12.6]], P.green, { sw: 0.9 }) + poly([[8.6, -8.8], [0, -7.4], [0, -11.6], [8.2, -12.6]], P.green, { sw: 0.9 })
        + poly([[-8, -9.4], [0, -8.2], [0, -11.4], [-7.6, -12.2]], P.cream, { sw: 0.6 }) + poly([[8, -9.4], [0, -8.2], [0, -11.4], [7.6, -12.2]], P.cream, { sw: 0.6 })
        + rect(-7, -11.4, 6, 2.6, 'none', { sw: 0.4, stroke: P.mustard, tf: 'skewY(8)' }) + mv(-7, -11.2, g(script(0, 0), { tf: 'skewY(8)' })) + mv(1, -10.4, g(script(0, -0.6), { tf: 'skewY(-8)' }))
        + ln(0, -7.4, 0, -11.6, 0.6) + ln(0.6, -11.2, 1.2, -5.6, 0.5, P.red);
    },
  },
  'prayer-book': {
    w: 6.4, h: 9, grip: [0, -3], label: 'prayer book',
    draw: o => {
      const c = col(o, P.navy);
      return rect(1.2, -0.4, 0.5, 1.6, P.red, { sw: 0.4 }) + rect(-2.6, -8.6, 5.6, 8.4, P.cream, { sw: 0.6 }) + rect(-3.2, -9, 5.8, 9, c, { rx: 0.3 })
        + rect(-2.6, -8.4, 4.6, 7.8, 'none', { sw: 0.4, stroke: P.mustard }) + rect(-2.2, -8, 3.8, 7, 'none', { sw: 0.3, stroke: P.mustard })
        + star(-0.3, -4.5, 1, P.mustard, { sw: 0 }, 8, 0.6) + rect(-3.2, -9, 0.8, 9, dk(c, 0.3), { sw: 0.6 });
    },
  },
  bible: {
    w: 9.6, h: 13, grip: [0, -4],
    draw: o => {
      const c = col(o, P.dark);
      return poly([[-4, -12.4], [4.4, -12.4], [5.4, -11.8], [5.4, -0.6], [4.4, 0], [-4, 0]], P.mustard, { sw: 0.8 }) + rep(5, i => ln(4.6, -11 + i * 2.4, 5.2, -11 + i * 2.4, 0.3, P.woodDark))
        + rect(-4.6, -12.8, 9.2, 12.8, c, { rx: 0.6 }) + rect(-4.6, -12.8, 1.4, 12.8, dk(c, 0.2), { sw: 0.7, rx: 0.4 })
        + text(0.6, -10.2, 'HOLY', { size: 1.4, fill: P.mustard, weight: 'bold' }) + text(0.6, -8.6, 'BIBLE', { size: 1.4, fill: P.mustard, weight: 'bold' })
        + rect(0.3, -6.8, 0.6, 4.2, P.mustard, { sw: 0 }) + rect(-0.6, -5.8, 2.4, 0.6, P.mustard, { sw: 0 }) + rect(-2.6, -12.4, 0.5, 1, P.red, { sw: 0 }) + path('M-2.6 0Q-2.4 1.2 -2 1.6', 'none', { sw: 0.6, stroke: P.red });
    },
  },
  diya: {
    w: 6.4, h: 6.4, grip: [0, -1.2], label: 'diya lamp',
    draw: o => {
      const c = col(o, P.rust);
      return path('M-3.2 -2.4Q-2.6 0 0 0Q2.6 0 3.2 -2.4L2.2 -2.8L3.2 -3.2Q1 -3 0 -3Q-1.8 -3 -3.2 -2.4Z', c, { sw: 0.9 })
        + path('M-2.6 -2.5Q0 -2.4 2 -2.9', 'none', { sw: 0.5, stroke: P.mustard }) + rep(4, i => circle(-1.8 + i * 1.2, -1.3, 0.3, P.white, { sw: 0 }))
        + ellipse(-0.2, -2.6, 2.4, 0.4, P.mustard, { sw: 0.4 }) + ln(2.2, -2.9, 2.6, -3.4, 0.5) + flame(2.6, -3.3, 2.2);
    },
  },
  'incense-holder': {
    w: 14, h: 11, grip: [0, -1], label: 'incense holder',
    draw: o => {
      const c = col(o, P.woodDark);
      return path('M-7 -1.6Q-6.6 0 -5 0L5 0Q6.6 0 7 -1.6Z', c, { sw: 0.9 }) + rep(5, i => circle(-4 + i * 2, -0.8, 0.25, P.mustard, { sw: 0 }))
        + ln(-5, -1.8, 3.4, -1.7, 0.5, P.gray, 0.8) + rect(-6.4, -2.2, 1.2, 1, P.mustard, { sw: 0.5 })
        + ln(-5.8, -1.8, 4, -6, 0.6, P.woodDark) + ln(2.2, -5.2, 4, -6, 0.7, P.red) + circle(4.1, -6.05, 0.3, P.orange, { sw: 0 })
        + path('M4.2 -6.4Q3 -7.6 4.4 -8.4Q5.8 -9.2 4.6 -10.4Q3.6 -11.2 4.8 -11.6', 'none', { sw: 0.5, stroke: P.gray, op: 0.8 });
    },
  },
  'offering-plate': {
    w: 16, h: 10, grip: [0, -1], label: 'offering plate',
    draw: o => {
      const c = col(o, P.mustard);
      return ellipse(0, -2, 7.8, 2, c, { sw: 1 }) + path('M-3 0L3 0L2.4 -1.2L-2.4 -1.2Z', c, { sw: 0.7 })
        + path('M-5.4 -3.4Q-6 -6.6 -3 -7Q-1.6 -7 -2.4 -5.6Q-3.6 -4.6 -2.8 -2.6Z', P.yellow, { sw: 0.8 }) + path('M-4.2 -3.2Q-4.8 -7 -1.6 -7.6Q-0.6 -7.4 -1.4 -6.4Q-2.6 -5 -1.8 -2.6Z', P.yellow, { sw: 0.8 })
        + circle(1.4, -4.2, 2.2, P.orange, { sw: 0.8 }) + circle(1.6, -6.2, 0.25, P.green, { sw: 0 }) + circle(4.6, -3.4, 1.8, P.red, { sw: 0.8 }) + path('M4.6 -5.2Q4.8 -6 5.6 -6.2', 'none', { sw: 0.5 })
        + circle(-1, -2.8, 1.5, P.green, { sw: 0.7 }) + rep(5, i => rot(i * 72, -6.2, -2.6, ellipse(-6.2, -3.4, 0.5, 0.8, P.orange, { sw: 0.4 }))) + circle(-6.2, -2.6, 0.4, P.mustard, { sw: 0.3 })
        + path('M-7 -2.6Q0 -0.4 7 -2.6', 'none', { sw: 0.5, stroke: P.white, op: 0.6 });
    },
  },
  'altar-arrangement': {
    w: 30, h: 30, grip: [-13, -14], ground: true, label: 'home altar',
    draw: o => {
      const c = col(o, P.red);
      return rect(-13, -14, 2, 14, P.woodDark, { sw: 0.9 }) + rect(11, -14, 2, 14, P.woodDark, { sw: 0.9 }) + rect(-12, -5, 24, 1.2, P.woodDark, { sw: 0.7 })
        + rect(-14.4, -15.4, 28.8, 1.6, P.wood) + poly([[-14, -14], [14, -14], [12, -9], [8, -10.4], [4, -9], [0, -10.4], [-4, -9], [-8, -10.4], [-12, -9]], c, { sw: 0.9 })
        + rep(9, i => circle(-12 + i * 3, -13.2, 0.4, P.mustard, { sw: 0 }))
        + rect(-12.2, -22, 1.6, 6.6, P.white, { sw: 0.6 }) + rect(-12.8, -16, 2.8, 0.8, P.mustard, { sw: 0.5 }) + flame(-11.4, -22.4, 2.4)
        + rect(10.6, -22, 1.6, 6.6, P.white, { sw: 0.6 }) + rect(10, -16, 2.8, 0.8, P.mustard, { sw: 0.5 }) + flame(11.4, -22.4, 2.4)
        + path('M-7.6 -15.4L-8.4 -19.6L-5.2 -19.6L-6 -15.4Z', P.sky, { sw: 0.7 }) + ln(-7.2, -19.4, -8.6, -25, 0.5, P.green) + ln(-6.8, -19.4, -6.6, -26.4, 0.5, P.green) + ln(-6.4, -19.4, -4.8, -24.6, 0.5, P.green)
        + circle(-8.6, -25.4, 1.2, P.orange, { sw: 0.6 }) + circle(-6.6, -26.8, 1.2, P.yellow, { sw: 0.6 }) + circle(-4.8, -25, 1.2, P.orange, { sw: 0.6 })
        + ellipse(0, -16, 2.6, 0.8, P.mustard, { sw: 0.7 }) + path('M-2.6 -16Q0 -14.8 2.6 -16', 'none', { sw: 0 }) + rect(-2.2, -18.6, 4.4, 2.6, P.mustard, { sw: 0.8, rx: 0.6 })
        + ln(-0.6, -18.6, -1.2, -24, 0.4, P.woodDark) + ln(0.6, -18.6, 1, -24.4, 0.4, P.woodDark) + path('M-1.2 -24.4Q-2.4 -26 -1 -27.4Q0 -28.4 -1 -29.6M1 -24.8Q2.2 -26.4 1 -27.6', 'none', { sw: 0.45, stroke: P.gray })
        + ellipse(6, -15.8, 3, 0.7, P.white, { sw: 0.7 }) + circle(5, -17.2, 1.3, P.orange, { sw: 0.6 }) + circle(7.2, -17, 1.2, P.red, { sw: 0.6 }) + circle(6, -18.6, 1.1, P.green, { sw: 0.6 });
    },
  },
  'three-kings-gift': {
    w: 16, h: 13, grip: [0, -4], label: 'Three Kings shoebox',
    draw: () => rect(-7.4, -7.4, 14.8, 7.4, P.white, { rx: 0.3 }) + rect(-7.8, -8.2, 15.6, 1.6, P.blue, { rx: 0.3, sw: 0.8 }) + rect(-6.6, -5.6, 4, 3, P.blue, { sw: 0.5, op: 0.8 })
      + rep(14, i => path(`M${-6.6 + i} -8.2Q${-6.4 + i + (i % 2 ? 0.6 : -0.6)} -10 ${-6 + i + (i % 3) * 0.4} ${-10.6 - (i % 3) * 0.5}`, 'none', { sw: 0.6, stroke: P.green }))
      + rect(0.4, -11.6, 5.6, 4.4, P.red, { sw: 0.8 }) + rect(2.8, -11.6, 0.8, 4.4, P.mustard, { sw: 0.4 }) + path('M3.2 -11.6Q1.4 -13.4 1.8 -11.8M3.2 -11.6Q5 -13.4 4.6 -11.8', 'none', { sw: 0.6, stroke: P.mustard })
      + poly([[-4.4, -9.2], [-4.4, -11.4], [-3.6, -10.4], [-2.8, -12], [-2, -10.4], [-1.2, -11.4], [-1.2, -9.2]], P.mustard, { sw: 0.6 }) + star(5.6, -3.6, 1.4, P.mustard),
  },
  'lunar-lantern': {
    w: 16, h: 28, grip: [0, -27.4], label: 'red paper lantern',
    draw: o => {
      const c = col(o, P.red);
      return ln(0, -27.6, 0, -23.4, 0.5) + circle(0, -27.8, 0.6, 'none', { sw: 0.5 })
        + rep(9, i => ln(-1.6 + i * 0.4, -6.6, -1.8 + i * 0.45, 0, 0.5, P.red)) + rect(-0.8, -7.6, 1.6, 1.4, P.mustard, { sw: 0.5 })
        + ellipse(0, -15, 7.8, 7, c, { sw: 1.1 }) + rep(5, i => ellipse(0, -15, n(1.4 + i * 1.6), 7, 'none', { sw: 0.4, stroke: dk(c, 0.3) }))
        + rect(-4.2, -23.4, 8.4, 2.2, P.mustard, { sw: 0.8 }) + rect(-4.2, -9, 8.4, 2.2, P.mustard, { sw: 0.8 })
        + circle(0, -15, 2.6, P.mustard, { sw: 0.6 }) + circle(0, -15, 1.6, 'none', { sw: 0.4, stroke: c }) + path('M-4.6 -18.6Q-3.2 -20.6 -1 -21', 'none', { sw: 0.7, stroke: P.white, op: 0.5 });
    },
  },
  'red-envelope': {
    w: 5.4, h: 9, grip: [0, -3], label: 'red envelope',
    draw: o => rect(-2.7, -9, 5.4, 9, col(o, P.red), { rx: 0.3 }) + path('M-2.7 -9L0 -6.8L2.7 -9', 'none', { sw: 0.5, stroke: P.mustard })
      + circle(0, -4.4, 1.7, P.mustard, { sw: 0.5 }) + circle(0, -4.4, 1.2, 'none', { sw: 0.35, stroke: P.red }) + rect(-0.5, -4.9, 1, 1, P.red, { sw: 0 })
      + rep(3, i => circle(-1.8 + i * 1.8, -1.2, 0.3, P.mustard, { sw: 0 })) + rep(3, i => circle(-1.8 + i * 1.8, -7.6 + (i === 1 ? 1 : 0), 0.0, P.mustard, { sw: 0 })),
  },
  'kente-cloth': {
    w: 16, h: 7, grip: [0, -3], label: 'kente cloth',
    draw: () => {
      const cs = [P.yellow, P.green, P.red, INK];
      const layer = (y, h, sh) => rect(-7.6, y, 15.2, h, P.yellow, { rx: 0.8 }) + rep(6, i => rect(n(-7.6 + i * 2.53), y, 2.53, h, cs[(i + sh) % 4], { sw: 0 }) + rep(3, j => ln(-7.6 + i * 2.53 + 0.3, y + 0.4 + j * h * 0.3, -7.6 + i * 2.53 + 2.2, y + 0.4 + j * h * 0.3, 0.35, (i + sh) % 4 === 3 ? P.yellow : INK, 0.8)))
        + rect(-7.6, y, 15.2, h, 'none', { rx: 0.8 }) + path(`M7.6 ${y + 0.6}Q8.4 ${y + h / 2} 7.6 ${y + h - 0.6}`, 'none', { sw: 0.5 });
      return layer(-2.2, 2.2, 0) + layer(-4.4, 2.2, 1) + layer(-6.6, 2.2, 2) + rep(8, i => ln(-6.4 + i * 1.8, 0, -6.6 + i * 1.8, 0.6, 0.4, P.yellow)).slice(0, 0);
    },
  },
  dreidel: {
    w: 3.8, h: 4.8, grip: [0, -2.4],
    draw: o => {
      const c = col(o, P.blue);
      return ln(0, -3.6, 0, -4.8, 0.9) + poly([[-1.8, -3.6], [0.2, -3.6], [0.2, -1], [-1.8, -1]], c, { sw: 0.7 }) + poly([[0.2, -3.6], [1.8, -3.8], [1.8, -1.2], [0.2, -1]], dk(c, 0.25), { sw: 0.7 })
        + poly([[-1.8, -3.6], [-0.2, -3.9], [1.8, -3.8], [0.2, -3.6]], lt(c, 0.3), { sw: 0.5 }) + path('M-1.8 -1L0 0L1.8 -1.2L0.2 -1Z', c, { sw: 0.7 })
        + text(-0.8, -1.6, 'ש', { size: 2, fill: P.white, font: 'serif', weight: 'bold' }) + text(1, -1.7, 'נ', { size: 1.4, fill: P.white, font: 'serif' });
    },
  },
  'easter-basket': {
    w: 15, h: 16, grip: [0, -15.4], label: 'Easter basket',
    draw: o => {
      const c = col(o, P.mustard);
      return capsule(arc(0, -7.6, 6, 7.8, 180, 360, 12), 0.8, c)
        + ellipse(-3, -8, 1.6, 2, P.pink, { sw: 0.7 }) + ellipse(0.4, -8.6, 1.6, 2.1, P.sky, { sw: 0.7 }) + ellipse(3.4, -8, 1.5, 2, P.yellow, { sw: 0.7 }) + path('M-1.2 -8.4L-0.4 -9L0.4 -8.4L1.2 -9L2 -8.4', 'none', { sw: 0.4 })
        + rep(16, i => path(`M${-6.4 + i * 0.85} -7Q${-6.2 + i * 0.85 + (i % 2 ? 0.5 : -0.5)} -8 ${-6.3 + i * 0.85 + (i % 3 - 1) * 0.6} -9`, 'none', { sw: 0.6, stroke: P.green }))
        + poly([[-6.4, -7.4], [6.4, -7.4], [5.2, 0], [-5.2, 0]], c) + rep(4, i => ln(-6.2, -6 + i * 1.6, 6.2, -6 + i * 1.6, 0.5, dk(c, 0.3))) + rep(9, i => ln(-5 + i * 1.25, -7.4, -4.2 + i * 1.05, 0, 0.4, dk(c, 0.3)))
        + rect(-6.8, -8, 13.6, 1.2, c, { rx: 0.5 }) + path('M3.6 -6.4Q5 -7.8 5.4 -5.6Q6.8 -6 6 -4.4', 'none', { sw: 0.8, stroke: P.pink });
    },
  },
  'rangoli-tray': {
    w: 18, h: 6, grip: [-8, -2], label: 'rangoli tray',
    draw: o => {
      const c = col(o, P.mustard);
      return path('M-8.8 -3L-8.8 -1.6Q0 2 8.8 -1.6L8.8 -3', c, { sw: 0.9 }) + ellipse(0, -3, 8.8, 3, c, { sw: 0.9 }) + ellipse(0, -3, 7.8, 2.5, P.white, { sw: 0.5 })
        + ellipse(0, -3, 6.6, 2.1, P.pink, { sw: 0 }) + rep(12, i => { const a = i * Math.PI / 6; return ellipse(n(Math.cos(a) * 4.6), n(-3 + Math.sin(a) * 1.5), 1, 0.45, i % 2 ? P.green : P.orange, { sw: 0 }); })
        + ellipse(0, -3, 3.4, 1.15, P.yellow, { sw: 0 }) + rep(8, i => { const a = i * Math.PI / 4; return ellipse(n(Math.cos(a) * 2.2), n(-3 + Math.sin(a) * 0.72), 0.55, 0.25, P.blue, { sw: 0 }); })
        + ellipse(0, -3, 0.9, 0.32, P.red, { sw: 0 }) + rep(8, i => { const a = (i + 0.5) * Math.PI / 4; return circle(n(Math.cos(a) * 7.2), n(-3 + Math.sin(a) * 2.3), 0.3, P.white, { sw: 0 }); });
    },
  },
  'ramadan-lantern': {
    w: 12, h: 25, grip: [0, -24.4], label: 'Ramadan lantern',
    draw: o => {
      const c = col(o, P.mustard), gl = [P.red, P.blue, P.green];
      return circle(0, -24, 1, 'none', { sw: 0.7 }) + poly([[0, -23], [4.6, -17.4], [-4.6, -17.4]], c, { sw: 0.9 }) + circle(0, -20, 0.6, P.red, { sw: 0.4 })
        + rect(-5.4, -17.4, 10.8, 1.2, c, { sw: 0.8 }) + poly([[-5, -16.2], [5, -16.2], [4.2, -6], [-4.2, -6]], c, { sw: 0.9 })
        + rep(3, i => { const x0 = -4.6 + i * 3.1; return path(`M${n(x0 + 0.4)} -15.4L${n(x0 + 2.8)} -15.4L${n(x0 + 2.6)} -9Q${n(x0 + 1.6)} -7.4 ${n(x0 + 1.6)} -7.4Q${n(x0 + 0.6)} -9 ${n(x0 + 0.6)} -9Z`, gl[i], { sw: 0.5 }) + circle(n(x0 + 1.6), -12.8, 0.5, P.white, { sw: 0, op: 0.6 }); })
        + circle(0, -11, 1.2, P.glow, { sw: 0, op: 0.7 }) + poly([[-4.2, -6], [4.2, -6], [2.4, -2], [-2.4, -2]], c, { sw: 0.9 }) + rep(5, i => circle(-2 + i, -4, 0.3, INK, { sw: 0 }))
        + poly([[-1.2, -2], [1.2, -2], [0, 0]], c, { sw: 0.7 }) + star(0, -17.9, 0, c).slice(0, 0);
    },
  },
  shofar: {
    w: 26, h: 10, grip: [-4, -4],
    draw: () => {
      const cl = smooth([[-12, -3.6], [-6, -2], [2, -2.6], [7, -5], [9.6, -8.4], [12.4, -7.6]], 6);
      return poly(tube(cl, lerpW(cl.length, 1, 4.4, 1.4)), mix(P.sand, P.wood, 0.3), { sw: 1.1 }) + rep(9, i => { const p = cl[3 + i * 2] || cl[cl.length - 2]; return ln(p[0] - 0.4, p[1] - 1.2, p[0] + 0.3, p[1] + 1.2, 0.35, P.woodDark, 0.6); })
        + ellipse(12.4, -7.6, 0.9, 2.2, P.woodDark, { sw: 0.8 }) + circle(-12, -3.6, 0.45, INK, { sw: 0 });
    },
  },
  kinara: {
    w: 22, h: 19, grip: [0, -2],
    draw: o => {
      const cs = [P.red, P.red, P.red, INK, P.green, P.green, P.green];
      return path('M-10.6 -2.4L10.6 -2.4L9 -4.2L-9 -4.2Z', P.wood, { sw: 0.9 }) + rect(-10.6, -2.4, 21.2, 1.6, P.woodDark, { sw: 0.8 }) + rect(-8.6, -0.8, 2, 0.8, P.woodDark, { sw: 0.5 }) + rect(6.6, -0.8, 2, 0.8, P.woodDark, { sw: 0.5 })
        + cs.map((c, i) => { const x = -8.4 + i * 2.8, top = i === 3 ? -16 : -14 + Math.abs(i - 3) * 0.6; return rect(x - 0.9, top + 7, 1.8, -top - 11, P.wood, { sw: 0.7 }) + rect(x - 0.5, top, 1, 7, c, { sw: 0.5 }) + ln(x, top, x, top - 0.5, 0.4) + flame(x, top - 0.4, 2.2); }).join('');
    },
  },
  'marigold-garland': {
    w: 12, h: 30, grip: [0, -29], label: 'marigold garland',
    draw: () => arc(0, -16, 4.6, 12.6, -80, 260, 26).map(([x, y], i) => circle(x, y, 1.15, i % 4 === 3 ? P.yellow : P.orange, { sw: 0.6 }) + circle(x, y, 0.45, 'none', { sw: 0.35, op: 0.5 })).join('')
      + circle(0, -2.2, 1.6, P.red, { sw: 0.7 }) + rep(5, i => ln(-0.8 + i * 0.4, -0.8, -1 + i * 0.5, 0, 0.5, P.red)) + rect(-0.5, -29.6, 1, 1.4, P.green, { sw: 0.5 }),
  },
  'prayer-candle': {
    w: 3.8, h: 13, grip: [0, -5], label: 'devotional candle',
    draw: o => {
      const c = col(o, P.red), gl = lt(P.sky, 0.7);
      return rect(-1.8, -11, 3.6, 11, gl, { rx: 0.3 }) + rect(-1.5, -10.6, 3, 10.2, c, { sw: 0, op: 0.85 })
        + rect(-1.8, -8.4, 3.6, 5.6, P.white, { sw: 0.6 }) + star(0, -6.4, 1, P.mustard, { sw: 0.4 }) + path('M-1.2 -3.8Q0 -4.6 1.2 -3.8', 'none', { sw: 0.4, stroke: P.green })
        + rep(3, i => circle(-1 + i, -4.6 + (i === 1 ? -0.4 : 0), 0.3, P.rose, { sw: 0 })) + ln(-1.3, -10.4, -1.3, -9, 0.5, P.white, 0.7)
        + ln(0, -11, 0, -11.4, 0.4) + flame(0, -11.2, 1.8);
    },
  },
  // ---- holiday and party ------------------------------------------------
  'christmas-tree': {
    w: 52, h: 92, grip: [-20, -30], ground: true, label: 'Christmas tree',
    draw: o => {
      const c = col(o, P.green), d = dk(c, 0.25), r = (i, k) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
      const tier = (y, w, h) => path(`M0 ${y - h}L${-w * 0.55} ${y - h * 0.35}L${-w * 0.4} ${y - h * 0.38}L${-w} ${y}Q${-w * 0.5} ${y + 2} 0 ${y + 1}Q${w * 0.5} ${y + 2} ${w} ${y}L${w * 0.4} ${y - h * 0.38}L${w * 0.55} ${y - h * 0.35}Z`, c, { sw: 1.3 })
        + path(`M${-w * 0.7} ${y - 1}Q${-w * 0.3} ${y - 2} ${-w * 0.1} ${y - h * 0.4}M${w * 0.6} ${y - 1}Q${w * 0.35} ${y - 2} ${w * 0.15} ${y - h * 0.3}`, 'none', { sw: 0.6, stroke: d });
      const balls = [[-14, -18, P.red], [10, -16, P.mustard], [-3, -26, P.blue], [16, -22, P.red], [-18, -12, P.blue], [4, -40, P.red], [-9, -44, P.mustard], [11, -46, P.blue], [-2, -58, P.mustard], [6, -60, P.red], [-6, -68, P.blue], [1, -76, P.red], [-20, -13, P.mustard], [20, -14, P.blue]];
      return rect(-3, -10, 6, 6, P.woodDark, { sw: 1 }) + path('M-9 0L9 0L7 -5L-7 -5Z', P.red, { sw: 1 }) + ln(-8, -2.4, 8, -2.4, 0.6, P.white)
        + tier(-9, 25, 26) + tier(-28, 19, 26) + tier(-47, 14, 24) + tier(-64, 9, 20)
        + path('M-20 -14Q0 -6 20 -16M-15 -33Q0 -26 15 -35M-11 -51Q0 -46 11 -53M-7 -68Q0 -64 6 -70', 'none', { sw: 1.4, stroke: P.white, dash: '0.2 2.2' })
        + path('M-20 -14Q0 -6 20 -16M-15 -33Q0 -26 15 -35M-11 -51Q0 -46 11 -53M-7 -68Q0 -64 6 -70', 'none', { sw: 1, stroke: P.glow, dash: '0.2 2.2' })
        + balls.map(([x, y, cc]) => circle(x, y, 1.7, cc, { sw: 0.8 }) + rect(x - 0.5, y - 2.4, 1, 0.8, P.steel, { sw: 0.4 }) + circle(x - 0.6, y - 0.5, 0.4, P.white, { sw: 0, op: 0.6 })).join('')
        + star(0, -85.4, 4.4, P.yellow, { sw: 1 }) + rep(0, i => r(i, 1));
    },
  },
  wreath: {
    w: 30, h: 32, grip: [0, -30], label: 'wreath',
    draw: o => {
      const c = col(o, P.green);
      return ln(0, -31.6, 0, -29, 0.6) + circle(0, -15, 13.4, c, { sw: 1.2 }) + circle(0, -15, 7, P.cream, { sw: 1.2 })
        + rep(28, i => { const a = i * Math.PI * 2 / 28, rr = 10.2 + (i % 3) * 1.3; return ellipse(n(Math.cos(a) * rr), n(-15 + Math.sin(a) * rr), 2.2, 1, i % 2 ? dk(c, 0.2) : lt(c, 0.2), { sw: 0.5, tf: `rotate(${n(i * 360 / 28 + 60)} ${n(Math.cos(a) * rr)} ${n(-15 + Math.sin(a) * rr)})` }); })
        + [[-7, -22], [7.6, -21], [-9.4, -9], [9.6, -10], [0.4, -25.6], [-2, -4.6], [4, -4.8]].map(([x, y]) => circle(x, y, 0.9, P.red, { sw: 0.5 }) + circle(x + 1.1, y + 0.6, 0.8, P.red, { sw: 0.5 })).join('')
        + path('M0 -3L-4.6 -6.4L-4.6 -0.6ZM0 -3L4.6 -6.4L4.6 -0.6Z', P.red, { sw: 0.9 }) + path('M-1 -2.4L-3 3.6L-1.6 3L-0.6 4ZM1 -2.4L3 3.6L1.6 3L0.6 4Z', P.red, { sw: 0.8 }) + rect(-1.1, -4.1, 2.2, 2.2, P.red, { sw: 0.8, rx: 0.4 });
    },
  },
  ornament: {
    w: 5, h: 8, grip: [0, -7.8], label: 'Christmas ornament',
    draw: o => {
      const c = col(o, P.red);
      return path('M0 -6.6Q-0.6 -7.6 0 -8Q0.6 -7.6 0 -6.6', 'none', { sw: 0.4 }) + rect(-0.6, -6.6, 1.2, 0.8, P.mustard, { sw: 0.5 })
        + circle(0, -3.5, 2.5, c, { sw: 0.9 }) + path('M-2.4 -4Q0 -3 2.4 -4', 'none', { sw: 0.7, stroke: P.white }) + path('M-2.3 -2.6Q0 -1.6 2.3 -2.6', 'none', { sw: 0.4, stroke: P.mustard })
        + circle(-1, -4.6, 0.5, P.white, { sw: 0, op: 0.6 });
    },
  },
  'ornament-string': {
    w: 30, h: 12, grip: [-14, -11], label: 'string of ornaments',
    draw: () => {
      const pts = arc(0, -14, 14, 10, 160, 20, 12), cs = [P.red, P.mustard, P.blue, P.green];
      return path(`M${pts.map(p => p.join(' ')).join('L')}`, 'none', { sw: 0.6 }) + capsule([pts[0], [-14.6, -11]], 0.3, P.mustard)
        + pts.slice(1, -1).map(([x, y], i) => (i % 2 ? circle(x, y + 1.6, 1.3, cs[i % 4], { sw: 0.6 }) + rect(x - 0.35, y + 0.1, 0.7, 0.4, P.steel, { sw: 0.3 }) : star(x, y + 1.4, 1.3, P.yellow, { sw: 0.5 }))).join('');
    },
  },
  'string-lights': {
    w: 32, h: 7, grip: [-15, -6],
    draw: () => {
      const pts = arc(0, -10, 15, 8, 165, 15, 14), cs = [P.red, P.yellow, P.blue, P.green, P.orange];
      return path(`M${pts.map(p => p.join(' ')).join('L')}`, 'none', { sw: 0.6, stroke: P.dark }) + rect(-16.4, -7.6, 1.6, 2, P.dark, { sw: 0.5 })
        + pts.slice(1, -1).map(([x, y], i) => rect(x - 0.4, y, 0.8, 0.7, P.dark, { sw: 0.3 }) + ellipse(x, y + 1.7, 0.6, 1.1, cs[i % 5], { sw: 0.5 }) + circle(x, y + 1.9, 1.6, P.glow, { sw: 0, op: 0.35 })).join('');
    },
  },
  'jack-o-lantern': {
    w: 14, h: 12, grip: [0, -11], label: "jack-o'-lantern",
    draw: o => {
      const c = col(o, P.orange);
      return path('M0 -9.6Q-0.4 -11.2 0.8 -12', 'none', { sw: 2.2 }) + path('M0 -9.6Q-0.4 -11.2 0.8 -12', 'none', { sw: 1, stroke: P.green })
        + path('M0 -9.6Q-3 -10.4 -5.4 -8.6Q-7.4 -6.6 -6.6 -3.2Q-5.6 0 -2.6 0Q-1.2 0.2 0 -0.2Q1.2 0.2 2.6 0Q5.6 0 6.6 -3.2Q7.4 -6.6 5.4 -8.6Q3 -10.4 0 -9.6Z', c, { sw: 1.1 })
        + path('M-2.4 -0.2Q-4.6 -4.8 -2.6 -9.6M2.4 -0.2Q4.6 -4.8 2.6 -9.6M-4.8 -0.8Q-7 -5 -5 -8.8M4.8 -0.8Q7 -5 5 -8.8', 'none', { sw: 0.5, op: 0.45 })
        + poly([[-4.4, -5.6], [-2.6, -7.8], [-1.4, -5.6]], P.glow, { sw: 0.7 }) + poly([[4.4, -5.6], [2.6, -7.8], [1.4, -5.6]], P.glow, { sw: 0.7 }) + poly([[-0.6, -4.2], [0.6, -4.2], [0, -5.2]], P.glow, { sw: 0.6 })
        + path('M-5 -3.4Q0 0 5 -3.4L3.8 -2.4L3 -3L2 -1.8L1 -2.6L0 -1.4L-1 -2.6L-2 -1.8L-3 -3L-3.8 -2.4Z', P.glow, { sw: 0.7 });
    },
  },
  'trick-or-treat-pail': {
    w: 10, h: 13, grip: [0, -12.4], label: 'trick-or-treat pail',
    draw: o => {
      const c = col(o, P.orange);
      return capsule(arc(0, -6, 4.6, 6.4, 180, 360, 10), 0.4, P.dark) + rect(-3, -8.8, 1.6, 1.2, P.red, { sw: 0.4, tf: 'rotate(-20 -2 -8)' }) + rect(0.4, -9.2, 1.4, 1.4, P.plum, { sw: 0.4 }) + rect(2, -8.8, 1.8, 0.9, P.yellow, { sw: 0.4 })
        + path('M-4.6 -8Q-5.4 0 0 0Q5.4 0 4.6 -8Z', c, { sw: 1 }) + ellipse(0, -8, 4.6, 0.9, dk(c, 0.3), { sw: 0.8 })
        + poly([[-2.8, -5], [-1.6, -6.6], [-0.8, -5]], INK, { sw: 0 }) + poly([[2.8, -5], [1.6, -6.6], [0.8, -5]], INK, { sw: 0 })
        + path('M-3.2 -3.2Q0 -0.8 3.2 -3.2L2 -2.8L1.4 -3.2L0.6 -2.4L0 -3L-0.6 -2.4L-1.4 -3.2L-2 -2.8Z', INK, { sw: 0 });
    },
  },
  'foil-balloon': {
    w: 11, h: 42, grip: [0, -4], label: 'birthday balloon',
    draw: o => {
      const c = col(o, P.steel);
      return rect(-1.2, -1.6, 2.4, 1.6, P.pink, { sw: 0.6, rx: 0.3 }) + path('M0 -1.6Q-2 -14 1 -22Q2 -26 0 -31', 'none', { sw: 0.5, stroke: P.red })
        + star(0, -35, 7, c, { sw: 1.1 }, 5, 0.5) + star(0, -35, 5.4, 'none', { sw: 0.5, stroke: P.white }, 5, 0.5)
        + text(0, -34.6, 'HAPPY', { size: 1.5, weight: 'bold', fill: P.red }) + text(0, -33, 'B-DAY', { size: 1.3, weight: 'bold', fill: P.red }) + path('M-1.4 -39.4Q-0.8 -40.6 -0.2 -41', 'none', { sw: 0.8, stroke: P.white, op: 0.8 });
    },
  },
  'party-hat': {
    w: 6, h: 9.6, grip: [0, -2], label: 'party hat',
    draw: o => {
      const c = col(o, P.blue);
      return poly([[-3, -0.6], [3, -0.6], [0, -8.4]], c) + path('M-2.2 -2.6L2.3 -2.6M-1.4 -4.6L1.5 -4.6M-0.7 -6.6L0.8 -6.6', 'none', { sw: 0.9, stroke: P.yellow })
        + rep(3, i => circle(-1.6 + i * 1.6, -1.6, 0.35, P.pink, { sw: 0 })) + ellipse(0, -0.6, 3, 0.6, P.yellow, { sw: 0.7 })
        + rep(5, i => ln(0, -8.4, -1.2 + i * 0.6, -9.6, 0.5, [P.red, P.yellow, P.green, P.pink, P.white][i]));
    },
  },
  'gift-box': {
    w: 11, h: 12, grip: [0, -4], label: 'gift box',
    draw: o => {
      const c = col(o, P.red), rb = P.mustard;
      return poly([[-4.6, -7.4], [-3, -8.6], [5.6, -8.6], [4, -7.4]], lt(c, 0.25), { sw: 0.9 }) + poly([[4, -7.4], [5.6, -8.6], [5.6, -1], [4, 0]], dk(c, 0.2), { sw: 0.9 })
        + rect(-4.6, -7.4, 8.6, 7.4, c) + rect(-0.9, -7.4, 1.8, 7.4, rb, { sw: 0.6 }) + poly([[4, -4], [5.6, -4.8], [5.6, -3.8], [4, -3]], rb, { sw: 0.5 })
        + poly([[-0.9, -7.4], [0.9, -7.4], [2.2, -8.6], [0.6, -8.6]], rb, { sw: 0.5 })
        + path('M0.6 -8.2Q-3.6 -11.6 -2.8 -8.6Q-2.4 -7.8 0.6 -8.2ZM0.6 -8.2Q4.8 -11.6 4.2 -8.6Q3.8 -7.6 0.6 -8.2Z', rb, { sw: 0.7 }) + circle(0.6, -8.2, 0.6, rb, { sw: 0.6 })
        + path('M0 -8Q-1.4 -6 -2.4 -5.2M1.2 -8Q2.2 -6.4 2.8 -5.6', 'none', { sw: 0.9, stroke: rb }).slice(0, 0);
    },
  },
  pinata: {
    w: 20, h: 30, grip: [0, -29.4], label: 'piñata',
    draw: o => {
      const c = col(o, P.pink), cs = [P.yellow, P.blue, P.green, P.orange, P.red];
      const cone = (a, i) => { const ca = Math.cos(a), sa = Math.sin(a), x0 = 4.4 * ca, y0 = -16 + 4.4 * sa, x1 = 10.4 * ca, y1 = -16 + 10.4 * sa;
        return poly([[n(x0 - sa * 2.4), n(y0 + ca * 2.4)], [n(x1), n(y1)], [n(x0 + sa * 2.4), n(y0 - ca * 2.4)]], cs[i % 5], { sw: 0.8 })
          + rep(4, j => ln(x1 - ca * 0.2, y1 - sa * 0.2, n(x1 + ca * 1 + (j - 1.5) * sa * 0.6), n(y1 + sa * 1 - (j - 1.5) * ca * 0.6) + 0, 0.5, cs[(i + j + 1) % 5])); };
      return ln(0, -30, 0, -23, 0.5) + rep(5, i => cone((-90 + i * 72 + 36 + 180) * Math.PI / 180, i + 2)) + rep(5, i => cone((-90 + i * 72) * Math.PI / 180, i))
        + circle(0, -16, 5.6, c, { sw: 1 }) + rep(4, i => path(`M${-4.6} ${-18.6 + i * 1.6}Q0 ${-17.6 + i * 1.6} 4.6 ${-18.6 + i * 1.6}`, 'none', { sw: 0.4, op: 0.5 }));
    },
  },
  sparkler: {
    w: 8, h: 18, grip: [0, -3],
    draw: () => ln(0, 0, 0, -12, 0.6, P.steel) + capsule([[0, -6], [0, -12]], 0.4, P.dark)
      + rep(14, i => { const a = i * 2 * Math.PI / 14, l = 2 + (i % 3) * 1.3; return ln(n(Math.cos(a) * 0.8), n(-13.4 + Math.sin(a) * 0.8), n(Math.cos(a) * l), n(-13.4 + Math.sin(a) * l), 0.4, i % 2 ? P.yellow : P.orange); })
      + circle(0, -13.4, 1.2, P.glow, { sw: 0.5 }) + rep(6, i => circle(n(Math.cos(i) * 4.2), n(-13.4 + Math.sin(i * 1.7) * 4), 0.3, P.yellow, { sw: 0 })),
  },
  'striped-flag': {
    w: 12, h: 20, grip: [0, -4], label: 'flag on a stick',
    draw: o => {
      const c = col(o, P.red);
      return capsule([[0, 0], [0, -19]], 0.4, P.wood) + circle(0, -19.4, 0.6, P.mustard, { sw: 0.5 })
        + path('M0.4 -18.6Q4 -19.6 7 -18.4Q9.4 -17.6 11.4 -18.4L11.4 -11.4Q9.4 -10.6 7 -11.4Q4 -12.6 0.4 -11.6Z', P.white, { sw: 0.8 })
        + rep(3, i => { const y = -17.6 + i * 2.4, h = 1.2; return path(`M0.4 ${n(y)}Q4 ${n(y - 1)} 7 ${n(y + 0.2)}Q9.4 ${n(y + 1)} 11.4 ${n(y + 0.2)}L11.4 ${n(y + 0.2 + h)}Q9.4 ${n(y + 1 + h)} 7 ${n(y + 0.2 + h)}Q4 ${n(y - 1 + h)} 0.4 ${n(y + h)}Z`, c, { sw: 0 }); })
        + path('M0.4 -18.6Q4 -19.6 7 -18.4Q9.4 -17.6 11.4 -18.4L11.4 -11.4Q9.4 -10.6 7 -11.4Q4 -12.6 0.4 -11.6Z', 'none', { sw: 0.8 });
    },
  },
  'confetti-popper': {
    w: 10, h: 12, grip: [-2, -2], label: 'confetti popper',
    draw: o => {
      const c = col(o, P.blue), cs = [P.red, P.yellow, P.green, P.pink, P.orange, P.sky];
      return rot(-20, -2, -3, rect(-3.2, -6, 2.8, 6, c, { rx: 0.3 }) + rect(-3.2, -6, 2.8, 1, P.yellow, { sw: 0.5 }) + rep(3, i => ln(-3, -4.6 + i * 1.4, -0.6, -4.2 + i * 1.4, 0.6, P.white)) + ln(-1.8, 0, -1.8, 1.4, 0.5))
        + rep(16, i => { const a = (-150 + i * 9) * Math.PI / 180, l = 3.4 + (i * 1.7) % 5; const x = n(-0.6 + Math.cos(a) * l), y = n(-7.6 + Math.sin(a) * l);
          return i % 3 ? rect(x, y, 0.8, 0.5, cs[i % 6], { sw: 0.3, tf: `rotate(${i * 37} ${x} ${y})` }) : path(`M${x} ${y}q0.5 -0.6 1 0t1 0`, 'none', { sw: 0.5, stroke: cs[i % 6] }); });
    },
  },
  'party-horn': {
    w: 12, h: 3, grip: [-4.4, -1.4], label: 'party horn',
    draw: o => {
      const c = col(o, P.green);
      return rect(-5.6, -2, 3, 1.4, P.yellow, { rx: 0.3, sw: 0.7 }) + path('M-2.6 -2.2L2.4 -2.6L2.4 -0.2L-2.6 -0.4Z', c, { sw: 0.8 })
        + path('M2.4 -2.6L4.4 -2.6Q6 -2.6 6 -1.4Q6 -0.2 4.6 -0.2L2.4 -0.2', c, { sw: 0.8 }) + circle(4.6, -1.4, 0.6, 'none', { sw: 0.4 })
        + rep(3, i => ln(-2 + i * 1.6, -2.3, -2 + i * 1.6, -0.3, 0.5, P.white)) + rep(4, i => ln(-6 + i * 0.4, -2.6, -6.6 + i * 0.6, -2.8 - i * 0.2, 0.4, P.red)).slice(0, 0);
    },
  },
  // ---- art and hobby ----------------------------------------------------
  easel: {
    w: 34, h: 78, grip: [-10, -40], ground: true, label: 'easel with canvas',
    draw: o => {
      const W = P.wood, D = P.woodDark;
      return capsule([[0, -76], [0, -2]], 1, D) + capsule([[-1, -74], [-14, 0]], 1.3, W) + capsule([[1, -74], [14, 0]], 1.3, W)
        + rect(-1.6, -77.4, 3.2, 3.4, W, { sw: 0.8 }) + rect(-15, -34, 30, 2.2, W, { sw: 0.9 }) + rect(-15, -35.4, 2, 1.6, W, { sw: 0.6 })
        + rect(-14, -70, 28, 35.6, P.white, { sw: 1.2 }) + rect(-14, -70, 28, 35.6, P.sky, { sw: 0, op: 0.6 })
        + poly([[-14, -44], [-6, -55], [0, -48], [5, -57], [14, -46], [14, -34.4], [-14, -34.4]], P.sage, { sw: 0.8 }) + circle(6, -62, 3.4, P.yellow, { sw: 0.8 })
        + path('M-11 -40Q-4 -38 2 -40Q8 -42 12 -39', 'none', { sw: 0.8, stroke: P.blue }) + rect(-14, -70, 28, 35.6, 'none', { sw: 1.2 })
        + rect(-1.4, -72.4, 2.8, 2.6, W, { sw: 0.7 }) + path('M-4 -64Q-8 -65 -9 -60', 'none', { sw: 0.4 });
    },
  },
  sketchbook: {
    w: 12, h: 11, grip: [-4, -4],
    draw: o => {
      const c = col(o, INK);
      return rect(-5.8, -10.4, 11.6, 10.4, c, { rx: 0.4 }) + rect(-5.4, -10, 11, 9.8, P.white, { sw: 0.6 })
        + rep(11, i => ellipse(-4.6 + i * 0.92, -10.4, 0.3, 0.6, 'none', { sw: 0.4, stroke: P.steel }))
        + circle(-1.2, -5.6, 2.4, 'none', { sw: 0.4 }) + path('M-3.6 -5.6Q-1.2 -4.6 1.2 -5.6M-1.2 -8Q-2.2 -5.6 -1.2 -3.2', 'none', { sw: 0.3, op: 0.6 })
        + path('M-4.4 -2.4Q-2 -3 1 -2.6Q3 -2.4 4.4 -2.6', 'none', { sw: 0.35 }) + rep(5, i => ln(-3.4 + i * 0.6, -3.8, -3 + i * 0.6, -2.7, 0.25, undefined, 0.6))
        + rot(30, 3, -6, rect(2.6, -9.4, 0.7, 6, P.dark, { sw: 0.5 }) + poly([[2.6, -3.4], [3.3, -3.4], [2.95, -2.4]], P.sand, { sw: 0.4 }));
    },
  },
  'paint-palette': {
    w: 15, h: 11, grip: [-4, -4], label: 'paint palette',
    draw: () => path('M-6.8 -4Q-7.4 -10 -1 -10.4Q6.6 -10.8 7 -5.4Q7.2 -1.2 3 -0.4Q0 0 -0.6 -1.8Q-1.2 -3.4 -3 -2.4Q-6.2 -1 -6.8 -4Z', mix(P.wood, P.sand, 0.4), { sw: 1 })
      + ellipse(-3.6, -4.6, 1.2, 0.9, P.cream, { sw: 0.8 })
      + [[-4.6, -8.2, P.red], [-1.6, -9, P.yellow], [1.6, -9, P.blue], [4.4, -7.6, P.green], [5, -4.4, P.white], [2.4, -2.6, INK]].map(([x, y, c]) => path(`M${x - 1} ${y + 0.4}Q${x - 1.2} ${y - 0.8} ${x} ${y - 0.8}Q${x + 1.2} ${y - 0.6} ${x + 0.9} ${y + 0.4}Q${x} ${y + 0.9} ${x - 1} ${y + 0.4}Z`, c, { sw: 0.5 })).join('')
      + path('M-0.6 -6Q0.6 -5 1.4 -6Q0.6 -4.4 -0.6 -6Z', P.orange, { sw: 0.4 })
      + capsule([[-1, -1.6], [5, -8.8]], 0.6, P.red) + rect(4.7, -9.8, 0.9, 1.6, P.steel, { sw: 0.4, tf: 'rotate(40 5.1 -9)' }) + path('M5.6 -9.8L6.6 -10.9L6 -9.2Z', P.blue, { sw: 0.4 }),
  },
  'paint-tubes': {
    w: 11, h: 6, grip: [0, -2], label: 'paint tubes',
    draw: () => {
      const tube_ = (x, y, d, c) => rot(d, x, y, path(`M${x - 4} ${y - 0.5}L${x - 4} ${y + 0.5}L${x + 2} ${y + 1}L${x + 2} ${y - 1}Z`, P.white, { sw: 0.6 }) + rect(x - 1.4, y - 0.95, 3.4, 1.9, c, { sw: 0 }) + path(`M${x - 4} ${y - 0.5}L${x - 4} ${y + 0.5}L${x + 2} ${y + 1}L${x + 2} ${y - 1}Z`, 'none', { sw: 0.6 })
        + rect(x + 2, y - 0.6, 0.6, 1.2, P.steel, { sw: 0.4 }) + rect(x + 2.6, y - 0.8, 1.2, 1.6, INK, { sw: 0.4, rx: 0.2 }) + ln(x - 3.8, y - 0.5, x - 3.8, y + 0.5, 0.6, P.gray));
      return tube_(0, -1.1, 0, P.blue) + tube_(-0.4, -3, -8, P.red) + tube_(0.6, -4.6, 10, P.yellow);
    },
  },
  'spray-paint': {
    w: 4, h: 12, grip: [0, -5], label: 'spray paint can',
    draw: o => {
      const c = col(o, P.green);
      return rect(-1.8, -9.6, 3.6, 9.6, P.steel, { rx: 0.4 }) + rect(-1.8, -8, 3.6, 6.6, c, { sw: 0.6 }) + path('M-1.8 -6Q0 -4.6 1.8 -6.4', 'none', { sw: 0.8, stroke: P.white })
        + path('M-1.8 -9.6Q0 -11 1.8 -9.6', P.steel, { sw: 0.6 }) + rect(-1.3, -11.6, 2.6, 1.6, c, { rx: 0.4, sw: 0.7 }) + rect(-0.3, -12, 0.8, 0.6, P.white, { sw: 0.4 })
        + ln(-1.3, -8.8, -1.3, -0.8, 0.5, P.white, 0.6) + rep(3, i => circle(-0.8 + i * 0.8, -2.4, 0.15, P.white, { sw: 0 }));
    },
  },
  'yarn-and-needles': {
    w: 11, h: 9, grip: [0, -3], label: 'yarn and knitting needles',
    draw: o => {
      const c = col(o, P.rose);
      return capsule([[-5, -8.6], [4.8, -1.4]], 0.4, P.steel) + capsule([[5, -8.4], [-4.6, -1.6]], 0.4, P.steel) + circle(-5.2, -8.8, 0.6, P.red, { sw: 0.4 }) + circle(5.2, -8.6, 0.6, P.red, { sw: 0.4 })
        + circle(0, -3.6, 3.6, c, { sw: 1 }) + rep(4, i => path(`M${-3.2 + i * 0.3} ${-5.6 + i * 1.2}Q0 ${-7.8 + i * 1.8} ${3.2 - i * 0.2} ${-4.6 + i * 1.4}`, 'none', { sw: 0.45, stroke: dk(c, 0.3) }))
        + rep(3, i => path(`M${-2.6 + i * 1.6} -0.6Q${-1.8 + i * 1.2} -3.6 ${-0.6 + i * 1.6} -6.8`, 'none', { sw: 0.4, stroke: dk(c, 0.3) })) + path('M3.4 -2.6Q5.6 -1.4 5 0', 'none', { sw: 0.5, stroke: c });
    },
  },
  'crochet-hook': {
    w: 10, h: 7, grip: [3.6, -5.8], label: 'crochet hook and work',
    draw: o => {
      const c = col(o, P.teal);
      return rect(-5, -4.4, 6.4, 4.4, c, { rx: 0.3 }) + rep(4, i => rep(6, j => ellipse(-4.4 + j * 1.05, -3.8 + i * 1.05, 0.45, 0.45, 'none', { sw: 0.35, stroke: dk(c, 0.35) })))
        + path('M1.4 -4.2Q1.8 -5 2.2 -4.4', 'none', { sw: 0.6, stroke: c }) + capsule([[1.8, -4.6], [4.8, -6.6]], 0.5, P.mustard) + path('M1.6 -4.4Q1.4 -5.2 2 -5', 'none', { sw: 0.5 })
        + rect(2.8, -5.8, 1.4, 1, P.plum, { sw: 0.4, tf: 'rotate(-34 3.5 -5.3)' });
    },
  },
  'sewing-kit': {
    w: 15, h: 8, grip: [0, -3], label: 'sewing kit',
    draw: o => {
      const c = col(o, P.blue), sp = (x, cc) => rect(x - 0.9, -6.4, 1.8, 0.5, P.wood, { sw: 0.4 }) + rect(x - 0.75, -5.9, 1.5, 2.4, cc, { sw: 0.5 }) + rect(x - 0.9, -3.5, 1.8, 0.5, P.wood, { sw: 0.4 });
      return rect(-7, -8.4, 14, 5, lt(c, 0.25), { sw: 0.8, rx: 0.6 }) + rect(-6.2, -7.8, 12.4, 3.8, lt(c, 0.6), { sw: 0.4, rx: 0.4 }) + path('M-7.2 -3.2L-7.2 -0.8Q-7.2 0 -6.4 0L6.4 0Q7.2 0 7.2 -0.8L7.2 -3.2Z', c, { sw: 0.9 })
        + rect(-7.2, -3.6, 14.4, 0.8, lt(c, 0.25), { sw: 0.7 }) + sp(-4.6, P.red) + sp(-2.4, P.yellow) + sp(-0.2, P.white)
        + circle(3.8, -4.6, 1.8, P.red, { sw: 0.7 }) + path('M2.4 -5.4Q3.8 -3.8 5.2 -5.4', 'none', { sw: 0.35 }) + ln(3, -6, 2.4, -7.6, 0.4, P.steel) + circle(2.4, -7.7, 0.3, P.yellow, { sw: 0.3 }) + ln(4.6, -6, 5.4, -7.2, 0.4, P.steel) + circle(5.4, -7.3, 0.3, P.blue, { sw: 0.3 })
        + circle(-6, -5.2, 0.55, 'none', { sw: 0.4, stroke: P.steel }) + circle(-5.2, -5.2, 0.55, 'none', { sw: 0.4, stroke: P.steel }).slice(0, 0)
        + ln(-6.6, -3.6, 6.6, -3.6, 0.4, undefined, 0).slice(0, 0) + rep(5, i => circle(-5.6 + i * 2.8, -1.6, 0.35, P.white, { sw: 0 }));
    },
  },
  quilt: {
    w: 20, h: 9, grip: [0, -4], label: 'folded quilt',
    draw: o => {
      const cs = [P.red, P.cream, P.blue, P.mustard, P.sage, P.rose];
      const fold = (y, h, k) => rect(-9.6, y, 19.2, h, P.cream, { rx: 1 }) + rep(8, i => rect(n(-9.2 + i * 2.3), y + 0.4, 2.3, h - 0.8, cs[(i + k) % 6], { sw: 0.3 }))
        + rep(8, i => i % 2 ? poly(at([[0, -0.7], [0.7, 0], [0, 0.7], [-0.7, 0]], -8.05 + i * 2.3, y + h / 2), P.white, { sw: 0.3 }) : '') + rect(-9.6, y, 19.2, h, 'none', { rx: 1 })
        + ln(-9.2, y + 0.4, 9.2, y + 0.4, 0.3, undefined, 0.5, '0.5 0.4');
      return fold(-2.8, 2.8, 0) + fold(-5.6, 2.8, 2) + fold(-8.4, 2.8, 4);
    },
  },
  'camera-bag': {
    w: 15, h: 18, grip: [0, -17], label: 'camera bag',
    draw: o => {
      const c = col(o, P.dark);
      return capsule([[-6, -8], [-2.6, -17], [2.6, -17], [6, -8]], 0.8, INK) + rect(-6.6, -10, 13.2, 10, c, { rx: 1.2 }) + path('M-6.6 -9Q0 -11.2 6.6 -9L6.6 -5Q0 -6.4 -6.6 -5Z', dk(c, 0.2), { sw: 0.8 })
        + rect(-1.2, -6.2, 2.4, 1.6, P.steel, { sw: 0.5, rx: 0.3 }) + rect(-5.4, -4, 3.4, 3.2, dk(c, 0.15), { sw: 0.6, rx: 0.4 }) + rect(2, -4, 3.4, 3.2, dk(c, 0.15), { sw: 0.6, rx: 0.4 })
        + ln(-6, -0.8, 6, -0.8, 0.35, P.gray, 0.6, '0.6 0.4') + rect(-2, -2.8, 4, 1.2, P.red, { sw: 0.4 });
    },
  },
  'film-roll': {
    w: 6, h: 4, grip: [0, -1.8], label: 'roll of film',
    draw: () => rect(0.6, -3.2, 4.8, 2.2, P.orange, { sw: 0.5 }) + rep(6, i => rect(0.9 + i * 0.75, -3, 0.4, 0.35, P.cream, { sw: 0 })) + rep(6, i => rect(0.9 + i * 0.75, -1.55, 0.4, 0.35, P.cream, { sw: 0 }))
      + rect(-2.4, -3.8, 3.4, 3.8, P.dark, { rx: 0.3 }) + rect(-2.4, -3, 3.4, 2.2, P.yellow, { sw: 0.5 }) + text(-0.7, -1.4, '400', { size: 1.1, weight: 'bold' })
      + rect(-1.4, -4.4, 1.4, 0.6, P.dark, { sw: 0.5 }),
  },
  binoculars: {
    w: 8, h: 6, grip: [0, -3],
    draw: o => {
      const c = col(o, P.dark);
      const barrel = x => rect(x - 1.5, -5.4, 3, 5, c, { rx: 0.8 }) + rect(x - 1.5, -3.8, 3, 1.4, dk(c, 0.3), { sw: 0.5 }) + ellipse(x, -0.4, 1.5, 0.5, P.sky, { sw: 0.7 }) + rect(x - 1.1, -6, 2.2, 0.8, INK, { sw: 0.5, rx: 0.3 });
      return barrel(-2.2) + barrel(2.2) + rect(-0.8, -4.6, 1.6, 2.4, c, { sw: 0.6 }) + circle(0, -5.2, 0.7, P.gray, { sw: 0.5 }) + ln(-3, -4.6, -3, -1.2, 0.4, P.white, 0.5);
    },
  },
  telescope: {
    w: 30, h: 68, grip: [-4, -40], ground: true,
    draw: o => {
      const c = col(o, P.white);
      return capsule([[0, -40], [-12, 0]], 0.9, P.dark) + capsule([[0, -40], [12, 0]], 0.9, P.dark) + capsule([[0, -40], [1.4, 0]], 0.9, P.dark) + capsule([[-6.6, -18], [6.6, -18]], 0.5, P.dark)
        + rect(-2, -44, 4, 4, P.dark, { sw: 0.8 }) + rot(-30, 0, -46, rect(-14, -49, 28, 6, c) + rect(-14, -49, 3, 6, P.navy, { sw: 0.8 }) + rect(14, -50, 1.6, 8, P.dark, { sw: 0.8 })
          + rect(-4, -50.6, 6, 1.6, P.dark, { sw: 0.6 }) + rect(-2, -52, 2, 1.6, P.dark, { sw: 0.5 }) + rect(6, -52.6, 6, 2.2, P.dark, { sw: 0.6, rx: 1 }) + ln(-10, -47.6, 12, -47.6, 0.6, P.gray))
        + rect(-1.4, -44, 2.8, -0, P.dark).slice(0, 0);
    },
  },
  'fishing-rod': {
    w: 22, h: 90, grip: [0, -12], label: 'fishing rod',
    draw: o => capsule([[0, -2], [0, -18]], 1.4, P.woodDark) + capsule([[0, -18], [2, -60], [6, -80], [10, -88]], 0.45, P.dark)
      + rect(-0.9, -24, 1.8, 2, P.dark, { sw: 0.5 }) + [[0.7, -34], [2.4, -54], [5.3, -74], [8.6, -85.4]].map(([x, y]) => circle(x, y, 0.5, 'none', { sw: 0.4 })).join('')
      + rect(0.8, -16, 2.4, 1, P.steel, { sw: 0.5 }) + circle(3.4, -15.4, 1.8, P.steel, { sw: 0.7 }) + circle(3.4, -15.4, 0.7, P.dark, { sw: 0.4 }) + capsule([[3.4, -15.4], [5.4, -14]], 0.3, P.dark)
      + path('M3 -17.2L8.6 -85.4Q10 -88 10.4 -88Q11 -70 10.6 -44', 'none', { sw: 0.3, stroke: P.steel }) + circle(10.6, -43, 0.9, P.red, { sw: 0.5 }) + path('M10.6 -42.2Q10.4 -40 11.4 -39.6', 'none', { sw: 0.4, stroke: P.steel }),
  },
  'tackle-box': {
    w: 18, h: 13, grip: [0, -7], label: 'tackle box',
    draw: o => {
      const c = col(o, P.green);
      return poly([[-8, -7], [8, -7], [9.4, -12], [-6.6, -12]], dk(c, 0.15), { sw: 0.9 }) + poly([[-7.2, -7.4], [7.2, -7.4], [8.4, -11.4], [-6, -11.4]], lt(P.sand, 0.4), { sw: 0.6 })
        + rep(3, i => ln(-2.6 + i * 3.2, -7.4, -1.6 + i * 3.4, -11.4, 0.5)) + ln(-6.6, -9.4, 7.8, -9.4, 0.5)
        + circle(-4.4, -8.4, 0.6, P.red, { sw: 0.4 }) + ln(-4.4, -8.4, -3.2, -8.6, 0.4) + rect(-1.4, -10.8, 1.8, 0.7, P.yellow, { sw: 0.3 }) + path('M2.4 -8.4Q3.2 -9 4 -8.4', 'none', { sw: 0.5, stroke: P.blue })
        + circle(6.2, -10.4, 0.5, P.orange, { sw: 0.3 }) + rect(-5, -10.6, 1.8, 0.7, P.green, { sw: 0.3 }) + path('M5.4 -8.2L6.4 -8.6L6.8 -7.8', 'none', { sw: 0.4, stroke: P.steel })
        + rect(-8, -7, 16, 7, c, { rx: 0.6 }) + rect(-1.4, -5.8, 2.8, 1.4, P.steel, { sw: 0.5, rx: 0.3 }) + ln(-7.4, -1.2, 7.4, -1.2, 0.5, undefined, 0.4);
    },
  },
  // ---- plants and garden ------------------------------------------------
  monstera: {
    w: 36, h: 46, grip: [0, -6], ground: true,
    draw: o => {
      const c = col(o, P.green), d = dk(c, 0.15);
      const st = [[-12, -30, -50, 14, 11, d], [12, -32, 46, 15, 11, d], [-3, -38, -12, 13, 10, c], [5, -24, 70, 12, 9, c], [-9, -20, -78, 11, 8, c], [2, -42, 14, 12, 9, c]];
      return st.map(([x, y]) => path(`M0 -10Q${n(x * 0.3)} ${n(y * 0.6)} ${x} ${y}`, 'none', { sw: 1.8 }) + path(`M0 -10Q${n(x * 0.3)} ${n(y * 0.6)} ${x} ${y}`, 'none', { sw: 0.8, stroke: P.sage })).join('')
        + st.map(([x, y, a, L, W, cc]) => place(x, y, a, monLeaf(L, W, cc))).join('')
        + pot(15, 11, P.cream) + rect(-6.6, -9.2, 13.2, 1.4, mix(P.woodDark, INK, 0.3), { sw: 0 });
    },
  },
  'fiddle-leaf-fig': {
    w: 30, h: 72, grip: [0, -6], ground: true, label: 'fiddle-leaf fig',
    draw: o => {
      const c = col(o, P.green), d = dk(c, 0.2);
      const lv = [[-3, -50, -55, c], [3, -48, 50, d], [-2, -40, -80, d], [2, -36, 75, c], [-2, -28, -60, c], [1, -24, 82, d], [0, -56, -12, d], [0, -54, 22, c]];
      return capsule([[0, -12], [0.6, -30], [-0.6, -46], [0, -54]], 1, P.woodDark)
        + lv.map(([x, y, a, cc]) => place(x, y, a, fiddleLeaf(14, 6.6, cc))).join('')
        + poly([[-6, 0], [6, 0], [7.4, -12], [-7.4, -12]], P.white, { sw: 1 }) + rep(5, i => ln(-6.4 + i * 3.2, -11.6, -5.4 + i * 2.7, -0.4, 0.4, undefined, 0.3))
        + rect(-6.8, -12, 13.6, 1, mix(P.woodDark, INK, 0.3), { sw: 0.6 });
    },
  },
  cactus: {
    w: 8, h: 15, grip: [0, -2.5],
    draw: o => {
      const c = col(o, P.green);
      return path('M-1.6 -5.8L-1.6 -12.6Q-1.6 -14.4 0 -14.4Q1.6 -14.4 1.6 -12.6L1.6 -5.8Z', c, { sw: 0.9 })
        + capsule([[-1.6, -8.6], [-3.2, -8.6], [-3.2, -11]], 1.4, c) + capsule([[1.6, -7.4], [3, -7.4], [3, -9.8]], 1.3, c)
        + path('M-1.6 -8.6L-1.6 -7.2M1.6 -7.4', 'none', { sw: 0 }) + rect(-1.55, -9.4, 3.1, 1.6, c, { sw: 0 })
        + ln(0, -13.6, 0, -6, 0.4, dk(c, 0.3)) + rep(6, i => circle(i % 2 ? 0.8 : -0.8, -12.8 + i * 1.2, 0.18, P.white, { sw: 0 })) + circle(0, -14.6, 0.7, P.pink, { sw: 0.5 })
        + pot(6.4, 6, P.rust, 1.2);
    },
  },
  succulent: {
    w: 7.4, h: 6.4, grip: [0, -1.8],
    draw: o => {
      const c = col(o, P.sea);
      return rep(7, i => place(0, -3.8, -90 + i * 30, path('M0 0Q-1 -1.6 0 -3.2Q1 -1.6 0 0Z', dk(c, 0.1), { sw: 0.6 })))
        + rep(5, i => place(0, -3.1, -60 + i * 30, path('M0 0Q-0.8 -1.2 0 -2.4Q0.8 -1.2 0 0Z', c, { sw: 0.5 }))) + rep(3, i => place(0, -3.2, -30 + i * 30, path('M0 0Q-0.6 -0.8 0 -1.5Q0.6 -0.8 0 0Z', lt(c, 0.3), { sw: 0.4 })))
        + rect(-2.4, -2.8, 4.8, 2.8, P.white, { rx: 0.4, sw: 0.8 }) + ln(-2.4, -0.9, 2.4, -0.9, 0.4, P.blue);
    },
  },
  'herb-pots': {
    w: 18, h: 11, grip: [0, -2], label: 'herb pots',
    draw: () => {
      const basil = rep(9, i => place(-5.8 + (i % 3) * 0.6 - 0.6, -4 - Math.floor(i / 3) * 1.4, -60 + i * 15, leafPath(2.2, 1.1, P.green, { sw: 0.5 })));
      const rosemary = rep(5, i => capsule([[0.2 - 1.6 + i * 0.8, -4], [-1.4 + i * 0.9 + (i - 2) * 0.6, -10]], 0.2, P.olive) + rep(5, j => ln(-1.4 + i * 0.85 + (i - 2) * 0.12 * j - 0.7, -5.2 - j * 1.1, -1.4 + i * 0.85 + (i - 2) * 0.12 * j + 0.7, -5.6 - j * 1.1, 0.9, P.olive)));
      const mint = rep(7, i => place(6 + (i % 3 - 1) * 1.2, -4.2 - (i % 2) * 1.6 - Math.floor(i / 3), -50 + i * 16, leafPath(2, 1.4, lt(P.green, 0.25), { sw: 0.5 })));
      return basil + rosemary + mint + mv(-6, 0, pot(4.6, 4.2, P.rust, 1)) + mv(0, 0, pot(4.6, 4.2, P.rust, 1)) + mv(6, 0, pot(4.6, 4.2, P.rust, 1))
        + text(-6, -1.4, 'BASIL', { size: 0.75 }) + text(6, -1.4, 'MINT', { size: 0.75 });
    },
  },
  'tomato-plant': {
    w: 20, h: 42, grip: [0, -12], ground: true, label: 'tomato plant',
    draw: o => {
      const c = col(o, P.green);
      const lv = [[-4, -16, -70], [4, -18, 70], [-5, -24, -60], [5, -27, 60], [-3, -32, -40], [3, -34, 40], [0, -38, 0], [-6, -30, -80], [6, -22, 80]];
      return capsule([[0, -12], [-1, -24], [1, -36], [0, -40]], 0.6, c) + lv.map(([x, y]) => capsule([[0, y + 3], [x, y]], 0.3, c)).join('')
        + lv.map(([x, y, a]) => place(x, y, a, leafPath(4, 2, c, { sw: 0.6 }))).join('')
        + [[-3, -20, P.red], [-1.6, -19.2, P.red], [3, -23, P.orange], [2, -30, P.red], [-2.6, -28, P.green]].map(([x, y, cc]) => circle(x, y, 1.4, cc, { sw: 0.7 }) + rect(x - 0.6, y - 1.6, 1.2, 0.4, P.green, { sw: 0 })).join('')
        + rep(3, i => ellipse(0, -16 - i * 9, 7 - i * 1.4, 1.2, 'none', { sw: 0.7, stroke: P.steel })) + ln(-7, -16, -4.2, -36, 0.7, P.steel) + ln(7, -16, 4.2, -36, 0.7, P.steel) + ln(0, -14.8, 0, -36, 0.0)
        + rect(-7, -12, 14, 12, P.sand, { rx: 0.4 }) + rect(-7.4, -12.6, 14.8, 1.2, P.sand, { rx: 0.4 }) + text(0, -5, 'SOIL', { size: 2, weight: 'bold', fill: P.woodDark }).slice(0, 0)
        + capsule(arc(0, -12, 7, 3, 180, 360, 8), 0.4, P.steel).slice(0, 0) + ln(-6.4, -10.6, -6.4, -1, 0.7, P.white, 0.4);
    },
  },
  'hanging-plant': {
    w: 16, h: 42, grip: [0, -41.4], label: 'hanging plant',
    draw: o => {
      const c = col(o, P.green), cord = P.wood;
      const vine = (x0, x1, y1) => capsule([[x0, -12], [x1, (y1 - 12) / 2 + 2], [x1 * 0.8, y1]], 0.2, c) + rep(5, i => { const t = (i + 1) / 6; return place(n(x0 + (x1 - x0) * t), n(-12 + (y1 + 12) * t), i % 2 ? 60 : -60, leafPath(2, 1.4, i % 2 ? c : lt(c, 0.2), { sw: 0.5 })); });
      return circle(0, -41.4, 0.8, 'none', { sw: 0.7 }) + [-5, -2, 2, 5].map(x => ln(0, -40.6, x, -14, 0.7, cord)).join('') + rect(-0.8, -38, 1.6, 1.4, cord, { sw: 0.5 })
        + path('M-5.4 -16L-1.6 -20L1.6 -16M1.6 -20L5.4 -16', 'none', { sw: 0.5, stroke: cord }).slice(0, 0)
        + rep(6, i => place(-4 + i * 1.6, -14, -60 + i * 24, leafPath(3, 2, i % 2 ? c : dk(c, 0.15), { sw: 0.6 })))
        + path('M-5.6 -14Q-6 -6 0 -6Q6 -6 5.6 -14Z', P.white, { sw: 1 }) + rect(-6, -14.6, 12, 1.2, P.white, { rx: 0.5, sw: 0.9 })
        + vine(-4, -6, 0) + vine(3, 6, -2) + vine(0, 1, 4).slice(0, 0) + vine(-1, -2, -4);
    },
  },
  orchid: {
    w: 12, h: 24, grip: [0, -2],
    draw: o => {
      const c = col(o, P.white), bl = (x, y, s) => rep(5, i => place(x, y, i * 72, ellipse(0, -s * 0.7, s * 0.55, s * 0.75, c, { sw: 0.6 }))) + circle(x, y, s * 0.35, P.plum, { sw: 0.4 }) + circle(x, y + s * 0.2, s * 0.2, P.yellow, { sw: 0 });
      return ln(-0.6, -6, -0.8, -20, 0.6, P.woodDark) + path('M0.4 -6Q-0.6 -18 2.6 -20.4Q5.4 -21.4 6.2 -18', 'none', { sw: 0.6, stroke: P.green })
        + bl(1, -15, 1.6) + bl(2.6, -19.4, 1.7) + bl(5, -19.6, 1.5) + circle(6.2, -17.6, 0.6, lt(P.green, 0.4), { sw: 0.4 })
        + place(-0.6, -6, -70, leafPath(5.4, 1.8, P.green)) + place(0.6, -6, 74, leafPath(5, 1.8, dk(P.green, 0.1))) + place(0, -6, -20, leafPath(4, 1.6, P.green))
        + poly([[-2.8, 0], [2.8, 0], [3.4, -6], [-3.4, -6]], lt(P.sky, 0.4), { sw: 0.9 }) + rep(4, i => ln(-2.4 + i * 1.6, -5.6, -2 + i * 1.3, -0.6, 0.4, P.woodDark, 0.5));
    },
  },
  'window-box': {
    w: 36, h: 16, grip: [-12, -4], label: 'window box',
    draw: o => {
      const c = col(o, P.wood), fl = [P.red, P.pink, P.white, P.red, P.yellow, P.pink, P.red, P.white];
      return rep(10, i => place(-15 + i * 3.4, -7.2, -50 + (i % 3) * 50, leafPath(3.4, 1.6, i % 2 ? P.green : dk(P.green, 0.15), { sw: 0.6 })))
        + capsule([[14, -7], [17, -3], [16, 2]], 0.3, P.green).slice(0, 0) + rep(3, i => capsule([[-14 + i * 12, -7], [-15.6 + i * 12, -2.4], [-15 + i * 12, 1.6]], 0.3, P.green))
        + fl.map((cc, i) => { const x = -14 + i * 4, y = -11.6 - (i % 3) * 1.4; return ln(x, -7.4, x, y, 0.5, P.green) + rep(5, j => place(x, y, j * 72, circle(0, -0.8, 0.8, cc, { sw: 0.5 }))) + circle(x, y, 0.45, P.yellow, { sw: 0.3 }); }).join('')
        + rect(-17.6, -7.6, 35.2, 7.6, c, { rx: 0.3 }) + rect(-18, -8.4, 36, 1.2, dk(c, 0.15), { rx: 0.3, sw: 0.8 }) + rep(3, i => ln(-17.6, -5.4 + i * 2, 17.6, -5.4 + i * 2, 0.4, undefined, 0.35));
    },
  },
  bonsai: {
    w: 14, h: 13, grip: [0, -1.5],
    draw: o => {
      const c = col(o, P.green);
      return capsule([[0, -2.6], [-1, -5], [1.4, -7.4], [-1.6, -9.4]], 0.9, P.woodDark) + capsule([[1.2, -7], [4, -8.4]], 0.4, P.woodDark) + capsule([[-1, -5.4], [-3.6, -6.4]], 0.4, P.woodDark)
        + ellipse(-2, -11, 4, 1.8, c, { sw: 0.8 }) + ellipse(4.4, -9.4, 2.6, 1.3, dk(c, 0.1), { sw: 0.8 }) + ellipse(-4.6, -7.4, 2.4, 1.2, c, { sw: 0.8 }) + ellipse(0.2, -12.2, 2.4, 1, lt(c, 0.2), { sw: 0.6 })
        + path('M-6.6 -2.6L6.6 -2.6L5.6 0L-5.6 0Z', P.blue, { sw: 0.9 }) + rect(-7, -3.2, 14, 0.8, P.blue, { sw: 0.7 }) + ellipse(2.4, -3.3, 1, 0.4, P.sage, { sw: 0 }) + ellipse(-3.4, -3.3, 1.4, 0.4, P.sage, { sw: 0 })
        + rect(-5, -0.4, 1.4, 0.6, P.blue, { sw: 0.4 }).slice(0, 0);
    },
  },
  'watering-can': {
    w: 20, h: 13, grip: [-1, -12.4], label: 'watering can',
    draw: o => {
      const c = col(o, P.green);
      return capsule(arc(-1.6, -8, 4.4, 4.4, 180, 360, 10), 0.8, c) + poly([[3.6, -4.4], [4.6, -2.6], [9.4, -9.4], [8.6, -10]], c, { sw: 0.9 })
        + rot(-35, 9.2, -10, rect(8, -11.4, 2.4, 2.4, c, { sw: 0.9, rx: 0.3 }) + ellipse(10.4, -10.2, 0.5, 1.6, lt(c, 0.3), { sw: 0.7 }))
        + rect(-7, -8, 11, 8, c, { rx: 0.6 }) + ellipse(-1.5, -8, 5.5, 0.9, dk(c, 0.2), { sw: 0.8 }) + ln(-7, -1.4, 4, -1.4, 0.5, undefined, 0.5) + ln(-6, -7, -6, -2.2, 0.8, P.white, 0.45)
        + capsule([[-7, -6.4], [-8.6, -5.6], [-8.6, -2.6], [-7, -2]], 0.6, c);
    },
  },
  'seed-packets': {
    w: 10, h: 9, grip: [0, -3], label: 'seed packets',
    draw: () => {
      const pk = (x, d, c, t) => rot(d, x, -4, rect(x - 2.6, -8, 5.2, 7.6, P.white, { rx: 0.2 }) + rect(x - 2.2, -7.4, 4.4, 3.8, c.bg, { sw: 0.5 })
        + circle(x, -5.6, 1.2, c.fg, { sw: 0.5 }) + ln(x, -4.4, x, -3.6, 0.5, P.green) + text(x, -2.4, t, { size: 0.9, weight: 'bold' }) + ln(x - 1.8, -1.4, x + 1.8, -1.4, 0.3));
      return pk(-2.4, -10, { bg: P.sky, fg: P.red }, 'TOMATO') + pk(2.4, 8, { bg: P.cream, fg: P.yellow }, 'SUNFLOWER') + pk(0, 0, { bg: P.sage, fg: P.orange }, 'CARROT');
    },
  },
  'soil-bag': {
    w: 16, h: 20, grip: [0, -19], label: 'bag of potting soil',
    draw: o => {
      const c = col(o, P.green);
      return path('M-6.8 0L-7.4 -17L-6 -19.6L6 -19.6L7.4 -17L6.8 0Z', c) + rep(9, i => ln(-5.6 + i * 1.4, -19.6, -5.6 + i * 1.4, -18.6, 0.4, P.white, 0.6))
        + ellipse(-3, -18.8, 2, 0.6, INK, { sw: 0 }) + ellipse(3, -18.8, 2, 0.6, INK, { sw: 0 })
        + rect(-6, -15.4, 12, 3, P.yellow, { sw: 0.6 }) + text(0, -13.2, 'POTTING', { size: 1.9, weight: 'bold', fill: P.green }) + text(0, -9.8, 'SOIL', { size: 2.8, weight: 'bold', fill: P.white })
        + rect(-5, -8, 10, 5.4, mix(P.woodDark, INK, 0.3), { sw: 0.6, rx: 0.4 }) + place(-1.2, -6.6, -30, leafPath(2.6, 1.4, P.green, { sw: 0.5 })) + place(1.2, -6.6, 30, leafPath(2.6, 1.4, lt(P.green, 0.3), { sw: 0.5 }))
        + text(0, -1.2, '8 QT', { size: 1.2, fill: P.white });
    },
  },
  trowel: {
    w: 3.6, h: 14, grip: [0, -3],
    draw: o => {
      const c = col(o, P.red);
      return rect(-1, -5.4, 2, 5.4, c, { rx: 1 }) + circle(0, -1, 0.4, P.cream, { sw: 0.4 }) + rect(-0.35, -7.2, 0.7, 2, P.steel, { sw: 0.5 })
        + path('M0 -7Q-1.8 -7.4 -1.8 -10Q-1.6 -12.6 0 -14Q1.6 -12.6 1.8 -10Q1.8 -7.4 0 -7Z', P.steel, { sw: 0.8 }) + ln(0, -7.4, 0, -12.6, 0.4, undefined, 0.5)
        + path('M-1 -9Q-1.4 -11 -0.4 -12.6', 'none', { sw: 0.4, stroke: P.white, op: 0.7 });
    },
  },
  // ---- pets -------------------------------------------------------------
  leash: {
    w: 7, h: 24, grip: [0, -22],
    draw: o => {
      const c = col(o, P.red);
      return capsule([[-1.4, -19], ...arc(0, -21.4, 1.8, 2.4, 140, 400, 10), [1.4, -19]], 0.8, c) + rect(-0.8, -19.4, 1.6, 1.4, dk(c, 0.2), { sw: 0.5 })
        + capsule([[0, -18], [1.4, -12], [-1.2, -7], [0, -3]], 0.8, c) + rect(-0.6, -3.4, 1.2, 0.8, P.steel, { sw: 0.4 })
        + path('M-0.7 -2.6L0.7 -2.6L0.7 -0.6Q0 0.4 -0.7 -0.6Z', P.steel, { sw: 0.6 }) + ln(0.2, -2.2, 0.2, -1, 0.3);
    },
  },
  'dog-collar': {
    w: 8, h: 7, grip: [0, -6.6], label: 'dog collar',
    draw: o => {
      const c = col(o, P.blue);
      return path('M-3.8 -4.4A3.8 2.6 0 1 0 3.8 -4.4A3.8 2.6 0 1 0 -3.8 -4.4ZM-2.8 -4.4A2.8 1.7 0 1 0 2.8 -4.4A2.8 1.7 0 1 0 -2.8 -4.4Z', c, { sw: 0.8 }).replace('<path', '<path fill-rule="evenodd"')
        + rect(2.6, -5.4, 1.8, 2, P.steel, { sw: 0.5, rx: 0.2 }) + ln(3.5, -5, 3.5, -3.8, 0.4) + rep(4, i => circle(-2.6 + i * 1.6, -6.4 + (i === 1 || i === 2 ? -0.15 : 0.3), 0.2, P.steel, { sw: 0 }))
        + circle(0, -1.6, 0.45, 'none', { sw: 0.5, stroke: P.steel }) + circle(0, -0.4, 0.9, P.mustard, { sw: 0.5 });
    },
  },
  'dog-bowl': {
    w: 11, h: 4, grip: [0, -2], label: 'dog bowl',
    draw: o => {
      const c = col(o, P.steel);
      return path('M-5.4 -3L-4.2 -0.4Q-4 0 -3.4 0L3.4 0Q4 0 4.2 -0.4L5.4 -3Z', c, { sw: 0.9 }) + ellipse(0, -3, 5.4, 1, lt(c, 0.3), { sw: 0.9 }) + ellipse(0, -3.1, 4, 0.65, P.woodDark, { sw: 0.5 })
        + rep(8, i => ellipse(-3 + i * 0.85, -3.2 + (i % 2) * 0.3, 0.45, 0.28, P.wood, { sw: 0.3 })) + path('M-4.4 -2.2L-3.4 -0.6', 'none', { sw: 0.6, stroke: P.white, op: 0.7 })
        + text(0, -0.8, 'DOG', { size: 1.2, weight: 'bold' });
    },
  },
  'cat-bowl': {
    w: 7, h: 3.4, grip: [0, -1.6], label: 'cat bowl',
    draw: o => {
      const c = col(o, P.white);
      return path('M-3.4 -2.6Q-3.2 0 -1.6 0L1.6 0Q3.2 0 3.4 -2.6Z', c, { sw: 0.8 }) + ellipse(0, -2.6, 3.4, 0.7, lt(c, 0.2), { sw: 0.8 }) + ellipse(0, -2.6, 2.7, 0.45, P.sky, { sw: 0.4 })
        + path('M-1.4 -1.2Q-0.6 -1.9 0.2 -1.2Q-0.6 -0.5 -1.4 -1.2ZM0.2 -1.2L0.9 -1.7L0.9 -0.7Z', P.blue, { sw: 0.3 }) + circle(-0.9, -1.3, 0.1, P.white, { sw: 0 });
    },
  },
  'litter-box': {
    w: 24, h: 11, grip: [-10, -8], ground: true, label: 'litter box',
    draw: o => {
      const c = col(o, P.sky);
      return poly([[-10, -8], [10, -8], [11.6, -10.4], [-11.6, -10.4]], dk(c, 0.15), { sw: 0.9 }) + ellipse(0, -9, 9.6, 1, P.sand, { sw: 0.4 }) + rep(10, i => circle(-8 + i * 1.8, -9 + (i % 2) * 0.3, 0.2, P.wood, { sw: 0 }))
        + path('M-10.8 -9L-10 0L10 0L10.8 -9Z', c, { sw: 1 }) + rect(-11.8, -10.6, 23.6, 1.6, c, { rx: 0.5, sw: 1 }) + ln(-9.6, -1.2, 9.6, -1.2, 0.5, undefined, 0.4)
        + path('M-10.4 -10.6Q-6 -12.4 0 -11.6Q6 -12.6 10.4 -10.6Z', P.sand, { sw: 0.6 }) + rep(9, i => circle(-7.2 + i * 1.8, -11 - (i % 2) * 0.4, 0.22, P.wood, { sw: 0 }))
        + rot(-30, 8, -12, rect(5.6, -13, 4.4, 3, P.green, { rx: 0.4, sw: 0.7 }) + rep(3, i => ln(6.4 + i * 1.2, -12.4, 6.4 + i * 1.2, -10.6, 0.4)) + capsule([[10, -11.5], [14, -11.5]], 0.6, P.green));
    },
  },
  'cat-carrier': {
    w: 24, h: 17, grip: [0, -16.4], label: 'pet carrier',
    draw: o => {
      const c = col(o, P.gray);
      return capsule([[-4, -13.6], [-3, -16.4], [3, -16.4], [4, -13.6]], 1.2, P.dark) + path('M-11 -1Q-11.6 -11 -8 -13.4L8 -13.4Q11.6 -11 11 -1Q11 0 10 0L-10 0Q-11 0 -11 -1Z', c)
        + rect(-11.4, -7.8, 22.8, 1.2, dk(c, 0.2), { sw: 0.7 }) + rep(4, i => rect(-9.4 + i * 1.4, -11.8, 0.6, 3, INK, { sw: 0, rx: 0.3 })) + rep(4, i => rect(4.8 + i * 1.4, -11.8, 0.6, 3, INK, { sw: 0, rx: 0.3 }))
        + rect(-4.4, -11.6, 8.8, 10.4, P.dark, { rx: 0.8, sw: 0.9 }) + rep(6, i => ln(-3.4 + i * 1.36, -11, -3.4 + i * 1.36, -1.8, 0.5, P.steel)) + ln(-4, -6.4, 4, -6.4, 0.5, P.steel)
        + ellipse(-0.6, -3.4, 1.4, 0.9, P.orange, { sw: 0 }).slice(0, 0) + circle(-1.3, -6.4, 0.45, P.glow, { sw: 0.3 }) + circle(0.7, -6.4, 0.45, P.glow, { sw: 0.3 })
        + ln(-10, -0.8, 10, -0.8, 0.5, undefined, 0.4);
    },
  },
  'dog-bed': {
    w: 40, h: 11, grip: [-18, -8], ground: true, label: 'dog bed',
    draw: o => {
      const c = col(o, P.rust);
      return ellipse(0, -5.6, 19.4, 5.4, c, { sw: 1.1 }) + ellipse(0, -6.4, 15, 3.4, P.cream, { sw: 0.9 }) + rep(6, i => ln(-10 + i * 4, -7.6, -10.6 + i * 4.2, -5.2, 0.4, undefined, 0.3))
        + path('M-19.4 -5.6Q-19 -0.6 -10 -0.2L10 -0.2Q19 -0.6 19.4 -5.6Q16 -1.4 0 -1.6Q-16 -1.4 -19.4 -5.6Z', dk(c, 0.2), { sw: 1 })
        + path('M-15 -4.6Q0 -1.4 15 -4.6', 'none', { sw: 0.5, op: 0.4 }) + rep(4, i => circle(-6 + i * 4, -6.2, 0.4, P.rust, { sw: 0, op: 0.4 }));
    },
  },
  'cat-tree': {
    w: 26, h: 62, grip: [-10, -30], ground: true, label: 'cat tree',
    draw: o => {
      const c = col(o, P.sand), rope = mix(P.sand, P.wood, 0.5);
      const post = (x, y0, y1) => rect(x - 1.6, y1, 3.2, y0 - y1, rope, { sw: 0.9 }) + rep(Math.floor((y0 - y1) / 1.2), i => ln(x - 1.6, y1 + 0.6 + i * 1.2, x + 1.6, y1 + 0.9 + i * 1.2, 0.35, P.woodDark, 0.5));
      return rect(-12, -3, 24, 3, c, { rx: 0.6 }) + post(-6, -3, -28) + post(7, -3, -42) + post(-4, -30, -54)
        + rect(-12, -30, 14, 2.2, c, { rx: 0.6 }) + rect(-1, -18, 12, 9, c, { rx: 1 }) + ellipse(5, -13, 3, 3.2, INK, { sw: 0.6 })
        + rect(2, -44, 10, 2.2, c, { rx: 0.6 }) + path('M-11 -56Q-11 -60 -4 -60Q3 -60 3 -56L3 -54L-11 -54Z', c, { sw: 0.9 }) + path('M-8 -56Q-4 -54.6 0 -56', 'none', { sw: 0.4, op: 0.4 })
        + ln(10.6, -42, 10.6, -36, 0.5) + circle(10.6, -35.2, 0.9, P.red, { sw: 0.5 }) + rep(3, i => ln(10.2 + i * 0.4, -34.4, 9.8 + i * 0.6, -33.2, 0.35, P.red));
    },
  },
  birdcage: {
    w: 16, h: 28, grip: [0, -27.4],
    draw: o => {
      const c = col(o, P.white);
      return circle(0, -27.4, 1, 'none', { sw: 0.7 }) + rect(-7.4, -2.4, 14.8, 2.4, c, { rx: 0.4 }) + rect(-6.8, -3.4, 13.6, 1, P.sand, { sw: 0.5 })
        + rep(11, i => { const x = -6.6 + i * 1.32; return path(`M${n(x)} -2.4L${n(x)} -16Q${n(x * 0.6)} -25 0 -26`, 'none', { sw: 0.45 }); })
        + path('M-6.6 -16Q-6.6 -26 0 -26Q6.6 -26 6.6 -16', 'none', { sw: 0.9 }) + ln(-6.6, -16, 6.6, -16, 0.6) + ln(-6.6, -9, 6.6, -9, 0.5)
        + ln(-5, -10.6, 5, -10.6, 0.6, P.woodDark) + ellipse(0.4, -13, 1.4, 2, P.yellow, { sw: 0.6 }) + circle(0.4, -15.4, 1, P.yellow, { sw: 0.5 }) + circle(0.8, -15.6, 0.18, INK, { sw: 0 })
        + path('M1.3 -15.4L1.9 -15L1.3 -14.8Z', P.orange, { sw: 0.3 }) + path('M-0.6 -12Q-1.6 -9.8 -1 -9.4', 'none', { sw: 0.7, stroke: P.green }) + path('M0 -13Q1.6 -12.6 1.4 -11.6', 'none', { sw: 0.4, op: 0.6 })
        + rect(3.6, -7, 2, 1.6, P.sky, { sw: 0.4 });
    },
  },
  'fish-tank': {
    w: 30, h: 20, grip: [0, -10], label: 'fish tank',
    draw: o => {
      const fish = (x, y, cc, f = 1) => path(`M${x} ${y}Q${x + f * 1.4} ${y - 1.1} ${x + f * 2.6} ${y}Q${x + f * 1.4} ${y + 1.1} ${x} ${y}ZM${x} ${y}L${x - f * 1} ${y - 0.8}L${x - f * 1} ${y + 0.8}Z`, cc, { sw: 0.4 }) + circle(x + f * 2, y - 0.2, 0.15, INK, { sw: 0 });
      return rect(-14.6, -18, 29.2, 16, mix(P.sky, P.sea, 0.4)) + rect(-14.6, -18, 29.2, 2.4, mix(P.sky, P.white, 0.6), { sw: 0 })
        + path('M-14.6 -2L-14.6 -4.4Q-8 -5.6 -2 -4.4Q6 -3.6 14.6 -4.8L14.6 -2Z', P.sand, { sw: 0.6 }) + rep(8, i => circle(-12 + i * 3.4, -2.8, 0.4, [P.rose, P.white, P.gray][i % 3], { sw: 0.3 }))
        + capsule([[-9, -4.4], [-10, -9], [-8.6, -13]], 0.5, P.green) + capsule([[-7.6, -4.4], [-7, -8], [-8, -11]], 0.5, P.green) + capsule([[10, -4.4], [11, -8.4], [10, -11.6]], 0.5, P.green)
        + path('M3 -4.2L3 -7Q4.6 -9 6.2 -7L6.2 -4.2Z', P.gray, { sw: 0.6 }) + ellipse(4.6, -5.4, 0.8, 0.9, INK, { sw: 0 })
        + fish(-4, -11, P.orange) + fish(2, -13.6, P.red, -1) + fish(7, -9, P.yellow) + rep(3, i => circle(9.6 + (i % 2) * 0.4, -12 - i * 1.6, 0.35, 'none', { sw: 0.35 }))
        + rect(-14.6, -18, 29.2, 16, 'none', { sw: 1.1 }) + rect(-15.2, -19.6, 30.4, 1.8, P.dark, { sw: 0.9, rx: 0.4 }) + rect(-15.2, -2, 30.4, 2, P.dark, { sw: 0.9, rx: 0.4 })
        + ln(-13.4, -15.4, -13.4, -6, 0.8, P.white, 0.45);
    },
  },
  'hamster-cage': {
    w: 24, h: 16, grip: [0, -15.4], label: 'hamster cage',
    draw: o => {
      const c = col(o, P.blue);
      return rect(-11, -6, 22, 6, c, { rx: 0.6 }) + rect(-11, -6.6, 22, 1.2, dk(c, 0.15), { sw: 0.7 })
        + rep(4, i => path(`M-10.4 -6.6L-10.4 ${-12 + 0}`, 'none', { sw: 0 })) + path('M-10.6 -6.6L-10.6 -12.6Q-10.6 -15.2 -8 -15.2L8 -15.2Q10.6 -15.2 10.6 -12.6L10.6 -6.6', 'none', { sw: 0.9 })
        + rep(15, i => ln(-9.4 + i * 1.34, -6.6, -9.4 + i * 1.34, -15, 0.35)) + ln(-10.6, -11, 10.6, -11, 0.4)
        + circle(5.4, -10.2, 3.6, P.yellow, { sw: 0.8 }) + circle(5.4, -10.2, 2.8, 'none', { sw: 0.4 }) + rep(6, i => ln(5.4, -10.2, n(5.4 + Math.cos(i) * 2.8), n(-10.2 + Math.sin(i) * 2.8), 0.3)) + ln(5.4, -10.2, 6.8, -6.6, 0.6)
        + ellipse(-5, -7.8, 1.8, 1.2, P.sand, { sw: 0.6 }) + circle(-3.6, -8.2, 0.8, P.sand, { sw: 0.5 }) + circle(-3.3, -8.4, 0.15, INK, { sw: 0 }) + circle(-4, -9, 0.35, P.pink, { sw: 0.3 })
        + rep(10, i => ellipse(-9 + i * 1.6, -6.8, 0.6, 0.25, P.cream, { sw: 0 })) + capsule([[-2, -15.2], [-2, -16], [2, -16], [2, -15.2]], 0.5, P.dark)
        + rect(-9.6, -14, 1.4, 4, lt(P.sky, 0.4), { sw: 0.5, rx: 0.6 }) + ln(-8.9, -10, -8.9, -9.2, 0.5, P.steel);
    },
  },
  'pet-food-bag': {
    w: 15, h: 21, grip: [0, -20], label: 'bag of pet food',
    draw: o => {
      const c = col(o, P.orange);
      return path('M-6.4 0L-7 -18.6L-5.6 -20.4L5.6 -20.4L7 -18.6L6.4 0Z', c) + rect(-6.8, -20, 13.6, 1.6, dk(c, 0.2), { sw: 0.6 }) + ellipse(0, -19.2, 2, 0.5, INK, { sw: 0 })
        + text(0, -15.4, 'KIBBLE', { size: 2.4, weight: 'bold', fill: P.white }) + ellipse(0, -9.6, 4.4, 3.6, P.cream, { sw: 0.7 })
        + path('M-2.4 -8Q-2.6 -11 -1.6 -12.4L-0.8 -11.4L0.8 -11.4L1.6 -12.4Q2.6 -11 2.4 -8Q0 -6.6 -2.4 -8Z', P.wood, { sw: 0.6 }) + circle(-0.9, -9.8, 0.25, INK, { sw: 0 }) + circle(0.9, -9.8, 0.25, INK, { sw: 0 }) + ellipse(0, -8.6, 0.5, 0.35, INK, { sw: 0 })
        + rep(5, i => ellipse(-4 + i * 2, -3.2 + (i % 2) * 0.4, 0.7, 0.5, P.woodDark, { sw: 0.4 })) + text(0, -1, '15 LB', { size: 1.2, fill: P.white });
    },
  },
  'chew-toy': {
    w: 9, h: 3.4, grip: [0, -1.6], label: 'dog chew toy',
    draw: o => {
      const c = col(o, P.red);
      return capsule([[-3, -1.7], [3, -1.7]], 1.4, c) + circle(-3.6, -2.5, 1, c, { sw: 0.8 }) + circle(-3.6, -0.9, 1, c, { sw: 0.8 }) + circle(3.6, -2.5, 1, c, { sw: 0.8 }) + circle(3.6, -0.9, 1, c, { sw: 0.8 })
        + rect(-2.9, -2.3, 5.8, 1.2, c, { sw: 0 }) + ln(-2.6, -1.9, 2.6, -1.9, 0.5, P.white, 0.5) + rep(4, i => ln(-1.6 + i * 1.1, -2.3, -1.2 + i * 1.1, -1.1, 0.35, dk(c, 0.3)));
    },
  },
  'poop-bag-dispenser': {
    w: 4, h: 8, grip: [0, -6], label: 'poop bag dispenser',
    draw: o => {
      const c = col(o, P.green);
      return capsule(arc(0, -7, 1, 0.9, 180, 360, 6), 0.4, P.steel) + rect(-1.8, -6.8, 3.6, 5.2, c, { rx: 1.6 }) + circle(0, -4.2, 1.1, dk(c, 0.2), { sw: 0.5 })
        + path('M-0.8 -1.8L0.8 -1.8L1.2 0L-1.2 0Z', P.sky, { sw: 0.5 }) + path('M-1.6 -6Q-2.2 -5 -1.6 -4', 'none', { sw: 0.4, stroke: P.white, op: 0.6 });
    },
  },

  // ---- from the walking-to-work story ----
  'bob-punching-bag': {
    w: 26, h: 84, grip: [0, -40], ground: true, label: 'freestanding "human" punching bag',
    draw: o => {
      const c = col(o, '#e3b58e'), sh = dk(c, 0.18);
      // weighted base, a black column, then a rubber torso with a bald head
      return ellipse(0, -4, 13, 4.2, '#2b2724') + rect(-12, -9, 24, 6, '#2b2724', { rx: 3 }) + ellipse(0, -9, 12, 3.4, '#3d3934', { sw: 0.8 })
        + rect(-3.4, -42, 6.8, 34, '#22201d', { rx: 1.5 }) + rect(-6, -44, 12, 4, '#22201d', { rx: 1.5 })
        + path('M-13 -46Q-14 -60 -11 -66Q-6 -70 0 -70Q6 -70 11 -66Q14 -60 13 -46Q8 -42 0 -42Q-8 -42 -13 -46Z', c)
        + path('M-10 -64Q-5 -61 -0.6 -63M10 -64Q5 -61 0.6 -63', 'none', { sw: 0.8, stroke: sh })
        + path('M-4.5 -58L4.5 -58M-4 -53.5L4 -53.5M-3.6 -49L3.6 -49M0 -60L0 -45', 'none', { sw: 0.7, stroke: sh })
        + rect(-3.2, -74, 6.4, 5, c, { sw: 1 }) + ellipse(0, -79, 6.2, 7.4, c) + ellipse(-2.2, -80, 0.9, 0.6, sh, { sw: 0 }) + ellipse(2.2, -80, 0.9, 0.6, sh, { sw: 0 })
        + path('M-1.8 -75.6Q0 -74.8 1.8 -75.6', 'none', { sw: 0.6, stroke: dk(c, 0.35) }) + path('M0 -79.2L-0.6 -77.4L0.6 -77.4', 'none', { sw: 0.5, stroke: sh });
    },
  },
  'piano-fountain': {
    w: 64, h: 52, grip: [0, -20], ground: true, label: 'piano sculpture fountain',
    draw: o => {
      const c = col(o, '#2f3a3a'), stone = '#cfc8b8', water = '#9cc7d4';
      // a round stone basin; on a plinth, a bronze grand piano with its lid up; water arcs from the lid
      let s = ellipse(0, -5, 31, 6.5, dk(stone, 0.12)) + rect(-31, -12, 62, 7, stone, { sw: 1.2 }) + ellipse(0, -12, 31, 6.2, stone) + ellipse(0, -12.4, 27, 4.8, water, { sw: 0.8 })
        + rep(6, i => ln(-22 + i * 9, -12.6, -18 + i * 9, -12.6, 0.5, P.white, 0.7));
      // a grand piano seen from the keyboard side: flat body with a curved tail, lid propped up at an angle
      s += rect(-9, -20, 18, 8, dk(stone, 0.05), { sw: 1 })
        + path('M-18 -27L10 -27Q20 -27 21 -23.5L21 -21L-18 -21Z', c, { sw: 1.2 }) + rect(-18, -21.5, 39, 1.4, dk(c, 0.3), { sw: 0.6 })
        + rect(-19.5, -25.6, 9, 3.4, '#e9e2cf', { sw: 0.8 }) + rep(5, i => rect(-18.8 + i * 1.6, -25.6, 0.8, 2, '#1a1a1a', { sw: 0 }))
        + ln(-15, -21, -15, -13, 1.4, c) + ln(17, -21, 17, -13, 1.4, c) + ln(3, -21, 3, -13, 1.2, c)
        + poly([[-8, -27.5], [12, -27.5], [20, -40], [4, -43]], dk(c, 0.12), { sw: 1.1 }) + ln(14, -27.5, 15.5, -38, 0.9, dk(c, 0.45))
        + rect(-11, -30, 6, 2.6, dk(c, 0.2), { sw: 0.6 });
      // jets of water from the raised lid into the basin
      for (const [x0, x1] of [[16, 27], [8, -24], [18, 20], [6, -14]]) s += path(`M${x0} -42Q${(x0 + x1) / 2} ${-58} ${x1} -13`, 'none', { sw: 1.1, stroke: water }) + circle(x1, -13.2, 1, P.white, { sw: 0, op: 0.8 });
      return s;
    },
  },
  'rice-pile': {
    w: 12, h: 2.6, grip: [0, -1], ground: true, label: 'pile of rice for the pigeons',
    draw: () => {
      let s = path('M-5.5 0Q-4 -2.6 0 -2.6Q4 -2.6 5.5 0Z', '#f4f0e2', { sw: 0.6 });
      for (let i = 0; i < 22; i++) { const a = (i * 2.39) % 6.28, rr = 3.2 + (i % 4) * 0.9; s += ellipse(n(Math.cos(a) * rr), n(-0.2 - Math.abs(Math.sin(a)) * 0.4), 0.3, 0.15, '#fbf8ee', { sw: 0.15 }); }
      return s;
    },
  },
  'literature-cart': {
    w: 22, h: 50, grip: [0, -44], ground: true, label: 'literature display cart',
    draw: o => {
      const c = col(o, '#4a5560');
      // a folding cart on two wheels with a slanted display of pamphlets and magazines
      let s = ln(-8, -44, -8, -3, 1.6, P.steel) + ln(8, -44, 8, -3, 1.6, P.steel) + capsule([[-8, -46], [8, -46]], 1.4, P.steel)
        + circle(-8, -2.4, 2.6, '#22201d') + circle(8, -2.4, 2.6, '#22201d')
        + rect(-10, -40, 20, 30, c, { rx: 1.2, sw: 1.2 }) + rect(-11, -12, 22, 2.4, dk(c, 0.3), { sw: 0.8 });
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
        const x = -8.6 + k * 5.9, y = -38.6 + r * 9.2, f = [P.sky, P.cream, P.sage, P.rose, P.mustard, P.white][(r * 3 + k) % 6];
        s += rect(x, y, 5, 7.4, f, { sw: 0.6 }) + rect(x + 0.6, y + 1, 3.8, 2.6, lt(f, -0.2), { sw: 0 }) + ln(x + 0.8, y + 5, x + 4.2, y + 5, 0.4) + ln(x + 0.8, y + 6.2, x + 3.4, y + 6.2, 0.4);
      }
      return s;
    },
  },
  'dust-cloud': {
    w: 60, h: 26, grip: [0, -12], ground: true, label: 'cloud of dust and leaves',
    draw: o => {
      const c = col(o, '#c4b48e');
      let s = '';
      for (const [x, y, r] of [[-22, -7, 8], [-12, -12, 11], [0, -9, 12], [12, -14, 10], [22, -8, 8], [6, -20, 8], [-6, -19, 7]]) s += circle(x, y, r, c, { sw: 0, op: 0.68 });
      for (let i = 0; i < 14; i++) { const x = -26 + (i * 37) % 54, y = -3 - (i * 13) % 22; s += ellipse(x, y, 1.4, 0.8, i % 2 ? '#c8a24a' : '#9a6a3a', { sw: 0.4, tf: `rotate(${(i * 47) % 180} ${x} ${y})` }); }
      return s;
    },
  },
  // a big old street tree in late fall; the '-broken' version has a great limb snapped and dangling
  'old-street-tree': { w: 120, h: 190, grip: [0, -60], ground: true, label: 'big old street tree', draw: o => oldTree(o, false) },
  'old-street-tree-broken': { w: 120, h: 190, grip: [0, -60], ground: true, label: 'old street tree with a broken hanging limb', draw: o => oldTree(o, true) },
  'record-crate': {
    w: 16, h: 16, grip: [0, -15], label: 'milk crate of records',
    draw: o => {
      const c = col(o, '#3b5578');
      // a plastic crate of LPs, sleeves of different colours fanned up
      let s = '';
      for (let k = 0; k < 9; k++) s += rect(-6.6 + k * 1.5, -16 + (k % 3) * 0.6, 1.4, 12, ['#c2412f', '#ecc94b', '#2d3c58', '#f1e6c8', '#5c8a5a', '#d39a92', '#22262e', '#e08a3c', '#a9cbd6'][k], { sw: 0.4 });
      s += rect(-8, -11, 16, 11, c, { rx: 1, sw: 1 }) + rep(3, k => rect(-6.5 + k * 4.8, -8.5, 3.4, 5.6, mix(c, INK, 0.35), { rx: 0.6, sw: 0 })) + rect(-3, -10.4, 6, 1.6, mix(c, INK, 0.35), { rx: 0.8, sw: 0 });
      return s;
    },
  },
};
