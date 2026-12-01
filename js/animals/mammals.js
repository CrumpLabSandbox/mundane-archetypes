// animals/mammals.js — about 100 mammals. See dev/STUDIO.md §4.
// Every four-legged animal is drawn by one parametric body, quad(spec, o), so the
// whole herd shares a line, a light and a set of poses; each entry only says what
// makes that animal itself (a pit bull's broad head, a corgi's ears, a giraffe's neck).
// Facing right, feet at (0,0), y up negative, sizes in figure units (an adult is 100).
import { INK, P, mix, path, circle, ellipse, line, poly, sw, scaled, rng } from '../ink.js';

// ---- geometry -------------------------------------------------------------
const f = n => +n.toFixed(2);
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const rad = d => d * Math.PI / 180;
const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const lerp = (a, b, t) => a + (b - a) * t;
const mid = (a, b, t = 0.5) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const pp = pts => pts.map(p => f(p[0]) + ' ' + f(p[1]));

// Catmull-Rom through pts as cubic Beziers. A third element (p[2]) makes a sharp corner.
function bez(pts, closed, t = 1) {
  const n = pts.length, out = [];
  const at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const k1 = p1[2] ? 0 : t / 6, k2 = p2[2] ? 0 : t / 6;
    out.push([p1, [p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1], [p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2], p2]);
  }
  return out;
}
function smooth(pts, closed = true, t = 1) {
  if (pts.length < 2) return '';
  const s = bez(pts, closed, t);
  return `M${f(pts[0][0])} ${f(pts[0][1])}` + s.map(([, a, b, c]) => `C${pp([a, b, c]).join(' ')}`).join('') + (closed ? 'Z' : '');
}
function sample(pts, closed = true, per = 6) {
  const out = [];
  for (const [p1, c1, c2, p2] of bez(pts, closed)) for (let i = 0; i < per; i++) {
    const t = i / per, u = 1 - t;
    out.push([u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0], u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1]]);
  }
  return out;
}
const ell = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`;
const circ = (c, r) => ell(c[0], c[1], r, r);
const ellPts = (cx, cy, rx, ry, a = 0, n = 10) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, p = rot([rx * Math.cos(t), ry * Math.sin(t)], rad(a)); return [cx + p[0], cy + p[1]]; });

// A tapered limb along pts with widths ws: outline points (closed).
function limbPts(pts, ws, capEnd = true) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let t = sub(b, a); const m = Math.hypot(...t) || 1; t = mul(t, 1 / m);
    const nn = [-t[1], t[0]], w = ws[Math.min(i, ws.length - 1)] / 2;
    L.push(add(pts[i], mul(nn, w))); R.push(add(pts[i], mul(nn, -w)));
  }
  const tl = sub(pts[n - 1], pts[n - 2]), tm = Math.hypot(...tl) || 1, we = ws[Math.min(n - 1, ws.length - 1)] / 2;
  const t0 = sub(pts[1], pts[0]), t0m = Math.hypot(...t0) || 1, w0 = ws[0] / 2;
  return [...L, ...(capEnd ? [add(pts[n - 1], mul(tl, we * 0.9 / tm))] : []), ...R.reverse(), add(pts[0], mul(t0, -w0 * 0.8 / t0m))];
}
const limb = (pts, ws, cap) => smooth(limbPts(pts, ws, cap));
// Scalloped outline: the shape plus a ring of circles along it (curly and woolly coats).
function fluffD(pts, r, per = 3, closed = true) {
  return sample(pts, closed, per).map(p => circ(p, r)).join('');
}

// ---- colours --------------------------------------------------------------
const C = {
  black: '#2f2a27', coal: '#45403b', blue: '#8a8f96', gray: '#a19d95', silver: '#cdcbc4', white: '#f6f1e4', cream: '#eadcbc',
  fawn: '#d6ad78', tan: '#c98a4b', gold: '#d9a352', apricot: '#e4b886', red: '#b8612f', rust: '#a4532c', brown: '#8a5a37', choc: '#5f3d29',
  liver: '#7b4733', sable: '#a06a3a', pink: '#e9b3a5', skin: '#e3a998', nose: '#2b2421', hoof: '#3d3530', horn: '#e8dcc0', eye: '#2a1e17',
  orange: '#d9853b', ginger: '#cf7a36', grayTab: '#8e8a82', lion: '#cf9b55', ochre: '#b98a44', zebra: '#f4efe2', ele: '#9b968f',
};
const dark = (c, t = 0.28) => mix(c, '#1d1915', t);
const light = (c, t = 0.4) => mix(c, '#fbf7ea', t);
const lum = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return (0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]) / 255; };

// ---- clip and layers --------------------------------------------------------
let CID = 0;
const clip = (d, inner) => {
  if (!inner) return '';
  const id = 'mam' + (++CID).toString(36);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
};
const grp = (tf, inner) => (inner ? `<g transform="${tf}">${inner}</g>` : '');
const tfOf = (o, a) => `translate(${f(o[0])} ${f(o[1])}) rotate(${f(a)})`;
// Ink for the merged silhouette: every part is stroked fat in ink, then all fills go on top,
// so only the outer edge keeps a line.
const silStroke = (d, tf) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${sw(3.2)}" stroke-linejoin="round"${tf ? ` transform="${tf}"` : ''}/>`;
const silFill = (d, fill, tf) => `<path d="${d}" fill="${fill}"${tf ? ` transform="${tf}"` : ''}/>`;
const part = (d, fill, o = {}) => path(d, fill, { sw: o.sw ?? 1.6, ...o });
const stroke = (d, w = 1.1, col) => path(d, 'none', { sw: w, stroke: col });
const fillOnly = (d, fill, op) => path(d, fill, { sw: 0, op });
// a painted band (stripe, ring, blaze) whose width is in the animal's own units, unlike ink lines
const band = (d, col, w, op) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"${op ? ` opacity="${op}"` : ''}/>`;
const bandL = (x1, y1, x2, y2, col, w) => band(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, col, w);

// bbox tracking (used once per animal at load to fill w, h and centre it)
let TRACK = null;
const track = pts => { if (TRACK) for (const p of pts) TRACK.push(p); };

// ---- ears (unit shapes, base centre at 0,0, pointing up) ---------------------
const EARS = {
  prick: [[-0.45, 0.15], [-0.36, -0.55], [-0.08, -1.05, 1], [0.24, -0.5], [0.42, 0.15]],
  tall: [[-0.4, 0.15], [-0.34, -0.7], [-0.1, -1.25, 1], [0.2, -0.65], [0.38, 0.15]],
  cat: [[-0.55, 0.15], [-0.34, -0.7], [-0.12, -1, 1], [0.24, -0.55], [0.55, 0.15]],
  bat: [[-0.5, 0.15], [-0.58, -0.7], [-0.25, -1.2], [0.2, -0.95], [0.42, 0.15]],
  round: [[-0.45, 0.2], [-0.52, -0.35], [-0.2, -0.8], [0.25, -0.75], [0.48, -0.25], [0.42, 0.2]],
  leaf: [[-0.3, 0.15], [-0.42, -0.5], [-0.12, -1.05, 1], [0.22, -0.5], [0.3, 0.15]],
  rabbit: [[-0.25, 0.15], [-0.32, -1.2], [-0.12, -2.4], [0.12, -2.3], [0.25, -1.1], [0.25, 0.15]],
  side: [[-0.2, 0.25], [-0.55, -0.05], [-1.1, 0.05], [-1.25, 0.25, 1], [-0.75, 0.42], [-0.2, 0.45]],
};
// hanging and folded ears are drawn over the head; points in units of the ear size, base at 0,0
const FLAPS = {
  drop: [[-0.35, -0.1], [0.12, -0.18], [0.32, 0.3], [0.28, 0.95], [0.02, 1.12], [-0.22, 0.95], [-0.38, 0.35]],
  long: [[-0.3, -0.12], [0.15, -0.15], [0.36, 0.5], [0.34, 1.35], [0.05, 1.6], [-0.25, 1.4], [-0.38, 0.5]],
  fringe: [[-0.35, -0.12], [0.15, -0.18], [0.42, 0.5], [0.48, 1.25], [0.3, 1.55], [0.05, 1.45], [-0.15, 1.6], [-0.38, 1.25], [-0.45, 0.5]],
  rose: [[-0.25, 0.1], [-0.05, -0.32], [-0.55, -0.38], [-0.95, -0.12, 1], [-0.55, 0.12]],
  button: [[-0.4, 0.12], [-0.3, -0.42], [0.1, -0.6], [0.5, -0.15, 1], [0.28, 0.0], [0.15, 0.18]],
  fold: [[-0.4, 0.1], [-0.3, -0.35], [0.15, -0.42], [0.55, 0.05, 1], [0.2, 0.2]],
  pig: [[-0.4, 0.1], [-0.2, -0.5], [0.3, -0.6], [0.8, -0.1, 1], [0.3, 0.15]],
};
const xform = (pts, s, a, o) => pts.map(p => { const q = add(rot(mul(p, s), rad(a)), o); return p[2] ? [...q, 1] : q; });

// ---- head -----------------------------------------------------------------------
// Head-local coords: cranium centre at 0,0, nose to +x. Returns silhouette points, ears, details.
const HEAD = {
  r: 5, sl: 5, sd: 4.5, md: 1.6, stop: 0.5, dome: 1, jowl: 0, jaw: 0, cheek: 0,
  ear: 'prick', es: 4, et: 0, ex: -0.15, ey: -0.82, farEar: true,
  eye: [0.4, -0.18], er: 0.15, nose: 1, ang: 10,
};
function headModel(h, coat) {
  const r = h.r, fx = r * 0.68, sd = h.sd, md = h.md, mt = md - sd / 2, mb = md + sd / 2, nx = fx + h.sl;
  const fore = [r * 0.6, -r * 0.8 * h.dome];
  const stopPt = mid(mid(fore, [nx - sd * 0.2, mt]), [fx + r * 0.12, mt - r * 0.04], h.stop);
  let pts = h.pts ? h.pts(h) : [
    [-r, r * 0.12], [-r * 0.75, -r * 0.7], [-r * 0.08, -r * h.dome], fore, stopPt,
    [nx - sd * 0.25, mt], [nx + sd * 0.06, mt + sd * 0.28],
    [nx - sd * 0.08, md + sd * 0.3], [nx - sd * 0.45 - h.jowl * sd * 0.2, mb + h.jowl * sd * 0.35],
    ...(h.jowl ? [[fx + h.sl * 0.25, mb + h.jowl * sd * 0.55]] : []),
    [r * 0.3 + h.cheek * r * 0.2, r * 0.72 + h.jaw + h.cheek * r * 0.15], [-r * 0.45, r * 0.8 + h.cheek * r * 0.1],
  ];
  return { pts, r, fx, nx, mt, mb, md, sd };
}

// ---- tails (unit polylines from the base, in body-local direction; widths in units of w) --
const TAILS = {
  saber: { p: [[0, 0], [-0.32, 0.28], [-0.48, 0.66], [-0.5, 1]], w: [1, 0.85, 0.6, 0.3] },
  low: { p: [[0, 0], [-0.25, 0.35], [-0.32, 0.72], [-0.28, 1]], w: [1, 0.85, 0.6, 0.35] },
  up: { p: [[0, 0], [-0.28, -0.42], [-0.32, -0.8], [-0.24, -1]], w: [1, 0.8, 0.55, 0.3] },
  out: { p: [[0, 0], [-0.4, -0.12], [-0.75, -0.18], [-1, -0.12]], w: [1, 0.85, 0.6, 0.3] },
  whip: { p: [[0, 0], [-0.25, 0.35], [-0.32, 0.75], [-0.48, 0.98], [-0.62, 0.9]], w: [1, 0.7, 0.5, 0.4, 0.3] },
  curl: { p: [[0, 0.05], [-0.18, -0.45], [0.05, -0.8], [0.42, -0.72], [0.48, -0.42]], w: [1, 1.05, 1, 0.85, 0.55], over: true },
  sickle: { p: [[0, 0], [-0.15, -0.5], [0.08, -0.9], [0.38, -0.95]], w: [1, 1, 0.85, 0.5], over: true },
  cat: { p: [[0, 0], [-0.3, -0.12], [-0.52, -0.5], [-0.5, -0.88], [-0.36, -1]], w: [1, 0.95, 0.9, 0.9, 0.8] },
  catlow: { p: [[0, 0], [-0.3, 0.35], [-0.45, 0.8], [-0.7, 0.95]], w: [1, 0.95, 0.9, 0.8] },
  bushy: { p: [[0, 0], [-0.3, 0.12], [-0.62, 0.28], [-0.95, 0.3]], w: [1, 1.8, 1.9, 0.9] },
  brush: { p: [[0, 0], [-0.28, 0.25], [-0.6, 0.55], [-0.95, 0.65]], w: [1, 1.8, 2, 1] },
  squirrel: { p: [[0, 0], [-0.3, -0.12], [-0.48, -0.5], [-0.42, -0.9], [-0.15, -1.1], [0.08, -1.0]], w: [1, 1.5, 1.9, 1.9, 1.5, 0.8] },
  stub: { p: [[0, 0], [-0.6, -0.35], [-1, -0.5]], w: [1, 0.9, 0.7] },
  thin: { p: [[0, 0], [-0.3, 0.25], [-0.65, 0.45], [-1, 0.5]], w: [1, 0.7, 0.45, 0.3] },
  rope: { p: [[0, 0], [-0.12, 0.35], [-0.16, 0.75], [-0.14, 1]], w: [1, 0.7, 0.6, 0.6] },
  horse: { p: [[0, 0], [-0.3, 0.2], [-0.42, 0.6], [-0.38, 1]], w: [1, 1.6, 1.8, 1.2] },
  ring: { p: [[0, 0], [-0.35, 0.2], [-0.7, 0.42], [-1, 0.55]], w: [1, 1.15, 1.1, 0.8] },
  puff: { p: [[0, 0], [-0.6, -0.4], [-1, -0.2]], w: [1.6, 1.8, 1.4] },
};

// ---- the quadruped ----------------------------------------------------------
const BODY = {
  L: 26, D: 13, Dh: 11, tuck: 0.25, rump: 0.45, chest: 0.32, arch: 0, wither: 0, sag: 0,
  legF: 16, legH: 16, lw: 3.6, thigh: 1.5, fore: 1.2, paw: 1, foot: 'paw', stance: 'dog',
  neck: { len: 7, ang: 52, w: 7, x: 0.86 },
  tail: { type: 'saber', len: 13, w: 2.6, ang: 0 },
  coat: C.tan, nose: C.nose, poses: ['stand', 'walk'],
};

function legRel(kind, st) {
  if (st === 'hoof') return kind === 'f' ? [[0, 0], [-0.04, 0.4], [-0.01, 0.66], [0, 0.9]] : [[0, 0], [0.12, 0.33], [-0.12, 0.62], [-0.06, 0.9]];
  if (st === 'column') return kind === 'f' ? [[0, 0], [0, 0.5], [0.02, 1]] : [[0, 0], [0.06, 0.45], [0.02, 1]];
  if (st === 'bear') return kind === 'f' ? [[0, 0], [-0.04, 0.45], [0, 1]] : [[0, 0], [0.12, 0.4], [-0.04, 0.78], [0, 1]];
  return kind === 'f' ? [[0, 0], [-0.08, 0.4], [-0.03, 0.8], [0.02, 1]] : [[0, 0], [0.18, 0.36], [-0.13, 0.7], [-0.07, 1]];
}

export function quad(S0, o = {}) {
  const S = { ...BODY, ...S0, neck: { ...BODY.neck, ...S0.neck }, tail: { ...BODY.tail, ...S0.tail }, head: { ...HEAD, ...S0.head } };
  let pose = S.poses.includes(o.pose) ? o.pose : 'stand';
  if (S.poseMap && S.poseMap[pose]) pose = S.poseMap[pose];
  const coat = o.color || S.coat, under = S.under || coat;
  const legCol = S.legCol || coat, farLeg = dark(legCol, 0.22), farCoat = dark(coat, 0.22);
  const { D, Dh, lw } = S, H = S.head;
  const L = S.L * (pose === 'sit' ? S.sitComp ?? 0.68 : pose === 'lie' ? 0.9 : 1);
  const ts = -0.4 * D - S.wither, bs = 0.6 * D, th = -0.45 * Dh, bh = 0.55 * Dh, R = S.rump * Dh, Cx = S.chest * D;
  const body = S.bodyPts ? S.bodyPts(S) : [
    [-R, th * 0.05], [-R * 0.75, th * 0.82], [-R * 0.1, th], [L * 0.5, lerp(th, ts, 0.5) - S.arch + S.sag], [L * 0.88, ts],
    [L + Cx * 0.75, ts * 0.35], [L + Cx, bs * 0.35], [L + Cx * 0.45, bs * 0.9], [L * 0.8, bs],
    [L * 0.45, lerp(bh, bs, 0.5) - S.tuck * D], [L * 0.05, bh * 0.85], [-R * 0.75, bh * 0.55],
  ];
  const pawR = lw * 0.5 * S.paw, fh = S.foot === 'hoof' ? lw * 0.95 : S.foot === 'pad' ? lw * 0.25 : pawR;
  // place the body for the pose: hip joint Jh (world), body angle a (radians)
  let a = 0, Jh, Js;
  const placeOn = (aa, hx) => { const w = body.map(p => rot(p, aa)); const my = Math.max(...w.map(p => p[1])); return [hx, -my]; };
  if (pose === 'sit') {
    a = rad(-35);
    for (let i = 0; i < 8; i++) {
      Jh = placeOn(a, 0);
      const target = -(S.sitUp || S.legF * 0.97 + lw * 0.3);
      a = Math.asin(Math.max(-0.96, Math.min(0, (target - Jh[1]) / L)));
    }
    Jh = placeOn(a, 0);
  } else if (pose === 'lie') {
    a = rad(-4); Jh = placeOn(a, 0); Jh[1] += D * 0.05;
  } else {
    a = Math.asin((S.legH - S.legF) / L);
    Jh = [0, -S.legH];
  }
  Js = add(Jh, rot([L, 0], a));
  const W = p => add(Jh, rot(p, a));
  const btf = tfOf(Jh, a * 180 / Math.PI);
  const bodyW = body.map(W);
  track(bodyW);
  const dBody = smooth(body);

  // legs
  const lf = S.legF, lh = S.legH, st = S.stance;
  const legPts = (kind, J, l, swing = 0, lift = 0) => {
    let pts = legRel(kind, st).map(p => add(J, [p[0] * l, p[1] * (l - fh)]));
    if (swing) pts = pts.map(p => add(J, rot(sub(p, J), rad(swing))));
    if (lift) { const k = kind === 'f' ? (st === 'hoof' ? 2 : 1) : 2; const piv = pts[k]; pts = pts.map((p, i) => (i > k ? add(piv, rot(sub(p, piv), rad(kind === 'f' ? lift : -lift))) : p)); }
    else { const end = pts[pts.length - 1], k = (-fh - J[1]) / (end[1] - J[1] || 1); pts = pts.map(p => [p[0], J[1] + (p[1] - J[1]) * k]); }
    return pts;
  };
  const wsF = st === 'column' ? [lw * 1.2, lw * 1.05, lw] : st === 'hoof' ? [lw * 1.6, lw * 1.05, lw * 0.75, lw * 0.75] : [lw * S.fore * 1.25, lw * S.fore, lw * 0.85, lw * 0.85];
  const wsH = st === 'column' ? [lw * 1.5, lw * 1.15, lw] : st === 'hoof' ? [lw * S.thigh * 1.7, lw * 1.25, lw * 0.75, lw * 0.75] : [lw * S.thigh * 1.7, lw * 1.25, lw * 0.85, lw * 0.85];
  let legs; // [{pts, ws, far, kind}]
  if (pose === 'sit') {
    const fp = S.sitUp ? [Js, add(Js, [lf * 0.3, lf * 0.5]), add(Js, [lf * 0.62, lf * 0.25])] : [Js, add(Js, [-0.02 * lf, 0.45 * lf]), [Js[0] + 0.01 * lf, -lf * 0.12], [Js[0] + 0.03 * lf, -fh]];
    const hp = [Jh, [Jh[0] + lh * 0.36, Math.min(Jh[1] + lh * 0.12, -lw * 1.2)], [Jh[0] - lh * 0.06, -lw * 0.55], [Jh[0] + lh * 0.3, -fh]];
    legs = [{ pts: hp.map(p => add(p, [lw * 0.6, 0])), ws: wsH, far: 1, kind: 'h' }, { pts: fp.map(p => add(p, [lw * (S.sitUp ? -0.4 : 0.7), S.sitUp ? -lw * 0.5 : 0])), ws: wsF, far: 1, kind: 'f' }, { pts: fp, ws: wsF, kind: 'f' }, { pts: hp, ws: [wsH[0] * 1.15, ...wsH.slice(1)], kind: 'h', haunch: 1 }];
  } else if (pose === 'lie') {
    const fp = [Js, [Js[0] - lf * 0.08, -lw * 0.6], [Js[0] + lf * 0.15, -fh], [Js[0] + lf * 0.36, -fh]];
    const hp = [Jh, [Jh[0] + lh * 0.38, -lw * 0.75], [Jh[0] - lh * 0.12, -lw * 0.55], [Jh[0] + lh * 0.22, -fh]];
    legs = [{ pts: fp.map(p => add(p, [lw * 0.8, -lw * 0.1])), ws: wsF, far: 1, kind: 'f' }, { pts: fp, ws: wsF, kind: 'f' }, { pts: hp, ws: [wsH[0] * 1.15, ...wsH.slice(1)], kind: 'h', haunch: 1 }];
  } else if (pose === 'walk') {
    legs = [
      { pts: legPts('h', add(Jh, [lw * 0.3, 0]), lh, -14), ws: wsH, far: 1, kind: 'h' },
      { pts: legPts('f', add(Js, [-lw * 0.3, 0]), lf, 12, 55), ws: wsF, far: 1, kind: 'f' },
      { pts: legPts('f', Js, lf, -16), ws: wsF, kind: 'f' },
      { pts: legPts('h', Jh, lh, 15), ws: wsH, kind: 'h' },
    ];
  } else {
    legs = [
      { pts: legPts('h', add(Jh, [lw * 0.9, 0]), lh, -3), ws: wsH, far: 1, kind: 'h' },
      { pts: legPts('f', add(Js, [-lw * 0.9, 0]), lf, 3), ws: wsF, far: 1, kind: 'f' },
      { pts: legPts('f', Js, lf, -2), ws: wsF, kind: 'f' },
      { pts: legPts('h', Jh, lh, 2), ws: wsH, kind: 'h' },
    ];
  }
  // feet
  const footD = (lg) => {
    const e = lg.pts[lg.pts.length - 1], prev = lg.pts[lg.pts.length - 2];
    if (S.foot === 'paw') { const fl = (lg.kind === 'h' && S.footLen) || 1, dir = Math.atan2(e[1] - prev[1], e[0] - prev[0]) - Math.PI / 2; const c = add(e, rot([pawR * 0.55 * (fl > 1 ? fl * 1.2 : 1), 0], dir * 0.5)); return ell(c[0], c[1], pawR * 1.5 * fl, pawR); }
    if (S.foot === 'pad') return ell(e[0] + lw * 0.05, e[1] - lw * 0.05, lw * 0.62, lw * 0.32);
    return '';
  };
  const hoofD = (lg) => {
    const e = lg.pts[lg.pts.length - 1], prev = lg.pts[lg.pts.length - 2];
    const dir = Math.atan2(e[1] - prev[1], e[0] - prev[0]) - Math.PI / 2;
    const hw = lw * 0.42 * (S.hoofW || 1), hh = fh;
    const q = [[-hw, -0.1 * hh], [hw * 0.75, -0.1 * hh], [hw * 1.35, hh * 0.98], [-hw * 1.05, hh * 0.98]].map(p => add(e, rot(p, dir * 0.6)));
    if (S.cloven) return smooth([...q.slice(0, 3), [q[2][0] - hw * 0.4, q[2][1]], [q[2][0] - hw * 0.65, q[2][1] - hh * 0.4], [q[2][0] - hw * 0.95, q[2][1]], q[3]].map(p => [...p, 1]));
    return smooth(q.map(p => [...p, 1]));
  };
  for (const lg of legs) track(lg.pts);

  // neck & head
  const poseN = { stand: 0, walk: -4, sit: 14, lie: -2 }[pose];
  const na = rad(Math.min(88, S.neck.ang + poseN + (S.neck.sitAdd && pose === 'sit' ? S.neck.sitAdd : 0)));
  const Nb = W([L * S.neck.x, ts * 0.45]);
  const nlen = S.neck.len * (pose === 'lie' ? 0.85 : 1);
  const Ne = add(Nb, [Math.cos(na) * nlen, -Math.sin(na) * nlen]);
  const hm = headModel(H, coat);
  const ha = (pose === 'sit' ? H.ang - 8 : pose === 'lie' ? H.ang - 4 : H.ang) + (o.headAng || 0);
  const attach = H.attach || [-H.r * 0.35, H.r * 0.5];
  const Hc = sub(Ne, rot(attach, rad(ha)));
  const htf = tfOf(Hc, ha), HW = p => add(Hc, rot(p, rad(ha)));
  track(hm.pts.map(HW));
  if (H.bbox) track(H.bbox(H.r).map(HW));
  const dHead = smooth(hm.pts);
  const neckMid = mid(Nb, Ne, 0.5);
  const dNeck = S.neck.len > 0.5 ? limb([Nb, neckMid, Ne], [S.neck.w * 1.35, S.neck.w * 1.1, S.neck.w * 0.95]) : '';

  // ears
  const ear = (near) => {
    const base = near ? [H.ex * H.r, H.ey * H.r] : [(H.ex + (H.fe ?? 0.32)) * H.r, (H.ey + 0.06) * H.r];
    const es = H.es * (near ? 1 : 0.92), et = H.et + (near ? 0 : 6);
    if (EARS[H.ear]) { const p = xform(EARS[H.ear], es, et, base); return { up: 1, pts: p, inner: xform(EARS[H.ear].map(q => [q[0] * 0.55, q[1] * 0.62 + 0.04, q[2]]), es, et, base) }; }
    if (FLAPS[H.ear]) return { up: 0, pts: xform(FLAPS[H.ear], es, et, near ? base : add(base, [H.r * 0.05, -H.r * 0.06])) };
    return null;
  };
  const eN = H.ear !== 'none' ? ear(true) : null, eF = H.ear !== 'none' && H.farEar ? ear(false) : null;
  if (eN) track(eN.pts.map(HW));

  // tail
  const T = S.tail, TD = TAILS[T.type];
  let tailPts = null, tailWs, tailD = '';
  if (TD && T.len > 0) {
    const Tb = W(T.base || [-R * 0.82, th * 0.45]);
    let tp = TD.p.map(p => add(Tb, rot(mul(p, T.len), (T.keep && pose === 'sit' ? a * 0.15 : a) + rad(T.ang))));
    if (pose === 'walk' && !TD.over) tp = tp.map((p, i) => add(Tb, rot(sub(p, Tb), rad(-6 * i / tp.length))));
    if ((pose === 'sit' || pose === 'lie') && !TD.over && !T.keep) {
      if (S.tailSit === 'wrap') { const y = -T.w * 0.5; tp = [Tb, [Tb[0] - T.len * 0.1, lerp(Tb[1], y, 0.7)], [Tb[0] + T.len * 0.15, y], [Tb[0] + T.len * 0.45, y], [Tb[0] + T.len * 0.62, y - T.w * 0.5]]; }
      else tp = tp.map(p => (p[1] > -T.w * 0.5 ? [p[0] - (p[1] + T.w * 0.5) * 0.6, -T.w * 0.5] : p));
    }
    tp = tp.map((p, i) => (i && p[1] > -T.w * 0.5 ? [p[0], -T.w * 0.5] : p));
    tailPts = tp; tailWs = (TD.w.length < tp.length ? [...TD.w, ...Array(tp.length).fill(TD.w.at(-1))] : TD.w).map(k => k * T.w);
    if (pose !== 'stand' && pose !== 'walk' && S.tailSit === 'wrap') tailWs = tp.map((_, i) => T.w * (i === tp.length - 1 ? 0.8 : 0.95));
    tailD = T.type === 'horse' ? smooth(limbPts(tp, tailWs)) : limb(tp, tailWs);
    track(tp);
  }
  const tailOver = TD && TD.over, tailFront = pose !== 'stand' && pose !== 'walk' && S.tailSit === 'wrap';

  // ---- paint -----------------------------------------------------------------
  let back = '', strokes = '', fills = '', marks = '', lines = '', front = '';
  const farLegs = legs.filter(l => l.far), nearLegs = legs.filter(l => !l.far);
  const legD = lg => limb(lg.pts, lg.ws);
  // far side
  if (eF) back += grp(htf, part(smooth(eF.pts), dark(H.earCol || H.col || coat, eF.up ? 0.2 : 0.25)));
  if (tailD && !tailOver && !tailFront && S.tailBehind) back += part(tailD, T.col || coat);
  for (const lg of farLegs) {
    const d = legD(lg), fd = footD(lg);
    back += silStroke(d) + (fd ? silStroke(fd) : '') + silFill(d, farLeg) + (fd ? silFill(fd, farLeg) : '');
    if (S.socks) back += clip(d + fd, socks(S, lg, dark(S.socks.col, 0.18)));
    if (S.foot === 'hoof') back += part(hoofD(lg), dark(S.hoofCol || C.hoof, 0.15));
    if (S.foot === 'paw' && S.toes !== false) back += toes(lg, pawR);
  }
  if (S.behind) back += S.behind({ W, Jh, Js, a, coat, S, pose, htf, HW, hm });
  // the merged silhouette
  const sil = [];
  if (tailD && !tailOver && !tailFront && !S.tailBehind) { sil.push([tailD, T.col || coat]); if (T.fluff) sil.push([fluffD(limbPts(tailPts, tailWs.map(w => w * 0.8)), T.fluff, 2), T.col || coat]); }
  for (const lg of nearLegs) { sil.push([legD(lg), legCol]); const fd = footD(lg); if (fd) sil.push([fd, S.pawCol || legCol]); }
  if (dNeck) sil.push([dNeck, S.neckCol || coat]);
  sil.push([dBody, coat, btf]);
  let over = '';
  if (S.extra) for (const [d, col, space, under] of S.extra({ W, Jh, Js, a, coat, S, pose, body, Ne, Nb, legs, hm, HW })) { if (space === 'over') { over += part(d, col || coat, { sw: 1.2 }); continue; } sil[under ? 'unshift' : 'push']([d, col || coat, space === 'body' ? btf : space === 'head' ? htf : '']); }
  if (S.fluff) {
    const fr = S.fluff;
    sil.push([fluffD(body, fr, 3), coat, btf]);
    if (S.fluffLegs !== false) for (const lg of nearLegs) sil.push([fluffD(limbPts(lg.pts.slice(0, -1), lg.ws.map(w => w * 0.8)), fr * 0.7, 2), legCol]);
    if (dNeck && S.fluffNeck !== false) sil.push([fluffD(limbPts([Nb, Ne], [S.neck.w, S.neck.w * 0.9]), fr * 0.9, 2), coat]);
  }
  const hfl = H.fluff ? [fluffD(H.fluffPts ? H.fluffPts(hm) : hm.pts.slice(0, 5), H.fluff, 2, false), H.fluffCol || H.col || coat, htf] : null;
  if (hfl && H.fluffUnder) sil.push(hfl);
  sil.push([dHead, H.col || coat, htf]);
  if (hfl && !H.fluffUnder) sil.push(hfl);
  if (eN && eN.up) sil.push([smooth(eN.pts), H.earCol || coat, htf]);
  for (const [d, , tf] of sil) strokes += silStroke(d, tf);
  for (const [d, col, tf] of sil) fills += silFill(d, col, tf);
  // markings
  const mctx = { L, D, Dh, R, Cx, ts, bs, th, bh, body, r: rng(S.seed || 7), coat, under, pose };
  if (S.marks) marks += grp(btf, clip(dBody, S.marks(mctx)));
  if (S.socks) for (const lg of nearLegs) marks += clip(legD(lg) + footD(lg), socks(S, lg, S.socks.col));
  if (S.legMarks) for (const lg of nearLegs) marks += clip(legD(lg), S.legMarks(lg, mctx));
  if (S.neckMarks && dNeck) marks += clip(dNeck, S.neckMarks({ Nb, Ne, w: S.neck.w, coat, HW }));
  if (T.tip && tailPts) marks += clip(tailD, circle(...tailPts.at(-1), T.len * T.tipLen || T.len * 0.25, T.tip, { sw: 0 }));
  if (T.marks && tailPts) marks += clip(tailD, T.marks(tailPts, tailWs));
  const hctx = { ...hm, H, coat, under, pose, eN };
  if (H.marks) marks += grp(htf, clip(dHead, H.marks(hctx)));
  if (eN && eN.up && eN.inner && H.inner !== false) marks += grp(htf, fillOnly(smooth(eN.inner), H.inner || mix(coat, C.pink, 0.55)));
  // interior lines: haunch, elbow, belly
  for (const lg of nearLegs) {
    const [J, K] = lg.pts;
    if (lg.kind === 'h' && S.thighLine !== false) {
      if (lg.haunch) lines += stroke(`M${pp([add(J, [-lg.ws[0] * 0.15, -lg.ws[0] * 0.55])])}Q${pp([add(K, [lg.ws[1] * 0.9, -lg.ws[0] * 0.6]), add(K, [lg.ws[1] * 0.2, lg.ws[1] * 0.35])]).join(' ')}`, 1.1);
      else lines += stroke(`M${pp([add(J, [lg.ws[0] * 0.42, lg.ws[0] * 0.02])])}Q${pp([add(K, [lg.ws[1] * 0.85, -lg.ws[1] * 0.45]), add(K, [lg.ws[1] * 0.3, lg.ws[1] * 0.45])]).join(' ')}`, 1.1);
    }
    if (lg.kind === 'f' && S.elbowLine !== false && pose !== 'lie') lines += stroke(`M${pp([add(K, [-lg.ws[1] * 0.25, -lg.ws[1] * 1.2])])}Q${pp([add(K, [-lg.ws[1] * 0.65, -lg.ws[1] * 0.2]), add(K, [-lg.ws[1] * 0.4, lg.ws[1] * 0.5])]).join(' ')}`, 1);
    if (S.foot === 'hoof') front += part(hoofD(lg), S.hoofCol || C.hoof);
    if (S.foot === 'paw' && S.toes !== false) lines += toes(lg, pawR);
  }
  // head details
  let hd = '';
  if (eN && !eN.up) hd += part(smooth(eN.pts), H.earCol || coat) + (H.earMarks ? clip(smooth(eN.pts), H.earMarks(eN.pts)) : '');
  hd += face(H, hm, coat);
  if (H.extra) hd += H.extra(hctx);
  lines += grp(htf, hd);
  if (tailD && tailOver) front += part(tailD, T.col || coat) + (T.tip && tailPts ? clip(tailD, circle(...tailPts.at(-1), T.len * 0.3, T.tip, { sw: 0 })) : '') + (T.marks ? clip(tailD, T.marks(tailPts, tailWs)) : '');
  if (tailFront) front += part(tailD, T.col || coat) + (T.marks ? clip(tailD, T.marks(tailPts, tailWs)) : '') + (T.tip ? clip(tailD, circle(...tailPts.at(-1), T.len * 0.25, T.tip, { sw: 0 })) : '');
  if (S.front) front += S.front({ W, Jh, Js, a, coat, S, pose, htf, HW, hm, Ne, Nb, legs, btf, m: mctx });
  return back + strokes + fills + marks + over + lines + front;
}
function socks(S, lg, col) {
  const l = (lg.kind === 'f' ? S.legF : S.legH), want = l * (S.socks.h ?? 0.3) * (S.socks[lg.kind] ?? 1);
  if (want <= 0) return '';
  const pts = lg.pts, out = [pts[pts.length - 1]];
  let left = want;
  for (let i = pts.length - 1; i > 0 && left > 0; i--) {
    const seg = Math.hypot(...sub(pts[i], pts[i - 1]));
    if (seg >= left) { out.push(mid(pts[i], pts[i - 1], left / seg)); left = 0; } else { out.push(pts[i - 1]); left -= seg; }
  }
  out.reverse();
  const w = lg.ws.at(-1) * 1.9, e = pts[pts.length - 1], pr = lg.ws.at(-1) * 0.5 * (S.paw || 1);
  out.push(add(e, [pr * 0.8, pr * 0.6]));
  return path(limb(out.length > 1 ? out : [add(out[0], [0, -1]), out[0]], out.map((_, i) => (i === out.length - 1 ? pr * 3.6 : w)), true), col, { sw: 0 });
}
function toes(lg, pr) {
  if (pr < 0.9) return '';
  const e = lg.pts[lg.pts.length - 1];
  return [0.55, 1.05].map(k => line(e[0] + pr * k, e[1] + pr * 0.95, e[0] + pr * k, e[1] + pr * 0.3, { sw: 0.8 })).join('');
}
// eyes, nose, mouth, whiskers, in head-local coords
function face(H, hm, coat) {
  const { r, nx, mt, md, sd } = hm;
  let s = '';
  if (H.mouth !== false) {
    const m0 = [nx - sd * 0.08, md + sd * 0.2];
    const m1 = [hm.fx + H.sl * 0.3 - (H.jowl ? 0 : sd * 0.1), md + sd * (0.22 + H.jowl * 0.25)];
    s += stroke(`M${pp([m0])}Q${pp([[lerp(m0[0], m1[0], 0.5), m1[1] + sd * 0.12], m1]).join(' ')}`, 1);
  }
  if (H.nose) {
    const nr = sd * 0.22 * H.nose;
    if (H.noseShape === 'cat') s += path(`M${f(nx - nr * 1.3)} ${f(mt + nr * 0.3)}L${f(nx + nr * 0.4)} ${f(mt + nr * 0.1)}L${f(nx - nr * 0.1)} ${f(mt + nr * 1.3)}Z`, H.noseCol || C.pink, { sw: 0.8 });
    else if (H.noseShape === 'nostril') s += path(`M${f(nx - sd * 0.12)} ${f(mt + sd * 0.22)}q${f(sd * 0.2)} ${f(-sd * 0.12)} ${f(sd * 0.22)} ${f(sd * 0.12)}q${f(-sd * 0.02)} ${f(sd * 0.14)} ${f(-sd * 0.18)} ${f(sd * 0.1)}`, dark(H.col || coat, 0.5), { sw: 0.8 });
    else if (H.noseShape === 'snout') s += ellipse(nx + sd * 0.02, md - sd * 0.02, sd * 0.2, sd * 0.42, H.noseCol || mix(C.pink, coat, 0.3), { sw: 1 }) + ellipse(nx + sd * 0.06, md - sd * 0.1, sd * 0.05, sd * 0.1, INK, { sw: 0 });
    else s += path(smooth([[nx - nr * 1.35, mt + nr * 0.25], [nx - nr * 0.2, mt - nr * 0.15], [nx + nr * 0.95, mt + nr * 0.45], [nx + nr * 0.4, mt + nr * 1.35], [nx - nr * 0.9, mt + nr * 1.1]]), H.noseCol || C.nose, { sw: 0.9 });
  }
  if (H.whiskers) for (const k of [-1, 0, 1]) s += line(nx - sd * 0.25, md + k * sd * 0.12, nx + sd * 0.9, md + k * sd * 0.28 - sd * 0.05, { sw: 0.45, op: 0.75 });
  // eye: dark disc with a catch-light, ringed when the coat is dark so it reads
  const [ex, ey] = [H.eye[0] * r, H.eye[1] * r], er = Math.max(0.55, H.er * r);
  if (H.eyeShut) s += stroke(`M${f(ex - er * 1.1)} ${f(ey)}Q${f(ex)} ${f(ey + er * 0.9)} ${f(ex + er * 1.1)} ${f(ey - er * 0.1)}`, 1.1);
  else {
    const rim = H.rim || (lum(H.col || coat) < 0.3 ? mix(H.col || coat, '#fbf7ea', 0.35) : null);
    if (rim) s += circle(ex, ey, er * 1.45, rim, { sw: 0 });
    if (H.iris) s += circle(ex, ey, er * 1.15, H.iris, { sw: 0.7 }) + ellipse(ex + er * 0.1, ey, er * (H.slit ? 0.28 : 0.6), er * (H.slit ? 0.95 : 0.6), INK, { sw: 0 });
    else s += circle(ex, ey, er, H.eyeCol || C.eye, { sw: 0 });
    s += circle(ex + er * 0.35, ey - er * 0.35, er * 0.32, '#fff', { sw: 0 });
    if (H.brow) s += stroke(`M${f(ex - er * 1.3)} ${f(ey - er * 1.5)}Q${f(ex)} ${f(ey - er * 2.3)} ${f(ex + er * 1.4)} ${f(ey - er * 1.4)}`, 0.9);
  }
  return s;
}

// ---- registry helpers --------------------------------------------------------
// Each entry is normalised once so its standing height (or length) matches the brief,
// then centred on x = 0.
function entry(family, label, spec, size, by = 'h') {
  const raw = typeof spec === 'function' ? spec : o => quad(spec, o);
  TRACK = []; CID = 0;
  raw({ pose: 'stand' });
  const xs = TRACK.map(p => p[0]), ys = TRACK.map(p => p[1]);
  TRACK = null;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = by === 'w' ? size / (x1 - x0) : size / (Math.max(0.01, 0 - y0));
  const cx = (x0 + x1) / 2;
  return {
    family, label, w: Math.round((x1 - x0) * k), h: Math.round(-y0 * k),
    poses: (typeof spec === 'object' && spec.poses) || BODY.poses,
    draw(o = {}) { return scaled(-cx * k, 0, k, () => raw(o)); },
  };
}
const DOGPOSES = ['stand', 'walk', 'sit', 'lie'];

// =================================================================================
// DOGS
// =================================================================================
const dogBase = {
  L: 20, D: 12, Dh: 10, legF: 16, legH: 16.5, lw: 3.4, tuck: 0.28, poses: DOGPOSES,
  neck: { len: 6, ang: 55, w: 6.5 },
  head: { r: 5, sl: 5.2, sd: 4.2, md: 1.6, stop: 0.55, ear: 'drop', es: 5, et: 0, ex: -0.3, ey: -0.6, ang: 8 },
  tail: { type: 'saber', len: 12, w: 2.4 },
};
const dog = (spec) => ({ ...dogBase, ...spec, neck: { ...dogBase.neck, ...spec.neck }, head: { ...dogBase.head, ...spec.head }, tail: { ...dogBase.tail, ...spec.tail } });
// common markings, body-local
const M = {
  belly: (col, k = 1) => m => path(smooth([[m.L * 0.05, m.bh * 0.5], [m.L * 0.5, m.bs * 0.4 * k], [m.L + m.Cx * 0.9, m.bs * 0.05 - m.D * 0.1 * (k - 1)], [m.L + m.Cx * 1.3, m.bs], [m.L * 0.5, m.bs * 1.5], [m.L * 0.05, m.bh * 1.3]]), col, { sw: 0 }),
  chest: (col, k = 1) => m => ellipse(m.L + m.Cx * 0.6, m.bs * 0.55, m.Cx * 1.1 * k, m.D * 0.42 * k, col, { sw: 0 }),
  saddle: (col, k = 1) => m => path(smooth([[-m.R * 1.1, m.th * 1.4], [m.L * 0.4, m.ts * 1.5], [m.L * 0.95, m.ts * 1.3], [m.L * 0.9, m.ts * (1 - 0.8 * k) + m.D * 0.12 * k], [m.L * 0.45, m.th * (1 - k) + m.D * 0.12 * k], [-m.R * 0.2, m.th * (1 - k) + m.bh * 0.2 * k], [-m.R * 1.1, m.th * (1 - k) + m.bh * 0.2 * k]]), col, { sw: 0 }),
  patches: (col, n = 4, sz = 1) => m => Array.from({ length: n }, () => {
    const cx = m.r.range(-m.R, m.L + m.Cx), cy = m.r.range(m.ts, m.bs * 0.6), rx = m.D * m.r.range(0.25, 0.5) * sz;
    return path(smooth(ellPts(cx, cy, rx, rx * m.r.range(0.6, 0.9), m.r.range(-30, 30), 7).map(p => add(p, [m.r.range(-0.15, 0.15) * rx, m.r.range(-0.15, 0.15) * rx])), true, 1.1), col, { sw: 0 });
  }).join(''),
  stripes: (col, n = 9, w = 1, sk = 0) => m => Array.from({ length: n }, (_, i) => {
    const x = lerp(-m.R * 0.9, m.L + m.Cx * 0.3, (i + 0.5) / n) + m.r.range(-0.6, 0.6), ww = m.D * 0.09 * w * m.r.range(0.7, 1.2);
    return band(`M${f(x + sk)} ${f(m.ts * 1.4)}Q${f(x + ww + sk * 0.3)} ${f(m.ts * 0.3)} ${f(x - ww * 0.5)} ${f(m.bs * m.r.range(0.25, 0.65))}`, col, (ww * 5) / 5);
  }).join(''),
  brindle: (col) => m => Array.from({ length: 26 }, (_, i) => {
    const x = lerp(-m.R, m.L + m.Cx, i / 25) + m.r.range(-0.8, 0.8);
    return band(`M${f(x)} ${f(m.ts * 1.3)}L${f(x + m.r.range(-1.2, 1.2))} ${f(m.bs * 1.2)}`, col, m.r.range(0.4, 0.9) * m.D * 0.06, 0.55);
  }).join(''),
  spots: (col, n = 30, sz = 1) => m => Array.from({ length: n }, () => circle(m.r.range(-m.R, m.L + m.Cx), m.r.range(m.ts, m.bs), m.D * 0.05 * sz * m.r.range(0.7, 1.3), col, { sw: 0 })).join(''),
  join: (...fs) => m => fs.map(fn => fn(m)).join(''),
};
// head markings, head-local
const HM = {
  muzzle: (col, k = 1) => h => path(smooth([[h.fx - h.r * 0.15 * k, h.mt - h.r * 0.1], [h.nx + h.sd, h.mt - h.sd * 0.3], [h.nx + h.sd, h.mb + h.sd], [h.fx - h.r * 0.25 * k, h.mb + h.r * 0.4], [h.fx - h.r * 0.45 * k, h.md]]), col, { sw: 0 }),
  blaze: (col, w = 0.25) => h => path(smooth([[-h.r * 0.2, -h.r * 1.1], [h.r * 0.5, -h.r * 1.0], [h.fx + h.r * 0.3, h.mt - h.r * 0.05], [h.nx + h.sd, h.mt - h.sd * 0.2], [h.nx + h.sd, h.mb + h.sd], [h.fx, h.mb + h.r * 0.3], [h.fx - h.r * w, h.mt + h.r * 0.1], [h.r * 0.2, -h.r * 0.75 + w * h.r]]), col, { sw: 0 }),
  mask: (col) => h => path(smooth([[-h.r * 1.2, -h.r * 1.2], [h.r * 0.25, -h.r * 1.2], [h.r * 0.75, -h.r * 0.55], [h.r * 0.55, -h.r * 0.42], [h.r * 0.45, -h.r * 0.05], [h.r * 0.1, -h.r * 0.12], [-h.r * 0.1, h.r * 0.1], [-h.r * 1.2, h.r * 0.2]]), col, { sw: 0 }),
  eyeSpot: (col) => h => circle(h.H.eye[0] * h.r + h.r * 0.12, h.H.eye[1] * h.r - h.r * 0.32, h.r * 0.13, col, { sw: 0 }),
  cheek: (col) => h => path(smooth([[h.fx - h.r * 0.1, h.md - h.sd * 0.1], [h.nx + h.sd, h.md], [h.nx + h.sd, h.mb + h.sd], [-h.r * 0.2, h.r * 1.3], [-h.r * 0.25, h.r * 0.5], [h.r * 0.2, h.r * 0.2]]), col, { sw: 0 }),
  join: (...fs) => h => fs.map(fn => fn(h)).join(''),
};

// extra silhouette parts: [d, colour, space] with space 'body' | 'head' | '' (world)
const FX = {
  // long hair falling from the belly to the ground (yorkie, shih tzu, maltese)
  skirt: (k = 0.92, col) => ({ W, body, pose }) => {
    if (pose === 'lie') return [];
    const top = [body[11], body[10], body[9], body[8], body[7]].map(W);
    const y0 = Math.max(...top.map(p => p[1]));
    const bot = top.slice().reverse().map((p, i) => [p[0] + (i % 2 ? 0.6 : -0.6), lerp(p[1], -0.6, k) + (i % 2 ? -0.8 : 0)]);
    return [[smooth([...top, ...bot]), col]];
  },
  // feathering under the chest and belly and behind the legs (golden, setter, cavalier)
  feather: (len = 3, col) => ({ W, body, legs, pose }) => {
    const out = [];
    const b = [body[11], body[10], body[9], body[8], body[7]];
    const fr = [...b, ...b.slice().reverse().map((p, i) => [p[0] + (i % 2 ? 1.2 : -0.8), p[1] + len * (i % 2 ? 0.7 : 1)])];
    out.push([smooth(fr), col, 'body', 1]);
    for (const lg of legs.filter(l => !l.far)) {
      const [J, K, E] = lg.pts, ww = lg.ws[1];
      out.push([smooth([add(J, [-ww * 0.4, 0]), add(K, [-ww * 0.5, 0]), add(mid(K, E, 0.6), [-ww * 0.5, 0]), add(mid(K, E, 0.6), [-ww * 0.5 - len * 0.6, -len * 0.1]), add(K, [-ww * 0.5 - len * 0.8, 0]), add(J, [-ww * 0.5 - len * 0.5, 0])]), col, '', 1]);
    }
    return out;
  },
  // poodle-clip pompoms: ankles, hips, topknot, tail tip, ears
  poms: (col) => ({ legs, pose, S }) => {
    const out = [];
    for (const lg of legs.filter(l => !l.far)) { const e = lg.pts[lg.pts.length - 2]; out.push([circ(mid(e, lg.pts.at(-1), 0.4), lg.ws[2] * 1.05), col]); }
    return out;
  },
  // a woolly ruff over chest and shoulders (poodle clip, lion mane): body points i..j
  mane: (i = 3, j = 9, r = 1.8, col) => ({ body }) => { const b = body.slice(i, j + 1); return [[smooth(b) + fluffD(b, r, 3), col, 'body']]; },
  hipPom: (k = 0.42, col) => ({ body, S }) => [[circ(mid(body[1], body[11], 0.45), S.Dh * k) + fluffD(ellPts(...mid(body[1], body[11], 0.45), S.Dh * k, S.Dh * k, 0, 8), S.Dh * 0.12, 1), col, 'body']],
  join: (...fs) => c => fs.flatMap(fn => fn(c)),
};
const bow = (x, y, k, col) => path(`M${f(x)} ${f(y)}L${f(x - k)} ${f(y - k * 0.6)}L${f(x - k)} ${f(y + k * 0.6)}ZM${f(x)} ${f(y)}L${f(x + k)} ${f(y - k * 0.6)}L${f(x + k)} ${f(y + k * 0.6)}Z`, col, { sw: 0.7 }) + circle(x, y, k * 0.3, col, { sw: 0.7 });
const headFluff = (col, k = 1) => h => fluffD([[-h.r * 0.9, h.r * 0.3], [-h.r * 0.9, -h.r * 0.8], [0, -h.r * 1.15], [h.r * 0.6, -h.r * 0.85]], h.r * 0.38 * k, 2, false);

// Dog sizes are head heights in figure units.
const DOGS = {
  dog: ['Dog (mutt)', { coat: C.tan, marks: M.chest(C.cream, 0.8), head: { ear: 'fold', es: 3.6, ex: -0.1, ey: -0.85, marks: HM.muzzle(C.cream, 0.6) }, tail: { type: 'saber' } }, 30],
  'pit-bull': ['Pit bull', {
    coat: '#8f8c8a', L: 19, D: 13.5, Dh: 10, legF: 14, legH: 14.5, lw: 4.2, thigh: 1.6, chest: 0.42, tuck: 0.35,
    neck: { len: 5, w: 8.5, ang: 48 }, marks: M.chest(C.white, 0.9), socks: { col: C.white, h: 0.15, h: 0.15 },
    head: { r: 5.6, sl: 4, sd: 5.2, md: 1.9, stop: 0.75, cheek: 1, jaw: 0.5, ear: 'rose', es: 4.2, ex: -0.05, ey: -0.85, er: 0.13, farEar: true, marks: HM.blaze(C.white, 0.05), extra: h => stroke(`M${f(h.r * 0.1)} ${f(h.r * 0.6)}Q${f(h.r * 0.6)} ${f(h.r * 0.25)} ${f(h.fx + h.sl * 0.35)} ${f(h.md + h.sd * 0.25)}`, 0.9) },
    tail: { type: 'low', len: 10, w: 2.4 },
  }, 32],
  chihuahua: ['Chihuahua', {
    coat: C.fawn, L: 14, D: 9, Dh: 7.5, legF: 10.5, legH: 11, lw: 1.9, thigh: 1.6, chest: 0.4, tuck: 0.35,
    neck: { len: 4, w: 4, ang: 60 },
    head: { r: 5.2, dome: 1.15, sl: 2.3, sd: 2.6, md: 1.6, stop: 1, ear: 'bat', es: 6.2, et: 18, ex: -0.25, ey: -0.7, er: 0.2, fe: 0.45, ang: 0, marks: HM.muzzle(light(C.fawn, 0.35), 0.4) },
    tail: { type: 'sickle', len: 8, w: 1.5 },
  }, 15],
  'french-bulldog': ['French bulldog', {
    coat: '#d2a874', L: 15, D: 12.5, Dh: 9, legF: 9.5, legH: 10, lw: 3.4, thigh: 1.5, chest: 0.48, tuck: 0.4, rump: 0.4,
    neck: { len: 3, w: 8, ang: 50 }, marks: M.chest(C.cream, 0.7),
    head: { r: 5.6, dome: 1.05, sl: 1.1, sd: 3.8, md: 1.6, stop: 1, jowl: 0.35, cheek: 0.6, ear: 'bat', es: 5.8, et: 6, ex: -0.2, ey: -0.82, er: 0.17, fe: 0.5, nose: 1.1, ang: -2,
      marks: HM.muzzle('#5a473a', 0.3), extra: h => stroke(`M${f(h.fx - h.r * 0.15)} ${f(h.mt - h.r * 0.22)}Q${f(h.fx + h.r * 0.25)} ${f(h.mt - h.r * 0.02)} ${f(h.fx + h.r * 0.05)} ${f(h.md + h.sd * 0.25)}`, 0.9) },
    tail: { type: 'stub', len: 2.2, w: 2.2 },
  }, 22],
  'english-bulldog': ['English bulldog', {
    coat: '#c98b55', L: 16, D: 14, Dh: 10.5, legF: 8, legH: 10, lw: 4.4, thigh: 1.35, chest: 0.55, tuck: 0.3, rump: 0.3, arch: 1.2,
    neck: { len: 1.5, w: 10, ang: 15 }, marks: M.join(M.chest(C.white, 1.1), M.belly(C.white)), socks: { col: C.white, h: 0.35 },
    head: { r: 7, dome: 0.92, sl: 1.5, sd: 5.4, md: 2.3, stop: 1, jowl: 1, cheek: 1.3, jaw: 1, ear: 'rose', es: 3.6, ex: -0.15, ey: -0.85, er: 0.12, nose: 0.75, ang: -6,
      marks: HM.join(HM.blaze(C.white, 0.15), HM.muzzle(C.white, 0.5)),
      extra: h => stroke(`M${f(h.r * 0.05)} ${f(-h.r * 0.55)}Q${f(h.r * 0.45)} ${f(-h.r * 0.8)} ${f(h.fx + h.r * 0.2)} ${f(-h.r * 0.4)}`, 0.9) + stroke(`M${f(h.fx - h.r * 0.25)} ${f(h.mt - h.r * 0.2)}Q${f(h.fx + h.r * 0.3)} ${f(h.mt - h.r * 0.05)} ${f(h.fx + h.r * 0.05)} ${f(h.md + h.sd * 0.25)}`, 0.9) },
    tail: { type: 'stub', len: 2.4, w: 2.4, ang: 50 },
  }, 25],
  labrador: ['Labrador retriever', {
    coat: '#e0bd7a', L: 21, D: 12.5, Dh: 10.5, legF: 16, legH: 16.5, lw: 3.7, chest: 0.38, tuck: 0.22,
    neck: { len: 6, w: 7.5, ang: 52 },
    head: { r: 5.2, sl: 5, sd: 4.4, md: 1.8, stop: 0.55, jowl: 0.15, ear: 'drop', es: 4.6, ex: -0.25, ey: -0.62, nose: 1.05 },
    tail: { type: 'saber', len: 13, w: 3.4 },
  }, 38],
  'golden-retriever': ['Golden retriever', {
    coat: '#d39a4c', L: 21, D: 12.5, Dh: 10.5, legF: 16, legH: 16.5, lw: 3.6, chest: 0.4, tuck: 0.2,
    neck: { len: 6, w: 8, ang: 52 }, extra: FX.feather(3.2, '#dba760'),
    head: { r: 5.1, sl: 4.9, sd: 4.1, md: 1.7, stop: 0.55, ear: 'drop', es: 5, ex: -0.25, ey: -0.62 },
    tail: { type: 'brush', len: 13, w: 2.6, ang: -10 },
  }, 38],
  doodle: ['Doodle', {
    coat: '#e2b98a', L: 20, D: 12.5, Dh: 10.5, legF: 16, legH: 16.5, lw: 4, tuck: 0.1, fluff: 2.1,
    neck: { len: 5, w: 8.5, ang: 58 },
    head: { r: 5.5, sl: 3.8, sd: 4.6, md: 2, stop: 0.7, ear: 'fringe', es: 4.4, ex: -0.3, ey: -0.6, fluff: 1.8, er: 0.14,
      extra: h => fillOnly(fluffD([[h.fx, h.mb - 0.5], [h.nx - 1, h.mb + 0.6], [h.nx + 0.6, h.md + 0.5]], 1.2, 2, false), '#e2b98a') },
    tail: { type: 'up', len: 10, w: 4, ang: -20 },
  }, 36],
  poodle: ['Standard poodle', {
    coat: '#f1ead8', L: 17, D: 11.5, Dh: 8.5, legF: 18, legH: 18.5, lw: 2.6, tuck: 0.4, chest: 0.4, thigh: 1.3,
    extra: FX.join(FX.mane(3, 9, 1.7), FX.hipPom(0.5), FX.poms()),
    neck: { len: 8, w: 6.5, ang: 64 }, neckMarks: () => '',
    head: { r: 4.4, sl: 5.8, sd: 3, md: 1.3, stop: 0.25, ear: 'fringe', es: 4.4, ex: -0.3, ey: -0.5, fluff: 2.2, er: 0.14,
      fluffPts: h => [[-h.r * 0.8, -h.r * 0.25], [-h.r * 0.8, -h.r * 1.0], [-h.r * 0.1, -h.r * 1.4], [h.r * 0.5, -h.r * 1.05]] },
    tail: { type: 'up', len: 8, w: 1.6, ang: -10 },
    front: ({ legs, S }) => { const t = S._tailTip; return ''; },
  }, 40],
  'toy-poodle': ['Toy poodle', {
    coat: '#d9a26a', L: 12, D: 9, Dh: 7.5, legF: 10, legH: 10.5, lw: 2.2, tuck: 0.2, chest: 0.4, fluff: 1.5,
    neck: { len: 4, w: 5, ang: 62 },
    head: { r: 4.4, sl: 3.6, sd: 2.6, md: 1.2, stop: 0.6, ear: 'fringe', es: 4, ex: -0.3, ey: -0.55, fluff: 1.8, er: 0.16 },
    tail: { type: 'up', len: 5, w: 3, ang: -10 },
  }, 18],
  yorkie: ['Yorkshire terrier', {
    coat: '#6f7680', legCol: '#c99a5f', L: 13, D: 8.5, Dh: 7, legF: 8, legH: 8.5, lw: 1.9, chest: 0.4, tuck: 0.1,
    extra: FX.skirt(0.82), neck: { len: 3.5, w: 4.5, ang: 60 }, neckCol: '#c99a5f',
    head: { r: 4.4, col: '#c99a5f', sl: 2.6, sd: 2.6, md: 1.2, stop: 0.85, ear: 'prick', es: 3.6, ex: -0.1, ey: -0.85, er: 0.17, fluff: 0.9, ang: 0,
      extra: h => bow(-h.r * 0.1, -h.r * 1.2, h.r * 0.38, P.red) },
    tail: { type: 'up', len: 5, w: 2.2, ang: -10 },
  }, 14],
  'shih-tzu': ['Shih tzu', {
    coat: '#f1ead8', L: 15, D: 9.5, Dh: 8, legF: 7, legH: 7.5, lw: 2.4, chest: 0.4, tuck: 0, seed: 5,
    extra: FX.skirt(0.92), marks: M.patches('#c99a5f', 2, 1.3),
    neck: { len: 3, w: 6, ang: 55 },
    head: { r: 5, col: '#f1ead8', sl: 1.4, sd: 3.6, md: 1.6, stop: 1, ear: 'fringe', es: 4.6, ex: -0.3, ey: -0.6, er: 0.17, fluff: 1.3, ang: -4, earCol: '#c99a5f',
      marks: h => ellipse(-h.r * 0.35, -h.r * 0.3, h.r * 0.9, h.r * 1.1, '#c99a5f', { sw: 0 }),
      extra: h => fillOnly(fluffD([[h.fx - 0.5, h.mb], [h.nx - 0.5, h.mb + 0.9], [h.nx + 0.8, h.md + 0.3]], 1.1, 2, false), '#f1ead8') + circle(0, -h.r * 1.15, h.r * 0.22, P.rose, { sw: 0.8 }) },
    tail: { type: 'curl', len: 6, w: 3.8 },
  }, 18],
  maltese: ['Maltese', {
    coat: '#f8f4ea', L: 13, D: 8.5, Dh: 7, legF: 7, legH: 7.5, lw: 2, chest: 0.4, tuck: 0,
    extra: FX.skirt(0.95), neck: { len: 3, w: 5, ang: 58 },
    head: { r: 4.4, sl: 2.4, sd: 2.6, md: 1.3, stop: 0.85, ear: 'fringe', es: 4.4, ex: -0.3, ey: -0.6, er: 0.18, fluff: 1.1, ang: 0,
      extra: h => circle(-h.r * 0.1, -h.r * 1.12, h.r * 0.18, P.pink, { sw: 0.8 }) },
    tail: { type: 'curl', len: 5.5, w: 3.4 },
  }, 15],
  havanese: ['Havanese', {
    coat: '#e8d2ae', L: 14, D: 9.5, Dh: 8, legF: 9, legH: 9.5, lw: 2.4, chest: 0.4, tuck: 0.05, fluff: 1.2, seed: 9,
    extra: FX.skirt(0.6), marks: M.patches('#a8845a', 2, 1.1),
    neck: { len: 3, w: 5.5, ang: 58 },
    head: { r: 4.6, sl: 2.8, sd: 3, md: 1.4, stop: 0.75, ear: 'fringe', es: 4.4, ex: -0.3, ey: -0.6, er: 0.16, fluff: 1.2, ang: 0, earCol: '#a8845a' },
    tail: { type: 'curl', len: 6, w: 3.4 },
  }, 18],
  pomeranian: ['Pomeranian', {
    coat: '#dc8c3e', L: 10, D: 9, Dh: 7.5, legF: 6.5, legH: 7, lw: 2, chest: 0.4, tuck: 0, fluff: 2.4, fluffLegs: false,
    neck: { len: 2.5, w: 7, ang: 55 },
    head: { r: 4, sl: 2.4, sd: 2.1, md: 1, stop: 0.75, ear: 'prick', es: 2.5, ex: -0.05, ey: -0.95, er: 0.17, fluff: 1.6, ang: 0,
      fluffPts: h => [[h.r * 0.2, h.r * 1.0], [-h.r * 0.8, h.r * 0.6], [-h.r * 1.0, -h.r * 0.4], [-h.r * 0.4, -h.r * 1.0]], marks: HM.muzzle(light('#dc8c3e', 0.3), 0.2) },
    tail: { type: 'curl', len: 7, w: 4.5 },
  }, 14],
  dachshund: ['Dachshund', {
    coat: '#a8532c', L: 27, D: 10.5, Dh: 8, legF: 6, legH: 6.6, lw: 2.8, thigh: 1.4, chest: 0.5, tuck: 0.12, rump: 0.4,
    neck: { len: 5, w: 5.5, ang: 50 },
    head: { r: 4, sl: 5.8, sd: 3, md: 1.4, stop: 0.35, ear: 'long', es: 3.6, ex: -0.25, ey: -0.55, ang: 6 },
    tail: { type: 'out', len: 11, w: 2, ang: 12 },
  }, 16],
  beagle: ['Beagle', {
    coat: '#c98a4b', L: 19, D: 11, Dh: 9.5, legF: 13, legH: 13.5, lw: 3, chest: 0.35, tuck: 0.2,
    marks: M.join(M.saddle(C.black, 0.45), M.belly(C.white)), socks: { col: C.white, h: 0.5 },
    neck: { len: 5, w: 6.5, ang: 55 },
    head: { r: 4.6, sl: 4.4, sd: 3.6, md: 1.6, stop: 0.6, ear: 'long', es: 3.8, ex: -0.25, ey: -0.6, marks: HM.join(HM.blaze(C.white, 0.15)) },
    tail: { type: 'up', len: 10, w: 2.4, tip: C.white, tipLen: 0.3, ang: -8 },
  }, 25],
  corgi: ['Corgi', {
    coat: '#d4893f', L: 21, D: 11, Dh: 10, legF: 6, legH: 6.5, lw: 3.1, thigh: 1.3, chest: 0.5, tuck: 0.08, rump: 0.5,
    marks: M.join(M.belly(C.white), M.chest(C.white, 1)), socks: { col: C.white, h: 0.7 },
    neck: { len: 4, w: 7, ang: 52 }, neckMarks: ({ Nb, Ne, w }) => circle(...mid(Nb, Ne, 0.6), w * 0.55, C.white, { sw: 0 }),
    head: { r: 4.6, sl: 3.8, sd: 3, md: 1.4, stop: 0.55, cheek: 0.3, ear: 'tall', es: 5.2, et: -4, ex: -0.1, ey: -0.85, ang: 2, marks: HM.join(HM.muzzle(C.white, 0.15), HM.blaze(C.white, 0.08)) },
    tail: { type: 'stub', len: 2, w: 3 },
  }, 20],
  boxer: ['Boxer', {
    coat: '#c88a4e', L: 17, D: 12.5, Dh: 9.5, legF: 18, legH: 18.5, lw: 3.3, chest: 0.45, tuck: 0.48, rump: 0.4,
    marks: M.chest(C.white, 0.9), socks: { col: C.white, h: 0.12 },
    neck: { len: 7, w: 7, ang: 58 },
    head: { r: 4.8, dome: 1.05, sl: 2.6, sd: 4.3, md: 1.9, stop: 1, jowl: 0.4, jaw: 0.3, ear: 'fold', es: 3.2, ex: -0.1, ey: -0.85, er: 0.14,
      marks: HM.muzzle('#4a3a30', 0.6),
      extra: h => stroke(`M${f(h.r * 0.15)} ${f(-h.r * 0.7)}Q${f(h.r * 0.45)} ${f(-h.r * 0.85)} ${f(h.r * 0.7)} ${f(-h.r * 0.62)}`, 0.8) },
    tail: { type: 'stub', len: 3, w: 2.2, ang: -20 },
  }, 40],
  rottweiler: ['Rottweiler', {
    coat: C.black, L: 20, D: 14, Dh: 11, legF: 16, legH: 16.5, lw: 4.2, chest: 0.45, tuck: 0.25,
    marks: M.chest('#a5602f', 0.5), socks: { col: '#a5602f', h: 0.3 },
    neck: { len: 5, w: 9, ang: 50 },
    head: { r: 5.6, sl: 3.8, sd: 4.6, md: 1.9, stop: 0.8, cheek: 0.8, jowl: 0.3, ear: 'fold', es: 3, ex: 0, ey: -0.85, er: 0.13,
      marks: HM.join(HM.muzzle('#a5602f', 0.15), HM.eyeSpot('#a5602f')) },
    tail: { type: 'stub', len: 2.5, w: 3 },
  }, 44],
  'german-shepherd': ['German shepherd', {
    coat: '#c58a48', L: 23, D: 13, Dh: 10, legF: 17, legH: 14.5, lw: 3.6, thigh: 1.7, chest: 0.4, tuck: 0.3, rump: 0.55,
    marks: M.saddle(C.black, 1.1),
    neck: { len: 7, w: 7.5, ang: 50 }, neckMarks: ({ Nb, Ne, w }) => path(`M${pp([add(Nb, [-w, -w * 0.2]), add(Ne, [-w * 0.4, -w * 0.5]), add(Ne, [w * 0.15, -w * 0.4])]).join('L')}L${pp([add(Nb, [w * 0.3, -w * 0.3])])}Z`, C.black, { sw: 0 }),
    head: { r: 4.8, sl: 5.6, sd: 3.8, md: 1.6, stop: 0.45, ear: 'tall', es: 5.4, et: -6, ex: -0.15, ey: -0.82, ang: 10,
      marks: HM.join(HM.muzzle(C.black, 0.25)), earCol: '#3c302a' },
    tail: { type: 'brush', len: 15, w: 2.8, ang: 18, marks: pts => path(limb(pts.slice(0), [1, 2, 2.5, 1.5].map(k => k * 2.5)), C.black, { sw: 0, op: 0.85 }) },
  }, 44],
  husky: ['Siberian husky', {
    coat: '#6f737a', L: 20, D: 12, Dh: 10, legF: 16, legH: 16.5, lw: 3.4, chest: 0.4, tuck: 0.25,
    marks: M.join(M.belly(C.white), M.chest(C.white, 1.1)), socks: { col: C.white, h: 0.85 },
    neck: { len: 6, w: 7.5, ang: 55 }, neckMarks: ({ Nb, Ne, w }) => path(`M${pp([add(Nb, [w * 0.2, w * 0.7]), add(Ne, [w * 0.2, w * 0.5]), add(Ne, [w * 0.9, 0]), add(Nb, [w * 1.2, 0])]).join('L')}Z`, C.white, { sw: 0 }),
    head: { r: 5, sl: 4.4, sd: 3.6, md: 1.6, stop: 0.5, ear: 'prick', es: 4.2, et: -4, ex: -0.1, ey: -0.85, iris: '#8ec9e6', er: 0.15,
      marks: h => path(smooth([[-h.r * 1.2, -h.r * 1.3], [h.r * 0.2, -h.r * 1.3], [h.r * 0.8, -h.r * 0.75], [h.fx + h.r * 0.2, h.mt - h.r * 0.15], [h.r * 0.75, -h.r * 0.45], [h.r * 0.15, -h.r * 0.42], [-h.r * 0.15, -h.r * 0.05], [-h.r * 0.55, h.r * 0.2], [-h.r * 1.2, h.r * 0.1]]), '#6f737a', { sw: 0 }), col: C.white },
    tail: { type: 'sickle', len: 11, w: 3.6, tip: C.white },
  }, 36],
  'great-dane': ['Great Dane', {
    coat: '#d0a066', L: 25, D: 16, Dh: 12, legF: 22, legH: 23, lw: 4.3, chest: 0.42, tuck: 0.5, rump: 0.45,
    neck: { len: 9, w: 10, ang: 60 },
    head: { r: 5, sl: 5.4, sd: 4.8, md: 2.2, stop: 0.9, jowl: 0.45, ear: 'fold', es: 3.8, ex: -0.1, ey: -0.85, er: 0.12, ang: 12, marks: HM.muzzle('#6b4c33', 0.7) },
    tail: { type: 'whip', len: 18, w: 2.4 },
  }, 60],
  greyhound: ['Greyhound', {
    coat: '#8c8f95', L: 22, D: 15, Dh: 9, legF: 19, legH: 20, lw: 2.8, thigh: 1.3, chest: 0.4, tuck: 0.65, rump: 0.45, arch: 1.2,
    marks: M.chest(C.white, 0.7), socks: { col: C.white, h: 0.15 },
    neck: { len: 9, w: 6.5, ang: 45 },
    head: { r: 3.8, sl: 6.4, sd: 2.6, md: 1.1, stop: 0.05, ear: 'rose', es: 3.4, ex: -0.1, ey: -0.85, er: 0.15, ang: 8 },
    tail: { type: 'whip', len: 18, w: 1.6, ang: 8 },
  }, 48],
  whippet: ['Whippet', {
    coat: '#d5ab78', L: 19, D: 13, Dh: 8, legF: 16.5, legH: 17.5, lw: 2.5, thigh: 1.3, chest: 0.4, tuck: 0.65, rump: 0.45, arch: 1,
    marks: M.join(M.chest(C.white, 1), M.belly(C.white)), socks: { col: C.white, h: 0.4 },
    neck: { len: 8, w: 5.8, ang: 48 },
    head: { r: 3.4, sl: 5.6, sd: 2.3, md: 1, stop: 0.05, ear: 'rose', es: 3, ex: -0.1, ey: -0.85, er: 0.16, ang: 12, marks: HM.blaze(C.white, 0.1) },
    tail: { type: 'whip', len: 16, w: 1.4, ang: 8 },
  }, 36],
  pug: ['Pug', {
    coat: '#d9b380', L: 14, D: 11, Dh: 9.5, legF: 8.5, legH: 9, lw: 3, chest: 0.45, tuck: 0.08, rump: 0.45,
    neck: { len: 2.5, w: 8, ang: 50 },
    head: { r: 5.6, dome: 1.02, sl: 1.2, sd: 4.4, md: 1.6, stop: 1, jowl: 0.35, cheek: 0.5, ear: 'fold', es: 3, ex: -0.1, ey: -0.85, er: 0.21, earCol: '#3a302a', nose: 1.1, ang: -4,
      marks: HM.muzzle('#3a302a', 0.45),
      extra: h => stroke(`M${f(h.r * 0.1)} ${f(-h.r * 0.75)}Q${f(h.r * 0.5)} ${f(-h.r * 0.95)} ${f(h.fx)} ${f(-h.r * 0.6)}`, 0.8) + stroke(`M${f(h.r * 0.25)} ${f(-h.r * 0.5)}Q${f(h.r * 0.6)} ${f(-h.r * 0.65)} ${f(h.fx + h.r * 0.1)} ${f(-h.r * 0.38)}`, 0.8) },
    tail: { type: 'curl', len: 6, w: 2.8, ang: 10 },
  }, 18],
  'boston-terrier': ['Boston terrier', {
    coat: '#2f2a27', L: 15, D: 11, Dh: 8.5, legF: 12, legH: 12.5, lw: 2.8, chest: 0.42, tuck: 0.35,
    marks: M.chest(C.white, 1), socks: { col: C.white, h: 0.2 },
    neck: { len: 4, w: 6, ang: 58 }, neckMarks: ({ Nb, Ne, w }) => circle(...mid(Nb, Ne, 0.7), w * 0.6, C.white, { sw: 0 }),
    head: { r: 5, dome: 1.1, sl: 1.8, sd: 3.6, md: 1.5, stop: 1, jowl: 0.2, ear: 'bat', es: 5, et: 4, ex: -0.2, ey: -0.8, er: 0.2, fe: 0.45, ang: -2,
      marks: HM.join(HM.blaze(C.white, 0.2), HM.muzzle(C.white, 0.2)) },
    tail: { type: 'stub', len: 2, w: 2 },
  }, 25],
  'jack-russell': ['Jack Russell terrier', {
    coat: C.white, L: 16, D: 10, Dh: 8.5, legF: 11, legH: 11.5, lw: 2.6, chest: 0.38, tuck: 0.3, seed: 2,
    marks: m => ellipse(-m.R * 0.2, m.th * 0.3, m.Dh * 0.6, m.Dh * 0.5, '#c07a3e', { sw: 0 }),
    neck: { len: 5, w: 5.5, ang: 58 },
    head: { r: 4.3, sl: 4, sd: 3, md: 1.4, stop: 0.55, ear: 'button', es: 3.4, ex: -0.1, ey: -0.85, earCol: '#c07a3e', marks: h => ellipse(-h.r * 0.1, -h.r * 0.25, h.r * 0.9, h.r * 0.95, '#c07a3e', { sw: 0 }) },
    tail: { type: 'up', len: 7, w: 2.2, ang: -6 },
  }, 22],
  cavalier: ['Cavalier King Charles spaniel', {
    coat: C.white, L: 15, D: 10.5, Dh: 9, legF: 10.5, legH: 11, lw: 2.6, chest: 0.4, tuck: 0.15, seed: 4,
    marks: M.patches('#b8662e', 3, 1.2), extra: FX.feather(2.2),
    neck: { len: 4, w: 6, ang: 55 },
    head: { r: 4.8, dome: 1.1, sl: 2.6, sd: 3.2, md: 1.5, stop: 0.9, ear: 'fringe', es: 4.6, ex: -0.35, ey: -0.6, er: 0.2, earCol: '#b8662e',
      marks: h => path(smooth([[-h.r * 1.2, -h.r * 1.3], [h.r * 0.1, -h.r * 1.2], [h.r * 0.2, -h.r * 0.6], [h.r * 0.75, -h.r * 0.35], [h.r * 0.5, h.r * 0.15], [-h.r * 0.2, h.r * 0.4], [-h.r * 1.2, h.r * 0.4]]), '#b8662e', { sw: 0 }) },
    tail: { type: 'brush', len: 9, w: 2, ang: -25 },
  }, 22],
  bichon: ['Bichon frise', {
    coat: '#faf6ec', L: 13, D: 10, Dh: 8.5, legF: 9.5, legH: 10, lw: 3, chest: 0.4, tuck: 0.05, fluff: 2.2,
    neck: { len: 3, w: 6, ang: 58 },
    head: { r: 5, sl: 2.4, sd: 2.6, md: 1.6, stop: 0.8, ear: 'fringe', es: 4, ex: -0.3, ey: -0.6, er: 0.17, fluff: 2.4, ang: 0,
      fluffPts: h => [[h.r * 0.1, h.r * 1.1], [-h.r * 0.9, h.r * 0.6], [-h.r * 1.0, -h.r * 0.5], [-h.r * 0.2, -h.r * 1.15], [h.r * 0.65, -h.r * 0.9]] },
    tail: { type: 'curl', len: 7, w: 4 },
  }, 18],
  schnauzer: ['Miniature schnauzer', {
    coat: '#6f6d6a', legCol: '#cfcbc2', L: 15, D: 10.5, Dh: 9, legF: 12, legH: 12.5, lw: 3, chest: 0.38, tuck: 0.15,
    extra: ({ W, body, pose }) => pose === 'lie' ? [] : [[smooth([W(body[9]), W(body[8]), W(body[7]), add(W(body[7]), [0.5, 2.2]), add(W(body[8]), [0, 2.6]), add(W(body[9]), [-1, 2.2])]), '#cfcbc2']],
    neck: { len: 5, w: 6, ang: 58 },
    head: { r: 4.2, sl: 4.6, sd: 3.2, md: 1.1, stop: 0.3, ear: 'fold', es: 3, ex: -0.1, ey: -0.85, er: 0.13,
      extra: h => path(smooth([[h.fx - h.r * 0.35, h.md - h.sd * 0.1], [h.nx - h.sd * 0.1, h.md + h.sd * 0.15], [h.nx + h.sd * 0.15, h.mb + h.sd * 0.5], [h.nx - h.sd * 0.15, h.mb + h.sd * 1.25, 1], [h.fx + h.sl * 0.3, h.mb + h.sd * 1.0], [h.fx - h.r * 0.45, h.mb + h.sd * 0.55, 1]]), '#d8d4cb', { sw: 1 })
        + path(smooth([[h.r * 0.05, -h.r * 0.3], [h.r * 0.5, -h.r * 0.68], [h.fx + h.r * 0.55, -h.r * 0.45, 1], [h.r * 0.5, -h.r * 0.28]]), '#d8d4cb', { sw: 0.9 })
        + circle(h.nx - h.sd * 0.02, h.mt + h.sd * 0.2, h.sd * 0.24, C.nose, { sw: 0.8 }) },
    tail: { type: 'up', len: 4, w: 2, ang: -10 },
  }, 22],
  'shiba-inu': ['Shiba inu', {
    coat: '#c9773a', L: 17, D: 11, Dh: 9.5, legF: 13, legH: 13.5, lw: 3, chest: 0.4, tuck: 0.2,
    marks: M.join(M.belly(C.cream), M.chest(C.cream, 0.9)), socks: { col: C.cream, h: 0.25 },
    neck: { len: 4.5, w: 7, ang: 55 },
    head: { r: 4.6, sl: 3.5, sd: 3, md: 1.4, stop: 0.55, cheek: 0.5, ear: 'prick', es: 3.6, et: 6, ex: -0.05, ey: -0.88, marks: HM.cheek(C.cream), inner: C.cream },
    tail: { type: 'curl', len: 8, w: 3.2 },
  }, 25],
  akita: ['Akita', {
    coat: '#c47e45', L: 21, D: 14, Dh: 11.5, legF: 16, legH: 16.5, lw: 4, chest: 0.42, tuck: 0.15,
    marks: M.join(M.belly(C.white), M.chest(C.white, 1)), socks: { col: C.white, h: 0.3 },
    neck: { len: 5, w: 9.5, ang: 55 },
    head: { r: 5.8, sl: 3.6, sd: 3.8, md: 1.6, stop: 0.6, cheek: 1, ear: 'prick', es: 3.2, et: 14, ex: 0, ey: -0.88, er: 0.11, marks: HM.cheek(C.white), inner: C.white },
    tail: { type: 'curl', len: 11, w: 4.6 },
  }, 44],
  'cane-corso': ['Cane corso', {
    coat: '#5d5a58', L: 21, D: 15, Dh: 11.5, legF: 17, legH: 17.5, lw: 4.4, chest: 0.45, tuck: 0.3,
    neck: { len: 5, w: 10, ang: 50 },
    head: { r: 5.8, sl: 3.6, sd: 5.2, md: 2.2, stop: 0.85, jowl: 0.7, cheek: 1, ear: 'prick', es: 2.6, et: 4, ex: -0.05, ey: -0.88, er: 0.12 },
    tail: { type: 'stub', len: 2.5, w: 3 },
  }, 46],
  mutt: ['Mixed-breed mutt', {
    coat: '#5e4434', L: 19, D: 11.5, Dh: 9.5, legF: 13.5, legH: 14, lw: 3.2, chest: 0.38, tuck: 0.3,
    marks: M.chest(C.white, 0.8), socks: { col: '#c7955c', h: 0.3 },
    neck: { len: 5, w: 6.5, ang: 55 },
    head: { r: 4.8, sl: 4.2, sd: 3.6, md: 1.6, stop: 0.55, ear: 'button', es: 3.8, et: -6, ex: -0.1, ey: -0.85, marks: HM.join(HM.muzzle('#c7955c', 0.3), HM.eyeSpot('#c7955c')) },
    tail: { type: 'sickle', len: 10, w: 2.2 },
  }, 28],
  puppy: ['Puppy', {
    coat: '#d8b07c', L: 12, D: 9.5, Dh: 8.5, legF: 7.5, legH: 8, lw: 3, paw: 1.35, chest: 0.4, tuck: 0.05, rump: 0.5,
    neck: { len: 2.5, w: 6, ang: 55 },
    head: { r: 5.4, dome: 1.1, sl: 2.8, sd: 3.2, md: 1.6, stop: 0.85, ear: 'drop', es: 4.2, ex: -0.3, ey: -0.62, er: 0.2, ang: -2, marks: HM.muzzle(C.cream, 0.4) },
    tail: { type: 'up', len: 5, w: 2.2, ang: -10 },
  }, 16],
  'senior-dog': ['Senior dog', {
    coat: '#3a3430', L: 21, D: 13, Dh: 11, legF: 15, legH: 15, lw: 3.6, chest: 0.4, tuck: 0, sag: 1.6,
    marks: M.chest('#6d655e', 0.7),
    neck: { len: 5, w: 8, ang: 38 },
    head: { r: 5.1, sl: 4.8, sd: 4.2, md: 1.8, stop: 0.5, jowl: 0.3, ear: 'drop', es: 4.6, ex: -0.25, ey: -0.62, ang: 20, eyeShut: false, er: 0.12,
      marks: h => path(smooth([[h.r * 0.25, -h.r * 0.45], [h.nx + h.sd, h.mt - h.sd * 0.3], [h.nx + h.sd, h.mb + h.sd], [h.r * 0.1, h.r * 0.8], [-h.r * 0.1, h.r * 0.1]]), '#a39d96', { sw: 0 }) + circle(h.H.eye[0] * h.r, h.H.eye[1] * h.r, h.r * 0.28, '#a39d96', { sw: 0 }) },
    tail: { type: 'low', len: 12, w: 3 },
  }, 34],
};
// =================================================================================
// CATS
// =================================================================================
// bars across a leg, rings round a tail, stripes on a face
const legBars = (col, n = 3, from = 0.25) => (lg) => { const J = lg.pts[0], y0 = J[1], out = []; for (let i = 0; i < n; i++) { const y = lerp(y0 * (1 - from), y0 * 0.15, i / Math.max(1, n - 1)); out.push(`<rect x="${f(J[0] - 20)}" y="${f(y)}" width="40" height="${f(-y0 * 0.07)}" fill="${col}"/>`); } return out.join(''); };
const rings = (col, n = 5, k = 1) => (pts, ws) => { const sp = sample(pts, false, 8), out = []; const step = Math.max(2, Math.floor(sp.length / (n + 1))); for (let i = step; i < sp.length - 1; i += step) { const t = sub(sp[i + 1], sp[i - 1]), m = Math.hypot(...t) || 1, nn = [-t[1] / m, t[0] / m], w = ws[0] * 2.5; out.push(bandL(sp[i][0] - nn[0] * w, sp[i][1] - nn[1] * w, sp[i][0] + nn[0] * w, sp[i][1] + nn[1] * w, col, (ws[0] * 0.45 * k * 5) / 5)); } return out.join(''); };
const tabbyFace = col => h => [
  band(`M${f(-h.r * 0.1)} ${f(-h.r * 0.98)}L${f(h.r * 0.05)} ${f(-h.r * 0.55)}M${f(h.r * 0.25)} ${f(-h.r * 0.95)}L${f(h.r * 0.3)} ${f(-h.r * 0.6)}M${f(-h.r * 0.45)} ${f(-h.r * 0.9)}L${f(-h.r * 0.3)} ${f(-h.r * 0.5)}`, col, (h.r * 0.13 * 5) / 5),
  band(`M${f(h.r * 0.25)} ${f(-h.r * 0.05)}Q${f(-h.r * 0.2)} ${f(0)} ${f(-h.r * 0.6)} ${f(-h.r * 0.25)}M${f(h.r * 0.2)} ${f(h.r * 0.3)}Q${f(-h.r * 0.2)} ${f(h.r * 0.35)} ${f(-h.r * 0.6)} ${f(h.r * 0.15)}`, col, (h.r * 0.1 * 5) / 5),
].join('');
const catBase = {
  L: 16, D: 9, Dh: 8.5, legF: 10, legH: 11, lw: 2.3, thigh: 1.7, paw: 0.9, chest: 0.3, tuck: 0.12, rump: 0.5, poses: DOGPOSES, sitComp: 0.55,
  neck: { len: 3, w: 5, ang: 48 }, tailSit: 'wrap', toes: false, elbowLine: false,
  head: { r: 4.7, sl: 1.4, sd: 2.4, md: 1.5, stop: 0.9, cheek: 0.5, ear: 'cat', es: 3.5, et: 4, ex: -0.05, ey: -0.78, fe: 0.42, eye: [0.52, -0.12], er: 0.17, iris: '#c9b544', slit: 1, noseShape: 'cat', whiskers: 1, nose: 0.9, ang: 0, mouth: true },
  tail: { type: 'cat', len: 15, w: 2.1 },
};
const cat = spec => ({ ...catBase, ...spec, neck: { ...catBase.neck, ...spec.neck }, head: { ...catBase.head, ...spec.head }, tail: { ...catBase.tail, ...spec.tail } });
const CATS = {
  cat: ['Cat', { coat: '#9b9184', marks: M.chest(C.cream, 0.7), head: { marks: HM.muzzle(C.cream, 0.2) } }, 18],
  tabby: ['Brown tabby', { coat: '#9a8467', marks: M.join(M.stripes('#4e4233', 8, 1), M.chest('#c9b89a', 0.6)), legMarks: legBars('#5a4c3a', 3), seed: 11,
    head: { marks: HM.join(tabbyFace('#4e4233'), HM.muzzle('#d8c9ad', 0.2)), iris: '#a8b544' }, tail: { marks: rings('#4e4233', 5), tip: '#3e3428', tipLen: 0.12 } }, 18],
  'orange-tabby': ['Orange tabby', { coat: '#de8f45', marks: M.join(M.stripes('#b2602a', 8, 1), M.chest('#f1c89a', 0.6)), legMarks: legBars('#b8652d', 3), seed: 12,
    head: { marks: HM.join(tabbyFace('#b2602a'), HM.muzzle('#f3d2a8', 0.2)), iris: '#c9a83a' }, tail: { marks: rings('#b2602a', 5) } }, 18],
  tuxedo: ['Tuxedo cat', { coat: '#2d2926', marks: M.join(M.chest(C.white, 1.1), M.belly(C.white)), socks: { col: C.white, h: 0.22 },
    head: { marks: h => path(smooth([[h.r * 0.25, -h.r * 0.05], [h.nx + h.sd, h.mt - h.sd * 0.4], [h.nx + h.sd, h.mb + h.sd], [-h.r * 0.1, h.r * 1.2], [-h.r * 0.05, h.r * 0.35]]), C.white, { sw: 0 }), iris: '#a9c34a' } }, 18],
  calico: ['Calico', { coat: '#f4efe3', marks: m => M.patches('#d4813d', 3, 1.1)(m) + M.patches('#2f2a27', 2, 0.9)(m), seed: 21,
    head: { marks: h => ellipse(-h.r * 0.6, -h.r * 0.5, h.r * 0.75, h.r * 0.75, '#d4813d', { sw: 0 }) + ellipse(h.r * 0.35, -h.r * 1.05, h.r * 0.5, h.r * 0.45, '#2f2a27', { sw: 0 }), earCol: '#f4efe3' },
    tail: { col: '#d4813d', marks: rings('#2f2a27', 3, 0.9) } }, 18],
  'black-cat': ['Black cat', { coat: '#25211f', head: { iris: '#e3c23a', er: 0.19, inner: '#4a3a36' } }, 18],
  siamese: ['Siamese', { coat: '#efe2c7', legCol: '#4a3a30', L: 17, D: 8.5, Dh: 7.5, legF: 11, legH: 12, lw: 2.1,
    neck: { len: 4, w: 4.5, ang: 50 },
    head: { r: 3.9, sl: 2.2, sd: 2.1, stop: 0.4, cheek: 0, es: 4, iris: '#6fb0dd', earCol: '#4a3a30', inner: '#6b584a',
      marks: h => path(smooth([[h.r * 0.1, -h.r * 0.6], [h.r * 0.9, -h.r * 0.5], [h.nx + h.sd, h.mt - h.sd * 0.3], [h.nx + h.sd, h.mb + h.sd], [h.r * 0.2, h.r * 0.8], [-h.r * 0.15, h.r * 0.1]]), '#5a473a', { sw: 0 }) },
    marks: m => ellipse(m.L * 0.3, m.ts * 0.6, m.L * 0.6, m.D * 0.35, '#d8c4a0', { sw: 0 }),
    tail: { col: '#4a3a30', w: 1.7 } }, 18],
  persian: ['Persian', { coat: '#f2ece0', L: 12, D: 10, Dh: 9.5, legF: 8.5, legH: 9.5, lw: 2.6, fluff: 1.5, fluffLegs: false,
    neck: { len: 2, w: 7, ang: 48 },
    head: { r: 4.6, sl: 0.6, sd: 2.4, md: 1.3, stop: 1, cheek: 1, ear: 'cat', es: 2.4, et: 14, ex: 0.05, ey: -0.85, er: 0.2, iris: '#d88a33', slit: 0, fluff: 1.7,
      fluffPts: h => [[h.r * 0.4, h.r * 1.05], [-h.r * 0.6, h.r * 0.9], [-h.r * 1.05, -h.r * 0.1], [-h.r * 0.7, -h.r * 0.85], [0, -h.r * 1.05]] },
    tail: { type: 'catlow', len: 12, w: 4.6 } }, 17],
  'maine-coon': ['Maine coon', { coat: '#86705a', L: 19, D: 10.5, Dh: 9.5, legF: 11, legH: 12, lw: 2.8, seed: 13,
    marks: M.stripes('#4b3d30', 8, 0.9), legMarks: legBars('#5a4a3a', 2),
    extra: FX.mane(4, 8, 2.1), neck: { len: 3, w: 7, ang: 48 },
    head: { r: 4.7, sl: 1.8, sd: 2.8, stop: 0.75, cheek: 0.9, es: 4.6, et: 0, iris: '#b7b03f', fluff: 1.2,
      fluffPts: h => [[h.r * 0.5, h.r * 1.0], [-h.r * 0.5, h.r * 0.95], [-h.r * 1.0, h.r * 0.2]],
      marks: HM.join(tabbyFace('#4b3d30'), HM.muzzle('#d8c7aa', 0.25)),
      extra: h => { const t = h.eN.pts[2]; return path(`M${f(t[0] - 0.5)} ${f(t[1] + 0.8)}l${f(-0.2)} ${f(-3)}l${f(1.6)} ${f(2.6)}Z`, C.black, { sw: 0.6 }); } },
    tail: { type: 'cat', len: 15, w: 4, marks: rings('#4b3d30', 5) } }, 22],
  sphynx: ['Sphynx', { coat: '#e4b8a6', L: 16, D: 8.5, Dh: 7.5, legF: 11, legH: 12, lw: 2, chest: 0.35, tuck: 0.3, seed: 2,
    marks: m => M.patches('#b99a8e', 2, 0.9)(m) + stroke(`M${f(m.L * 0.7)} ${f(m.ts * 0.4)}Q${f(m.L * 0.85)} ${f(m.D * 0.1)} ${f(m.L * 0.8)} ${f(m.bs * 0.6)}`, 0.7),
    neck: { len: 3.5, w: 4.2, ang: 50 },
    head: { r: 3.9, sl: 1.8, sd: 2.1, stop: 0.5, cheek: 0.6, es: 5.4, et: 8, iris: '#bcd23f', er: 0.2, inner: '#d79b8b', whiskers: 0,
      extra: h => stroke(`M${f(h.r * 0.0)} ${f(-h.r * 0.7)}Q${f(h.r * 0.35)} ${f(-h.r * 0.85)} ${f(h.r * 0.7)} ${f(-h.r * 0.65)}M${f(h.r * 0.1)} ${f(-h.r * 0.5)}Q${f(h.r * 0.4)} ${f(-h.r * 0.62)} ${f(h.r * 0.7)} ${f(-h.r * 0.45)}`, 0.7) },
    tail: { type: 'cat', len: 15, w: 1.3 } }, 18],
  kitten: ['Kitten', { coat: '#a8a39b', L: 9, D: 6.5, Dh: 6, legF: 5.5, legH: 6, lw: 1.9, paw: 1.1, seed: 4, marks: M.stripes('#6a655f', 5, 1), legMarks: legBars('#6a655f', 2),
    neck: { len: 1.5, w: 4, ang: 50 },
    head: { r: 4.2, sl: 0.9, sd: 2, md: 1.3, stop: 1, cheek: 0.3, es: 3, iris: '#7bb3d8', slit: 0, er: 0.24, marks: tabbyFace('#6a655f') },
    tail: { type: 'up', len: 7, w: 1.8, ang: -5 } }, 9],
  'bodega-cat': ['Bodega cat', { coat: '#e2a25a', L: 18, D: 12, Dh: 11, legF: 8.5, legH: 9.5, lw: 2.8, tuck: -0.25, chest: 0.4, rump: 0.6, seed: 8,
    marks: M.join(M.stripes('#b8733a', 7, 1.1), M.belly(C.white)), socks: { col: C.white, h: 0.35 },
    neck: { len: 2, w: 7, ang: 40 },
    head: { r: 4.8, sl: 1.2, sd: 2.6, stop: 0.9, cheek: 1.2, jaw: 0.4, es: 3.1, eyeShut: 1, ang: 4, marks: HM.join(tabbyFace('#b8733a'), HM.muzzle(C.white, 0.3)) },
    tail: { type: 'catlow', len: 14, w: 2.8, marks: rings('#b8733a', 4) } }, 20],
};
// =================================================================================
// RODENTS AND SMALL PETS
// =================================================================================
const rodBase = {
  L: 9, D: 7, Dh: 7.5, legF: 3.5, legH: 4, lw: 1.6, thigh: 1.6, paw: 0.8, chest: 0.4, tuck: -0.1, rump: 0.75, toes: false, elbowLine: false,
  neck: { len: 1, w: 5, ang: 30 }, poses: ['stand', 'walk'],
  head: { r: 3.2, sl: 2.6, sd: 2, md: 0.9, stop: 0.15, ear: 'round', es: 2.2, ex: -0.15, ey: -0.8, eye: [0.45, -0.2], er: 0.17, whiskers: 1, noseShape: 'cat', noseCol: '#d98c8c', nose: 0.8, mouth: false, ang: 8, inner: '#e3a3a0' },
  tail: { type: 'thin', len: 12, w: 1, col: '#d9a59a' },
};
const rod = spec => ({ ...rodBase, ...spec, neck: { ...rodBase.neck, ...spec.neck }, head: { ...rodBase.head, ...spec.head }, tail: { ...rodBase.tail, ...spec.tail } });
const chipStripes = (dark, light) => m => [[-0.1, dark], [0.12, light], [0.26, dark]].map(([k, col]) => band(`M${f(-m.R * 0.6)} ${f(m.th * 0.9 + k * m.Dh * 0.5)}Q${f(m.L * 0.4)} ${f(m.ts * 1.2 + k * m.D * 0.5)} ${f(m.L + m.Cx * 0.5)} ${f(m.ts * 0.6 + k * m.D * 0.4)}`, col, (m.D * 0.12 * 5) / 5)).join('');
const RODENTS = {
  rat: ['Rat', { coat: '#8b8179', L: 10, D: 6.5, Dh: 7, tail: { len: 16, w: 1.1 }, legCol: '#8b8179', pawCol: '#d9a59a', head: { r: 3, sl: 3.2, sd: 2, es: 2.2 } }, 18, 'w'],
  mouse: ['Mouse', { coat: '#9c938a', L: 7, D: 5.5, Dh: 6, head: { r: 3, sl: 2, sd: 1.7, es: 2.9, ey: -0.85, er: 0.2 }, pawCol: '#e0b0a6', tail: { len: 12, w: 0.8 } }, 8, 'w'],
  squirrel: ['Eastern gray squirrel', { coat: '#8f8c88', L: 10.5, D: 6.5, Dh: 7, legF: 6, legH: 7, lw: 1.9, poses: ['stand', 'walk', 'sit'], sitUp: 11, sitComp: 0.8, marks: M.belly('#ece3d2'),
    head: { r: 3.8, sl: 2.2, sd: 2.1, stop: 0.4, ear: 'prick', es: 2.2, ex: -0.1, ey: -0.85, er: 0.2, rim: '#ece3d2', noseCol: C.nose, inner: false, marks: HM.muzzle('#d8d0c2', 0.1) },
    tail: { type: 'squirrel', len: 12, w: 2.4, keep: 1, fluff: 0.9, col: '#9a958e', marks: (pts, ws) => path(limb(pts, ws.map(w => w * 0.45)), '#c0b9ae', { sw: 0 }) } }, 9],
  'black-squirrel': ['Black squirrel', { coat: '#2f2b29', L: 10.5, D: 6.5, Dh: 7, legF: 6, legH: 7, lw: 1.9, poses: ['stand', 'walk', 'sit'], sitUp: 11, sitComp: 0.8,
    head: { r: 3.8, sl: 2.2, sd: 2.1, stop: 0.4, ear: 'prick', es: 2.2, ex: -0.1, ey: -0.85, er: 0.2, noseCol: C.nose, inner: false },
    tail: { type: 'squirrel', len: 12, w: 2.4, keep: 1, fluff: 0.9, col: '#2f2b29' } }, 9],
  chipmunk: ['Chipmunk', { coat: '#b07a48', L: 8, D: 5.5, Dh: 6, legF: 3.5, legH: 4.2, lw: 1.5, poses: ['stand', 'walk', 'sit'], sitUp: 8.5, sitComp: 0.8, marks: M.join(chipStripes('#3e2f25', '#efe2c8'), M.belly('#efe2c8')),
    head: { r: 3, sl: 2, sd: 1.9, stop: 0.4, ear: 'round', es: 1.6, er: 0.19, noseCol: C.nose, marks: h => band(`M${f(-h.r * 0.9)} ${f(-h.r * 0.2)}L${f(h.nx)} ${f(h.mt + 0.2)}`, '#3e2f25', (h.r * 0.12 * 5) / 5) + band(`M${f(-h.r * 0.8)} ${f(h.r * 0.15)}L${f(h.nx - 0.5)} ${f(h.md + 0.2)}`, '#efe2c8', (h.r * 0.14 * 5) / 5) },
    tail: { type: 'out', len: 8, w: 1.8, col: '#8a5e3a', ang: -20 } }, 5],
  hamster: ['Hamster', { coat: '#d9a35e', L: 5, D: 8, Dh: 8, legF: 1.6, legH: 1.8, lw: 1.5, rump: 0.6, chest: 0.6, marks: M.belly(C.white, 1.3), pawCol: '#e8b3a8',
    neck: { len: 0.6, w: 6, ang: 20 },
    head: { r: 3.6, sl: 1.3, sd: 2.4, md: 1.2, stop: 0.6, cheek: 1.2, ear: 'round', es: 1.6, ex: -0.1, ey: -0.9, er: 0.18, marks: HM.cheek(C.white) },
    tail: { type: 'stub', len: 0.8, w: 1 } }, 4],
  'guinea-pig': ['Guinea pig', { coat: '#f3ede1', L: 9, D: 8, Dh: 8.5, legF: 1.6, legH: 1.8, lw: 1.7, rump: 0.7, chest: 0.5, seed: 31, marks: m => M.patches('#c27a3c', 2, 1.3)(m) + M.patches('#2f2a27', 1, 1.1)(m), pawCol: '#e8b3a8',
    neck: { len: 0.5, w: 7, ang: 15 },
    head: { r: 3.8, sl: 1.8, sd: 3, md: 1, stop: 0.3, cheek: 0.6, ear: 'fold', es: 1.8, ex: -0.1, ey: -0.85, er: 0.17, ang: 14, earCol: '#e3b3a3', marks: h => ellipse(-h.r * 0.3, -h.r * 0.3, h.r * 0.9, h.r * 0.9, '#c27a3c', { sw: 0 }) },
    tail: { type: 'stub', len: 0, w: 1 } }, 6],
  gerbil: ['Gerbil', { coat: '#c89b67', L: 7, D: 5.5, Dh: 6.5, legF: 2.5, legH: 4, lw: 1.3, poses: ['stand', 'walk', 'sit'], sitUp: 8, sitComp: 0.8, marks: M.belly('#f1e6d2'),
    head: { r: 2.9, sl: 1.9, sd: 1.8, stop: 0.4, ear: 'round', es: 1.6, er: 0.22, marks: HM.muzzle('#e7d6ba', 0.1) },
    tail: { type: 'thin', len: 10, w: 1, col: '#b98d5b', tip: '#5a4532', tipLen: 0.18 } }, 4],
  chinchilla: ['Chinchilla', { coat: '#a9a8a6', L: 8, D: 8, Dh: 8.5, legF: 2.5, legH: 3.5, lw: 1.6, rump: 0.65, chest: 0.5, fluff: 0.8, marks: M.belly('#e8e6e0'), poses: ['stand', 'walk', 'sit'], sitUp: 9, sitComp: 0.8,
    neck: { len: 0.6, w: 6, ang: 30 },
    head: { r: 3.6, sl: 1.6, sd: 2, md: 1, stop: 0.5, cheek: 0.6, ear: 'round', es: 3.6, ex: -0.1, ey: -0.85, er: 0.2, inner: '#d6b3ae' },
    tail: { type: 'squirrel', len: 7, w: 1.6, col: '#9d9b98' } }, 7],
  rabbit: ['Rabbit', { coat: '#9a8167', L: 11, D: 8, Dh: 9.5, legF: 5, legH: 8, lw: 1.9, rump: 0.7, chest: 0.4, poses: ['stand', 'walk', 'sit'], poseMap: { stand: 'sit' }, sitComp: 1, sitUp: 5.5,
    neck: { len: 1, w: 5, ang: 40 }, marks: M.belly('#e9dfcd'),
    head: { r: 3.6, sl: 1.8, sd: 2.3, md: 1, stop: 0.3, cheek: 0.3, ear: 'rabbit', es: 3.4, et: -20, ex: -0.2, ey: -0.8, er: 0.2, rim: '#e0d6c4', noseCol: '#c98f86', inner: '#d6a59a', marks: HM.muzzle('#e9dfcd', 0.05) },
    tail: { type: 'puff', len: 2.4, w: 2.2, col: '#f1ebe0' } }, 14],
  ferret: ['Ferret', { coat: '#8a6c4f', L: 17, D: 5.5, Dh: 5.5, legF: 3.5, legH: 4, lw: 1.6, rump: 0.5, chest: 0.4, tuck: 0.05, arch: 1.4, legCol: '#3e3129',
    marks: m => ellipse(m.L * 0.45, m.ts * 0.2, m.L * 0.5, m.D * 0.3, '#9d7e5f', { sw: 0 }),
    neck: { len: 3, w: 4.2, ang: 30 },
    head: { r: 2.7, sl: 2.2, sd: 1.9, stop: 0.2, ear: 'round', es: 1.4, er: 0.2, col: '#efe2c8', noseCol: '#d99b92',
      marks: h => ellipse(h.r * 0.5, -h.r * 0.15, h.r * 0.75, h.r * 0.4, '#5a463a', { sw: 0 }) + ellipse(-h.r * 0.8, h.r * 0.1, h.r * 0.6, h.r * 1.1, '#8a6c4f', { sw: 0 }) },
    tail: { type: 'out', len: 8, w: 1.6, col: '#3e3129' } }, 7],
};
// =================================================================================
// WILDLIFE OF THE FIVE BOROUGHS
// =================================================================================
// antlers / horns in head-local coords
const antlers = (r, col = C.horn, k = 1) => {
  const base = [-r * 0.15, -r * 0.85], tine = (p, q) => capsule2([p, q], r * 0.16 * k, col);
  const beam = [base, add(base, [-r * 0.65 * k, -r * 0.6 * k]), add(base, [-r * 0.55 * k, -r * 1.35 * k]), add(base, [r * 0.25 * k, -r * 1.85 * k]), add(base, [r * 1.05 * k, -r * 1.75 * k])];
  let s = capsule2(beam, r * 0.2 * k, col);
  for (const i of [1, 2, 3]) s += tine(beam[i], add(beam[i], [r * 0.2 * k, -r * 0.7 * k]));
  return s;
};
// a capsule that takes the merged-ink look (outline both sides) at any scale
const capsule2 = (pts, w, col) => path(limb(pts, pts.map((_, i) => w * (1 - 0.35 * i / pts.length)), true), col, { sw: 1.1 });
const wildBase = { ...dogBase, poses: ['stand', 'walk'] };
const wild = spec => ({ ...wildBase, ...spec, neck: { ...wildBase.neck, ...spec.neck }, head: { ...wildBase.head, ...spec.head }, tail: { ...wildBase.tail, ...spec.tail } });
const WILD = {
  raccoon: ['Raccoon', { coat: '#8e8780', L: 14, D: 10, Dh: 12, legF: 10, legH: 12.5, lw: 2.4, stance: 'bear', foot: 'pad', rump: 0.55, chest: 0.4, arch: 2.5, tuck: 0.05, fluffLegs: false, toes: false, legCol: '#4a4440',
    neck: { len: 1.5, w: 6, ang: 25 },
    head: { r: 3.8, sl: 2.6, sd: 2, md: 1.1, stop: 0.35, cheek: 0.9, ear: 'round', es: 2.3, ex: -0.15, ey: -0.85, er: 0.17, rim: '#f1ece2', inner: '#e8e3d9', ang: 8,
      marks: h => path(smooth([[-h.r * 0.5, -h.r * 0.5], [h.r * 0.3, -h.r * 0.3], [h.fx + h.r * 0.15, h.mt + h.sd * 0.1], [h.r * 0.75, h.md + 0.3], [h.r * 0.1, h.r * 0.15], [-h.r * 0.5, -h.r * 0.05]]), '#2c2826', { sw: 0 }) + band(`M${f(-h.r * 0.1)} ${f(-h.r * 0.62)}Q${f(h.r * 0.5)} ${f(-h.r * 0.7)} ${f(h.fx + h.r * 0.1)} ${f(h.mt - h.sd * 0.15)}`, '#f1ece2', (h.r * 0.12 * 5) / 5) + band(`M${f(h.fx - h.r * 0.1)} ${f(h.md + h.sd * 0.3)}L${f(h.nx)} ${f(h.md + h.sd * 0.3)}`, '#f1ece2', (h.sd * 0.25 * 5) / 5) },
    tail: { type: 'ring', len: 10, w: 3, ang: 10, fluff: 0.6, marks: rings('#3a3532', 4, 1.1), tip: '#3a3532', tipLen: 0.12 } }, 22],
  opossum: ['Opossum', { coat: '#bdb8b0', L: 14, D: 8.5, Dh: 9, legF: 8, legH: 9, lw: 2, stance: 'bear', foot: 'pad', rump: 0.5, arch: 1.5, tuck: 0.05, fluffLegs: false, legCol: '#35302d', toes: false,
    neck: { len: 1.5, w: 5, ang: 25 },
    head: { r: 3.2, col: '#f1ece2', sl: 3.8, sd: 1.8, md: 1, stop: 0.1, ear: 'round', es: 2.2, ex: -0.2, ey: -0.85, earCol: '#2a2523', inner: '#2a2523', er: 0.18, noseCol: '#e7a3a0', noseShape: 'cat', whiskers: 1, ang: 10 },
    tail: { type: 'thin', len: 13, w: 1.4, col: '#e7c1b8', tip: '#e7c1b8', marks: (pts, ws) => circle(...pts[0], ws[0] * 2.2, '#35302d', { sw: 0 }) } }, 15],
  skunk: ['Skunk', { coat: '#262220', L: 12, D: 8, Dh: 9, legF: 7, legH: 8, lw: 2, stance: 'bear', foot: 'pad', rump: 0.55, arch: 2.5, tuck: 0, toes: false, fluffLegs: false,
    marks: m => band(`M${f(m.L + m.Cx * 0.3)} ${f(m.ts * 0.9)}Q${f(m.L * 0.5)} ${f(m.ts * 1.5)} ${f(-m.R * 0.6)} ${f(m.th * 0.9)}`, C.white, (m.D * 0.32 * 5) / 5),
    neck: { len: 1.5, w: 5, ang: 30 },
    head: { r: 3.2, sl: 2.4, sd: 1.9, md: 1, stop: 0.3, ear: 'round', es: 1.5, er: 0.17, rim: '#55504c', marks: h => band(`M${f(-h.r * 0.8)} ${f(-h.r * 1.1)}Q${f(h.r * 0.5)} ${f(-h.r * 1.0)} ${f(h.fx + h.r * 0.2)} ${f(h.mt - 0.2)}`, C.white, (h.r * 0.22 * 5) / 5) },
    tail: { type: 'squirrel', len: 10, w: 2.1, fluff: 0.6, keep: 1, marks: (pts, ws) => path(limb(pts.slice(0, -1), ws.map(w => w * 0.4)), C.white, { sw: 0 }) } }, 15],
  'red-fox': ['Red fox', { coat: '#c9672e', L: 18, D: 9.5, Dh: 8.5, legF: 12, legH: 12.5, lw: 2.3, legCol: '#2e2724', chest: 0.35, tuck: 0.3, toes: false, poses: DOGPOSES, tailSit: 'wrap',
    marks: M.join(M.chest(C.white, 0.9), M.belly('#efe2c8')), neck: { len: 4, w: 5.5, ang: 50 },
    neckMarks: ({ Nb, Ne, w }) => circle(...mid(Nb, Ne, 0.75), w * 0.6, C.white, { sw: 0 }),
    head: { r: 3.8, sl: 4, sd: 2.2, md: 1.1, stop: 0.35, cheek: 0.6, ear: 'prick', es: 3.8, ex: -0.1, ey: -0.85, er: 0.15, iris: '#d9a43a', slit: 1, earCol: '#2e2724', inner: '#efe2c8', marks: HM.cheek(C.white) },
    tail: { type: 'brush', len: 14, w: 2.6, ang: 10, fluff: 0.7, tip: C.white, tipLen: 0.22 } }, 25],
  coyote: ['Coyote', { coat: '#a9906e', L: 20, D: 11, Dh: 9.5, legF: 15, legH: 15.5, lw: 2.6, chest: 0.35, tuck: 0.35, poses: DOGPOSES,
    marks: M.join(M.saddle('#7a6a58', 0.5), M.belly('#e2d6c0')), neck: { len: 5, w: 6.5, ang: 48 },
    head: { r: 4.2, sl: 4.6, sd: 2.6, md: 1.2, stop: 0.3, ear: 'prick', es: 4.4, ex: -0.1, ey: -0.85, er: 0.13, iris: '#d4b048', slit: 0, marks: HM.cheek('#e2d6c0'), ang: 14 },
    tail: { type: 'brush', len: 14, w: 2.4, ang: 22, fluff: 0.5, tip: '#2e2724', tipLen: 0.18 } }, 34],
  'white-tailed-deer': ['White-tailed deer', { coat: '#a87a4f', L: 30, D: 17, Dh: 15, legF: 30, legH: 31, lw: 2.8, stance: 'hoof', foot: 'hoof', cloven: 1, hoofW: 0.9, thigh: 1.5, chest: 0.3, tuck: 0.25,
    marks: M.belly('#efe6d6'), neck: { len: 15, w: 9.5, ang: 62 },
    head: { r: 5.6, sl: 7.5, sd: 4.2, md: 1.6, stop: 0.15, bbox: r => [[-r * 0.8, -r * 2.7]], ear: 'side', es: 5, et: -30, ex: -0.3, ey: -0.6, er: 0.16, inner: '#e6cdb7', ang: 22, noseCol: '#2b2421', mouth: false,
      marks: h => ellipse(h.nx - h.sd * 0.2, h.md + h.sd * 0.15, h.sd * 0.45, h.sd * 0.5, C.white, { sw: 0 }) + circle(h.H.eye[0] * h.r, h.H.eye[1] * h.r, h.r * 0.24, '#e9dcc6', { sw: 0 }),
      extra: h => antlers(h.r, '#d9cbaa', 1) },
    tail: { type: 'up', len: 6, w: 3, ang: 10, tip: C.white, tipLen: 0.5 } }, 100],
  groundhog: ['Groundhog', { coat: '#7d5d3f', L: 13, D: 9.5, Dh: 10.5, legF: 7.5, legH: 8.5, lw: 2.3, stance: 'bear', foot: 'pad', rump: 0.6, arch: 1.5, tuck: -0.1, toes: false, fluffLegs: false, legCol: '#3e2e22',
    poses: ['stand', 'walk', 'sit'], sitUp: 14, sitComp: 0.9, marks: M.chest('#a8835c', 0.8),
    neck: { len: 1, w: 7, ang: 25 },
    head: { r: 3.8, sl: 2, sd: 2.6, md: 1.2, stop: 0.4, cheek: 0.6, ear: 'round', es: 1.4, er: 0.15, rim: '#a8835c', noseCol: C.nose, noseShape: 'cat', marks: HM.muzzle('#c9b090', 0.15), ang: 4 },
    tail: { type: 'out', len: 6, w: 2.2, col: '#5d432c', ang: 15 } }, 12],
  muskrat: ['Muskrat', { coat: '#6e4c33', L: 12, D: 8, Dh: 8.5, legF: 6, legH: 6.5, lw: 1.8, stance: 'bear', foot: 'pad', rump: 0.6, tuck: -0.1, toes: false, fluffLegs: false, legCol: '#3b2a1f',
    neck: { len: 0.8, w: 6, ang: 25 },
    head: { r: 3.2, sl: 2, sd: 2, md: 1, stop: 0.3, cheek: 0.5, ear: 'round', es: 1.1, er: 0.15, noseCol: C.nose, noseShape: 'cat', ang: 6 },
    tail: { type: 'thin', len: 11, w: 1.8, col: '#3b2f28' } }, 9],
};
// =================================================================================
// FARM AND WORKING ANIMALS
// =================================================================================
// a hair mane along the top of the neck, merged into the silhouette
const neckFrame = (Nb, Ne) => { const d = sub(Ne, Nb), m = Math.hypot(...d) || 1, u = mul(d, 1 / m); return { u, n: [u[1], -u[0]], m }; };
const maneFX = (col, k = 1, upright = false) => ({ Nb, Ne, S }) => {
  const { n } = neckFrame(Nb, Ne), w = S.neck.w, N = 9, crest = [], fall = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = mid(Nb, Ne, lerp(0.05, 1.04, t)), half = w * lerp(0.62, 0.48, t);
    crest.push(add(c, mul(n, half + w * (upright ? 0.28 : 0.1) * k * (upright && i % 2 ? 0.7 : 1))));
    fall.push(add(c, mul(n, upright ? half - w * 0.05 : half - w * 0.42 * k * (0.9 + 0.15 * Math.sin(i * 1.3)))));
  }
  return [[smooth([...crest, ...fall.reverse()]), col, upright ? '' : 'over']];
};
// a narrow white stripe down the face (horses)
const stripeHM = (col, w = 0.22) => h => band(`M${f(h.r * 0.1)} ${f(-h.r * 0.9)}Q${f(h.fx + h.H.sl * 0.2)} ${f(h.mt - h.r * 0.25)} ${f(h.nx - h.sd * 0.15)} ${f(h.mt + h.sd * 0.25)}`, col, (h.r * w * 5) / 5);
const forelock = (col, k = 1) => h => path(smooth([[-h.r * 0.35, -h.r * 0.95], [h.r * 0.25, -h.r * 1.05], [h.r * 0.85, -h.r * 0.55, 1], [h.r * 0.35, -h.r * 0.6], [h.r * 0.45, -h.r * 0.2, 1], [-h.r * 0.05, -h.r * 0.6]].map(p => [p[0] * k, p[1] * k, p[2]])), col, { sw: 1 });
const horseBase = {
  L: 34, D: 22, Dh: 20, legF: 38, legH: 39, lw: 5, thigh: 1.45, stance: 'hoof', foot: 'hoof', chest: 0.28, tuck: 0.12, rump: 0.4, poses: ['stand', 'walk'],
  neck: { len: 28, w: 13, ang: 47, x: 0.8 }, toes: false, elbowLine: false,
  head: { r: 7.2, sl: 15, sd: 8, md: 3.2, stop: 0, dome: 0.85, jaw: 2.4, cheek: 0.6, ear: 'leaf', es: 6.5, et: 10, ex: -0.1, ey: -0.85, fe: 0.25, er: 0.11, nose: 1, noseShape: 'nostril', ang: 42, attach: [-4, 4] },
  tail: { type: 'horse', len: 30, w: 4, ang: 10 },
};
const horse = spec => ({ ...horseBase, ...spec, neck: { ...horseBase.neck, ...spec.neck }, head: { ...horseBase.head, ...spec.head }, tail: { ...horseBase.tail, ...spec.tail } });
const strap = (pts, w, col) => path(limb(pts, pts.map(() => w), true), col, { sw: 1 });
const bridle = (col = '#2b2420', blink = false) => h => {
  const { r, nx, md, sd, fx } = h, ex = h.H.eye[0] * r, ey = h.H.eye[1] * r;
  let s = strap([[-r * 0.15, -r * 0.9], [-r * 0.1, r * 0.4], [fx + h.H.sl * 0.45, md + sd * 0.35]], r * 0.16, col);
  s += strap([[fx + h.H.sl * 0.35, md - sd * 0.55], [fx + h.H.sl * 0.45, md + sd * 0.4]], r * 0.16, col) + strap([[-r * 0.2, -r * 0.75], [ex + r * 0.3, ey - r * 0.55]], r * 0.14, col);
  if (blink) s += path(smooth([[ex - r * 0.45, ey - r * 0.4, 1], [ex + r * 0.35, ey - r * 0.5, 1], [ex + r * 0.4, ey + r * 0.4, 1], [ex - r * 0.45, ey + r * 0.45, 1]]), col, { sw: 1 }) + circle(ex - r * 0.05, ey, r * 0.1, P.steel, { sw: 0.5 });
  s += circle(fx + h.H.sl * 0.45, md + sd * 0.35, r * 0.14, P.steel, { sw: 0.7 });
  return s;
};
const FARM = {
  'carriage-horse': ['Carriage horse', { coat: '#7a4a2d', L: 36, D: 24, Dh: 22, lw: 6.4, legF: 38, legH: 39, hoofW: 1.1, socks: { col: '#efe8da', h: 0.22 }, extra: maneFX('#2b221d', 1),
    neck: { len: 26, w: 15, ang: 46 },
    head: { r: 7.6, sl: 15, sd: 9, ang: 40, marks: stripeHM('#efe8da', 0.3), extra: h => bridle('#241e1b', true)(h) + forelock('#2b221d')(h) + path(`M${f(-h.r * 0.2)} ${f(-h.r * 0.95)}c${f(-h.r * 0.6)} ${f(-h.r * 1.2)} ${f(h.r * 0.2)} ${f(-h.r * 2.6)} ${f(h.r * 0.5)} ${f(-h.r * 2.4)}c${f(h.r * 0.3)} ${f(h.r * 0.6)} ${f(-h.r * 0.1)} ${f(h.r * 1.6)} ${f(-h.r * 0.1)} ${f(h.r * 2.3)}Z`, P.red, { sw: 1 }) },
    tail: { col: '#2b221d', w: 5 },
    front: ({ W, m, Nb, Ne, S }) => {
      const hc = '#241e1b', { n } = neckFrame(Nb, Ne);
      const c0 = add(mid(Nb, Ne, 0.15), mul(n, S.neck.w * 0.7)), c1 = add(mid(Nb, Ne, 0.15), mul(n, -S.neck.w * 0.75));
      let s = strap([W([m.L * 0.7, m.ts * 1.05]), W([m.L * 0.7, m.bs * 1.02])], 3.2, hc);
      s += path(smooth([W([m.L * 0.55, m.ts * 1.15]), W([m.L * 0.82, m.ts * 1.15]), W([m.L * 0.8, m.ts * 0.6]), W([m.L * 0.57, m.ts * 0.6])].map(p => [...p, 1])), hc, { sw: 1 });
      s += strap([c1, W([m.L * 0.2, m.D * 0.05]), W([-m.R * 0.8, m.D * 0.1]), W([-m.R * 2.4, m.D * 0.12])], 1.8, hc);
      s += strap([W([-m.R * 0.2, m.th * 0.9]), W([-m.R * 0.95, m.th * 0.1]), W([-m.R * 0.7, m.bh * 0.8]), W([m.L * 0.05, m.bh * 0.9])], 2, hc);
      s += path(limb([c0, mid(c0, c1, 0.5), c1], [3.6, 4.4, 3.6]), '#3d342e', { sw: 1.2 }) + circle(...add(c0, mul(n, 1.5)), 1.6, P.mustard, { sw: 0.8 });
      return s;
    } }, 160],
  'police-horse': ['Police horse', { coat: '#5a3826', L: 35, D: 22, Dh: 20.5, legF: 40, legH: 41, lw: 5.4, socks: { col: '#f1ece0', h: 0.18, h2: 1 }, extra: maneFX('#1f1a17', 0.9),
    neck: { len: 29, w: 13.5, ang: 50 },
    head: { r: 7.2, sl: 15.5, sd: 8, ang: 44, marks: stripeHM('#efe8da', 0.2), extra: h => bridle('#1f1a17', false)(h) + strap([[-h.r * 0.05, -h.r * 0.6], [h.r * 0.5, -h.r * 0.68]], h.r * 0.14, P.white) },
    tail: { col: '#1f1a17', w: 4.4 },
    front: ({ W, m }) => {
      const pad = smooth([W([m.L * 0.38, m.ts * 1.12]), W([m.L * 0.82, m.ts * 1.12]), W([m.L * 0.86, m.D * 0.12]), W([m.L * 0.38, m.D * 0.12])].map(p => [...p, 1]));
      const seat = smooth([W([m.L * 0.42, m.ts * 1.3]), W([m.L * 0.55, m.ts * 1.05]), W([m.L * 0.7, m.ts * 1.08]), W([m.L * 0.8, m.ts * 1.45]), W([m.L * 0.76, m.ts * 0.8]), W([m.L * 0.47, m.ts * 0.8])]);
      return part(pad, P.navy) + stroke(smooth([W([m.L * 0.4, m.D * 0.02]), W([m.L * 0.84, m.D * 0.02])], false), 1.2, P.white)
        + part(seat, '#2b211c') + strap([W([m.L * 0.62, m.ts * 0.9]), W([m.L * 0.62, m.bs * 0.95])], 2.6, '#2b211c') + strap([W([m.L * 0.62, m.ts * 0.2]), W([m.L * 0.6, m.D * 0.38])], 0.8, P.steel)
        + path(smooth([W([m.L * 0.56, m.D * 0.36]), W([m.L * 0.66, m.D * 0.36]), W([m.L * 0.64, m.D * 0.42])].map(p => [...p, 1])), P.steel, { sw: 0.8 });
    } }, 165],
  pony: ['Pony', { coat: '#8a6a4d', L: 26, D: 18, Dh: 17, legF: 24, legH: 25, lw: 4.6, rump: 0.45, extra: maneFX('#efe2c8', 1.4), socks: { col: '#efe2c8', h: 0.15 },
    neck: { len: 15, w: 12, ang: 46 },
    head: { r: 6.8, sl: 10, sd: 7.2, ang: 36, es: 4.8, extra: forelock('#efe2c8', 1.3) },
    tail: { col: '#efe2c8', w: 5, len: 24 } }, 60],
  donkey: ['Donkey', { coat: '#8f8a85', L: 26, D: 17, Dh: 16, legF: 26, legH: 27, lw: 3.8, rump: 0.35, hoofW: 0.9, extra: maneFX('#4a4440', 0.6, true),
    marks: m => M.belly('#e6e2da')(m) + band(`M${f(-m.R)} ${f(m.th)}L${f(m.L * 0.95)} ${f(m.ts)}M${f(m.L * 0.8)} ${f(m.ts)}L${f(m.L * 0.85)} ${f(m.D * 0.1)}`, '#4a4440', (1.2 * 5 * 0.5) / 5),
    neck: { len: 11, w: 10.5, ang: 45 },
    head: { r: 5.6, sl: 9, sd: 6, ang: 30, ear: 'tall', es: 10, et: -14, ex: -0.15, ey: -0.82, fe: 0.2, inner: '#e6e2da', marks: HM.muzzle('#e6e2da', 0.4) },
    tail: { type: 'rope', len: 20, w: 2, col: '#8f8a85', tip: '#3a3532', tipLen: 0.3 } }, 75],
  goat: ['Goat', { coat: '#f1ece1', L: 20, D: 13, Dh: 12, legF: 17, legH: 18, lw: 2.6, stance: 'hoof', foot: 'hoof', cloven: 1, chest: 0.3, rump: 0.35, seed: 6,
    marks: m => ellipse(m.L * 0.2, m.ts * 0.5, m.L * 0.3, m.D * 0.25, '#b0794b', { sw: 0 }),
    neck: { len: 8, w: 6, ang: 60 },
    head: { r: 3.8, sl: 6, sd: 3, md: 1.3, stop: 0.15, ear: 'side', es: 3.6, et: -20, ex: -0.3, ey: -0.5, er: 0.14, iris: '#d1a842', slit: 1, mouth: true, nose: 0.6, noseShape: 'nostril', ang: 24, col: '#b0794b',
      extra: h => path(smooth([[h.nx - h.sd * 0.6, h.mb - 0.2], [h.nx - h.sd * 0.2, h.mb + 0.3], [h.nx - h.sd * 0.5, h.mb + h.sd * 1.3, 1], [h.nx - h.sd * 0.9, h.mb + 0.3]]), '#f1ece1', { sw: 0.9 })
        + path(smooth([[-h.r * 0.1, -h.r * 0.75], [-h.r * 0.75, -h.r * 1.6], [-h.r * 1.6, -h.r * 1.4, 1], [-h.r * 0.9, -h.r * 1.2], [-h.r * 0.4, -h.r * 0.55]]), '#9c9183', { sw: 1 }) },
    tail: { type: 'up', len: 4, w: 2, ang: -30 } }, 42],
  sheep: ['Sheep', { coat: '#efe8d8', legCol: '#2f2a27', L: 22, D: 15, Dh: 14, legF: 15, legH: 16, lw: 2.2, stance: 'hoof', foot: 'hoof', cloven: 1, chest: 0.4, rump: 0.5, tuck: 0, fluff: 2.2, fluffLegs: false, fluffNeck: true,
    neck: { len: 5, w: 8, ang: 40 },
    head: { r: 3.8, col: '#2f2a27', sl: 4.6, sd: 3.4, md: 1.4, stop: 0.2, ear: 'side', es: 3.8, et: -10, ex: -0.3, ey: -0.45, er: 0.15, rim: '#6a625c', mouth: false, nose: 0, ang: 30,
      extra: h => fillOnly(fluffD([[-h.r * 0.9, h.r * 0.3], [-h.r * 0.8, -h.r * 0.85], [h.r * 0.1, -h.r * 1.05]], h.r * 0.42, 2, false), '#efe8d8') },
    tail: { type: 'stub', len: 3, w: 3.5, ang: 40 } }, 45],
  cow: ['Cow', { coat: '#f4efe3', L: 36, D: 22, Dh: 21, legF: 31, legH: 32, lw: 4.6, stance: 'hoof', foot: 'hoof', cloven: 1, chest: 0.25, rump: 0.3, tuck: 0, seed: 17,
    marks: M.patches('#2c2725', 5, 1.4),
    extra: ({ W, m, S, pose, Jh }) => [[ell(...add(Jh, [S.L * 0.15, S.Dh * 0.62]), 4.2, 3), '#eab0a3']],
    neck: { len: 9, w: 15, ang: 28 },
    head: { r: 6.2, sl: 9, sd: 7, md: 2.4, stop: 0.1, dome: 0.85, ear: 'side', es: 5, et: -5, ex: -0.4, ey: -0.45, er: 0.12, noseShape: 'snout', noseCol: '#e6a99c', mouth: false, ang: 30,
      marks: h => ellipse(-h.r * 0.3, -h.r * 0.2, h.r * 1.1, h.r * 1.2, '#2c2725', { sw: 0 }) + path(smooth([[h.fx + h.H.sl * 0.45, h.mt - 1], [h.nx + 4, h.mt - 1], [h.nx + 4, h.mb + 4], [h.fx + h.H.sl * 0.4, h.mb + 4]]), '#e6a99c', { sw: 0 }),
      extra: h => path(smooth([[-h.r * 0.25, -h.r * 0.8], [-h.r * 0.3, -h.r * 1.4], [h.r * 0.05, -h.r * 1.65, 1], [h.r * 0.1, -h.r * 1.2], [h.r * 0.05, -h.r * 0.8]]), '#efe6cc', { sw: 1 }) },
    tail: { type: 'rope', len: 26, w: 1.6, tip: '#2c2725', tipLen: 0.14 } }, 92],
  pig: ['Pig', { coat: '#efb7a8', L: 26, D: 17, Dh: 17, legF: 13, legH: 13.5, lw: 3.4, stance: 'hoof', foot: 'hoof', cloven: 1, hoofCol: '#b98a7c', chest: 0.35, rump: 0.45, tuck: -0.05,
    neck: { len: 2, w: 13, ang: 15 },
    head: { r: 6, sl: 5, sd: 5, md: 2.2, stop: 0.1, cheek: 1, jaw: 1, ear: 'pig', es: 5, et: 10, ex: -0.1, ey: -0.85, er: 0.1, noseShape: 'snout', noseCol: '#e79c8c', mouth: true, ang: 12 },
    tail: { type: 'curl', len: 5, w: 1.3, ang: -20 } }, 36],
  alpaca: ['Alpaca', { coat: '#e8d6b6', L: 20, D: 15, Dh: 14.5, legF: 19, legH: 20, lw: 3.4, stance: 'hoof', foot: 'pad', chest: 0.35, rump: 0.4, tuck: 0, fluff: 2.4, fluffLegs: true,
    neck: { len: 24, w: 7.5, ang: 82, x: 0.95 },
    head: { r: 4.4, sl: 3.8, sd: 3.4, md: 1.2, stop: 0.5, ear: 'leaf', es: 4.4, et: 10, ex: -0.15, ey: -0.85, er: 0.2, noseShape: 'cat', noseCol: '#3a302a', mouth: true, ang: 0, fluff: 2, fluffPts: h => [[-h.r * 0.9, -h.r * 0.2], [-h.r * 0.6, -h.r * 1.0], [h.r * 0.3, -h.r * 1.15]] },
    tail: { type: 'puff', len: 4, w: 3, ang: 20 } }, 85],
  llama: ['Llama', { coat: '#f0e8d8', L: 22, D: 15, Dh: 14.5, legF: 24, legH: 25, lw: 3.2, stance: 'hoof', foot: 'pad', chest: 0.35, rump: 0.4, tuck: 0.05, seed: 3, fluff: 1,
    marks: M.patches('#7d5233', 3, 1.4),
    neck: { len: 30, w: 7, ang: 84, x: 0.95 },
    head: { r: 4.4, sl: 5.4, sd: 3.4, md: 1.2, stop: 0.3, ear: 'bat', es: 5.6, et: 6, ex: -0.15, ey: -0.85, er: 0.17, noseShape: 'cat', noseCol: '#3a302a', mouth: true, ang: 8, col: '#7d5233' },
    tail: { type: 'puff', len: 4, w: 2.6, ang: 30 } }, 115],
};
// =================================================================================
// ZOO AND AQUARIUM
// =================================================================================
// giraffe net, leopard rosettes, zebra bands (body-local)
const net = (col, cell = 0.3, gap = 0.07) => m => { const c = m.D * cell, out = []; for (let x = -m.R * 1.2; x < m.L + m.Cx * 1.5; x += c) for (let y = m.ts * 1.6; y < m.bs * 1.4; y += c) { const jx = m.r.range(-0.15, 0.15) * c, jy = m.r.range(-0.15, 0.15) * c; out.push(path(smooth(ellPts(x + jx, y + jy, c / 2 - m.D * gap / 2, c / 2 - m.D * gap / 2, m.r.range(0, 90), 6).map(p => add(p, [m.r.range(-0.08, 0.08) * c, m.r.range(-0.08, 0.08) * c])), true, 0.6), col, { sw: 0 })); } return out.join(''); };
const rosettes = (col, n = 26, k = 1) => m => Array.from({ length: n }, () => { const x = m.r.range(-m.R, m.L + m.Cx), y = m.r.range(m.ts, m.bs), rr = m.D * 0.07 * k; return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="none" stroke="${col}" stroke-width="${f(rr * 0.5)}"/>`; }).join('');
const zband = (col, n = 14, w = 1) => m => Array.from({ length: n }, (_, i) => { const x = lerp(-m.R * 0.8, m.L + m.Cx * 0.4, (i + 0.5) / n), ww = m.D * 0.045 * w * 5; const tilt = i < n * 0.35 ? -m.D * 0.25 : 0; return band(`M${f(x + tilt)} ${f(m.ts * 1.5)}Q${f(x - m.D * 0.1)} ${f(0)} ${f(x + tilt * 0.3)} ${f(m.bs * (i % 3 ? 0.8 : 1.3))}`, col, (ww) / 5); }).join('');
const neckBands = (col, n = 7, w = 0.18) => ({ Nb, Ne, w: nw }) => { const { u, n: nn } = neckFrame(Nb, Ne); let s = ''; for (let i = 0; i < n; i++) { const c = mid(Nb, Ne, (i + 0.5) / n); s += bandL(...add(c, mul(nn, nw)), ...add(c, mul(nn, -nw)), col, (nw * w * 5 * 0.4) / 5); } return s; };
const neckNet = (col, cell = 0.55) => ({ Nb, Ne, w }) => { const { u, n } = neckFrame(Nb, Ne), L = Math.hypot(...sub(Ne, Nb)), c = w * cell, r = rng(9); let s = ''; for (let a = 0; a < L + c; a += c) for (let b = -w; b <= w; b += c) { const p = add(add(Nb, mul(u, a + r.range(-0.1, 0.1) * c)), mul(n, b + r.range(-0.1, 0.1) * c)); s += path(smooth(ellPts(p[0], p[1], c * 0.42, c * 0.42, r.range(0, 90), 6), true, 0.6), col, { sw: 0 }); } return s; };
const primateHead = (o = {}) => h => { const r = h.r, k = o.crest || 0; return [[-r, r * 0.25], [-r * 0.85, -r * 0.6], [-r * 0.15 - k * r * 0.2, -r * (1 + k * 0.35)], [r * 0.55, -r * 0.82], [r * 0.85, -r * 0.42], [r * 0.78, -r * 0.2], [r * 0.95 + h.sl * 0.6, h.md - h.sd * 0.35], [r * 0.95 + h.sl, h.md + h.sd * 0.05], [r * 0.85 + h.sl * 0.85, h.md + h.sd * 0.5], [r * 0.5, r * 0.95], [-r * 0.4, r * 0.85]]; };
const apeFace = (skin, o = {}) => h => { const r = h.r; return path(smooth([[r * 0.35, -r * 0.62], [r * 0.95, -r * 0.45], [r * 0.95 + h.H.sl, h.md - h.sd * 0.4], [r * 1.1 + h.H.sl, h.md + h.sd * 0.4], [r * 0.5, r * 1.2], [r * 0.05, r * 0.25], [r * 0.05 + (o.k || 0), -r * 0.3]]), skin, { sw: 0 }); };
const apeDetail = (o = {}) => h => { const r = h.r, ex = h.H.eye[0] * r, ey = h.H.eye[1] * r; return stroke(`M${f(ex - r * 0.25)} ${f(ey - r * 0.25)}Q${f(ex + r * 0.15)} ${f(ey - r * 0.45)} ${f(r * 0.95)} ${f(ey - r * 0.2)}`, 1.1) + path(`M${f(r * 0.95 + h.H.sl * 0.75)} ${f(h.md - h.sd * 0.15)}q${f(h.sd * 0.15)} ${f(h.sd * 0.05)} ${f(h.sd * 0.1)} ${f(h.sd * 0.2)}`, 'none', { sw: 0.9 }) + stroke(`M${f(r * 0.9 + h.H.sl * 0.9)} ${f(h.md + h.sd * 0.35)}Q${f(r * 0.9 + h.H.sl * 0.4)} ${f(h.md + h.sd * 0.45)} ${f(r * 0.8)} ${f(h.md + h.sd * 0.4)}`, 0.9); };
const bigCat = spec => cat({ L: 30, D: 16, Dh: 14, legF: 19, legH: 20, lw: 4.4, thigh: 1.7, paw: 1, chest: 0.32, tuck: 0.2, rump: 0.45, poses: DOGPOSES, ...spec,
  neck: { len: 6, w: 10, ang: 40, ...spec.neck }, head: { r: 7.2, sl: 3.4, sd: 5, md: 2.2, stop: 0.6, cheek: 0.6, ear: 'round', es: 3.4, ex: -0.15, ey: -0.85, eye: [0.48, -0.22], er: 0.12, iris: '#d7a43a', slit: 0, noseShape: 'cat', noseCol: '#b5765f', whiskers: 1, ang: 6, inner: false, ...spec.head },
  tail: { type: 'catlow', len: 26, w: 3, ...spec.tail } });
const ZOO = {
  lion: ['Lion', bigCat({ coat: '#cf9b55', marks: M.belly('#e6c48c'),
    extra: ({ Nb, Ne, S }) => { const { n } = neckFrame(Nb, Ne); return [[fluffD([add(mid(Nb, Ne, -0.3), mul(n, -S.neck.w * 0.6)), add(Nb, mul(n, S.neck.w * 0.8)), add(Ne, mul(n, S.neck.w * 1.1)), add(Ne, mul(n, S.neck.w * 0.1)), add(mid(Nb, Ne, 0.6), mul(n, -S.neck.w * 0.8))], S.neck.w * 0.42, 3) + smooth([add(mid(Nb, Ne, -0.3), mul(n, -S.neck.w * 0.6)), add(Nb, mul(n, S.neck.w * 0.8)), add(Ne, mul(n, S.neck.w * 1.1)), add(Ne, mul(n, S.neck.w * 0.1)), add(mid(Nb, Ne, 0.6), mul(n, -S.neck.w * 0.8))]), '#8a5527', '', 1]]; },
    head: { fluff: 3.2, fluffCol: '#9a5f2c', fluffUnder: 1, fluffPts: h => [[h.r * 0.5, h.r * 1.15], [-h.r * 0.5, h.r * 1.2], [-h.r * 1.2, h.r * 0.3], [-h.r * 1.1, -h.r * 0.8], [-h.r * 0.2, -h.r * 1.3], [h.r * 0.5, -h.r * 1.05]], col: '#cf9b55', marks: HM.muzzle('#ecd3a8', 0.3) },
    tail: { type: 'rope', len: 26, w: 2.4, ang: 35, tip: '#6b4426', tipLen: 0.16 } }), 72],
  tiger: ['Tiger', bigCat({ coat: '#dc7d32', marks: M.join(M.belly('#f4ece0'), M.stripes('#2a2420', 11, 0.55)), legMarks: legBars('#2a2420', 3, 0.3),
    head: { marks: HM.join(HM.cheek('#f4ece0'), tabbyFace('#2a2420')), inner: '#f4ece0' }, tail: { marks: rings('#2a2420', 6), tip: '#2a2420', tipLen: 0.1 } }), 70],
  'snow-leopard': ['Snow leopard', bigCat({ coat: '#cfcbc2', L: 24, D: 12, Dh: 11, legF: 13, legH: 14.5, lw: 3.6, marks: M.join(M.belly('#efede7'), rosettes('#4d4945', 30)), legMarks: (lg, m) => M.spots('#4d4945', 6)({ ...m }),
    head: { r: 6, marks: (h) => [0, 1, 2, 3, 4].map(i => circle(-h.r * 0.6 + i * h.r * 0.28, -h.r * 0.6 + (i % 2) * h.r * 0.3, h.r * 0.08, '#4d4945', { sw: 0 })).join(''), iris: '#b4c1b4' },
    tail: { type: 'catlow', len: 26, w: 5, ang: -5, marks: rings('#77726c', 6, 0.5) } }), 45],
  'african-elephant': ['African elephant', { coat: '#9b968f', L: 46, D: 40, Dh: 36, legF: 52, legH: 52, lw: 13, stance: 'column', foot: 'pad', chest: 0.25, rump: 0.35, tuck: 0.05, arch: 3, toes: false, elbowLine: false, thighLine: false, poses: ['stand', 'walk'],
    neck: { len: 2, w: 26, ang: 30, x: 0.95 },
    head: { r: 15, sl: 2, sd: 12, md: 8, stop: 0.3, dome: 1.05, ear: 'none', er: 0.07, nose: 0, mouth: false, ang: 10, attach: [-6, 8],
      extra: h => {
        const r = h.r, trunk = [[r * 0.75, h.md - h.sd * 0.3], [r * 1.0, r * 1.3], [r * 0.95, r * 2.5], [r * 1.15, r * 3.3], [r * 1.45, r * 3.45]];
        const ear = smooth([[-r * 0.1, -r * 0.9], [-r * 1.3, -r * 1.05], [-r * 1.9, -r * 0.2], [-r * 1.7, r * 1.0], [-r * 1.1, r * 1.65, 1], [-r * 0.6, r * 1.1], [-r * 0.1, r * 0.6]]);
        return path(limb(trunk, [r * 0.85, r * 0.6, r * 0.42, r * 0.32, r * 0.26]), '#9b968f', { sw: 1.6 }) + [1.4, 2.0, 2.6].map(k => stroke(`M${f(r * 0.72)} ${f(r * k)}l${f(r * 0.4)} ${f(r * 0.05)}`, 0.7)).join('')
          + path(smooth([[r * 0.7, r * 0.85], [r * 1.4, r * 1.5], [r * 2.0, r * 1.45, 1], [r * 1.3, r * 1.1], [r * 0.85, r * 0.6]]), '#f1ead8', { sw: 1.2 })
          + path(ear, '#8f8a83', { sw: 1.6 }) + stroke(`M${f(-r * 0.4)} ${f(-r * 0.6)}Q${f(-r * 1.4)} ${f(-r * 0.2)} ${f(-r * 1.1)} ${f(r * 1.2)}`, 0.8)
          + circle(r * 0.55, -r * 0.1, r * 0.08, C.eye, { sw: 0 });
      } },
    marks: m => [0.2, 0.5, 0.8].map(k => stroke(`M${f(m.L * k)} ${f(m.bs * 0.3)}q${f(m.D * 0.05)} ${f(m.D * 0.12)} 0 ${f(m.D * 0.2)}`, 0.7)).join(''),
    tail: { type: 'rope', len: 30, w: 2.6, ang: 5, tip: '#4a4540', tipLen: 0.12 } }, 300],
  giraffe: ['Giraffe', { coat: '#f0dfb8', L: 40, D: 30, Dh: 24, legF: 64, legH: 55, lw: 5, thigh: 1.3, stance: 'hoof', foot: 'hoof', cloven: 1, chest: 0.25, rump: 0.3, tuck: 0.12, seed: 14, poses: ['stand', 'walk'],
    marks: net('#b5682f', 0.32, 0.07), neckMarks: neckNet('#b5682f', 0.6), legMarks: (lg, m) => `<g clip-path="none">${''}</g>`,
    extra: maneFX('#8a4f26', 0.5, true),
    neck: { len: 95, w: 15, ang: 62, x: 0.85 },
    head: { r: 7.5, sl: 12, sd: 6.5, md: 2.6, stop: 0.2, ear: 'side', es: 6, et: -20, ex: -0.4, ey: -0.55, er: 0.14, noseShape: 'nostril', ang: 25, attach: [-4, 5], col: '#e9d2a6',
      extra: h => [-0.35, 0.05].map(k => capsule2([[h.r * k, -h.r * 0.75], [h.r * (k - 0.1), -h.r * 1.5]], h.r * 0.22, '#c9965a') + circle(h.r * (k - 0.1), -h.r * 1.55, h.r * 0.17, '#3a2a20', { sw: 0.8 })).join('') + ellipse(-h.r * 0.1, -h.r * 0.2, h.r * 0.5, h.r * 0.35, '#c48a4f', { sw: 0, op: 0.7 }) },
    tail: { type: 'rope', len: 34, w: 2, ang: 5, tip: '#3a2a20', tipLen: 0.2 } }, 500],
  zebra: ['Zebra', { coat: '#f4f0e4', L: 32, D: 22, Dh: 20, legF: 34, legH: 35, lw: 5, rump: 0.4, extra: maneFX('#262220', 0.7, true),
    marks: zband('#262220', 11, 2.2), legMarks: legBars('#262220', 6, 0), neckMarks: neckBands('#262220', 6, 0.55),
    neck: { len: 22, w: 14, ang: 48 },
    head: { r: 7, sl: 13, sd: 7.5, ang: 38, marks: h => [0, 1, 2, 3, 4].map(i => bandL(-h.r * 0.9 + i * h.r * 0.5, -h.r * 1.2, -h.r * 0.5 + i * h.r * 0.7, h.r * 1.2, '#262220', h.r * 0.13)).join('') + [0, 1, 2].map(i => bandL(h.fx + i * h.H.sl * 0.15, h.mt - 2, h.fx + i * h.H.sl * 0.15 + 1, h.mb + 2, '#262220', h.r * 0.13)).join('') + HM.muzzle('#3a3532', 0.1)(h) },
    tail: { type: 'rope', len: 26, w: 2, col: '#f4f0e4', tip: '#262220', tipLen: 0.3 } }, 130],
  gorilla: ['Gorilla', { coat: '#2f2c2a', L: 24, D: 26, Dh: 20, legF: 34, legH: 22, lw: 7, thigh: 1.3, fore: 1.3, stance: 'bear', foot: 'pad', chest: 0.35, rump: 0.4, tuck: 0.05, toes: false, elbowLine: false, poses: ['stand', 'walk'],
    marks: m => ellipse(m.L * 0.25, m.ts * 0.4, m.L * 0.5, m.D * 0.3, '#8d8985', { sw: 0, op: 0.9 }),
    neck: { len: 2, w: 16, ang: 10, x: 0.95 },
    head: { r: 8.5, sl: 3, sd: 7, md: 2.5, ear: 'none', eye: [0.62, -0.18], er: 0.1, nose: 0, mouth: false, ang: -5, attach: [-5, 5], pts: primateHead({ crest: 0.6 }), marks: apeFace('#1d1b1a'), extra: apeDetail(), rim: '#6b625b' },
    tail: { type: 'stub', len: 0 } }, 80],
  chimpanzee: ['Chimpanzee', { coat: '#2a2624', L: 18, D: 17, Dh: 14, legF: 26, legH: 18, lw: 4.6, thigh: 1.3, fore: 1.2, stance: 'bear', foot: 'pad', chest: 0.35, rump: 0.4, tuck: 0.1, toes: false, elbowLine: false, poses: ['stand', 'walk'],
    neck: { len: 2, w: 10, ang: 20, x: 0.95 },
    head: { r: 6, sl: 3.4, sd: 5.4, md: 1.8, ear: 'round', es: 3, ex: -0.35, ey: -0.05, fe: 0.1, farEar: false, earCol: '#c8a487', inner: '#b38e72', eye: [0.62, -0.2], er: 0.12, nose: 0, mouth: false, ang: -2, attach: [-4, 4], pts: primateHead(), marks: apeFace('#c8a487', { k: -1 }), extra: apeDetail(), rim: '#c8a487' },
    tail: { type: 'stub', len: 0 } }, 55],
  baboon: ['Baboon', { coat: '#8f8156', L: 20, D: 13, Dh: 11, legF: 18, legH: 16, lw: 3.4, stance: 'bear', foot: 'pad', chest: 0.35, rump: 0.45, toes: false, elbowLine: false, poses: ['stand', 'walk', 'sit'], sitComp: 0.6,
    extra: ({ body }) => [[smooth(body.slice(3, 9)) + fluffD(body.slice(3, 8), 1.4, 3), '#9b8d63', 'body']], neck: { len: 3, w: 8, ang: 30 },
    head: { r: 5, sl: 7, sd: 4, md: 2, stop: 0.3, ear: 'none', eye: [0.5, -0.3], er: 0.12, nose: 1.2, noseCol: '#3a2f2c', ang: 18, col: '#8f8156', marks: HM.muzzle('#7a625a', 0.6), brow: 1, fluff: 1.6, fluffPts: h => [[-h.r * 0.6, h.r * 0.9], [-h.r * 1.0, -h.r * 0.1], [-h.r * 0.5, -h.r * 0.9]] },
    tail: { type: 'up', len: 14, w: 2.2, ang: -35, marks: () => '' } }, 40],
  lemur: ['Ring-tailed lemur', { coat: '#a19c97', L: 15, D: 8.5, Dh: 8, legF: 9, legH: 11, lw: 2.2, stance: 'bear', foot: 'pad', chest: 0.35, rump: 0.5, toes: false, elbowLine: false, poses: ['stand', 'walk', 'sit'], sitUp: 14, sitComp: 0.8, marks: M.belly('#ece8e0'),
    neck: { len: 2, w: 5.5, ang: 35 },
    head: { r: 3.8, col: '#ece8e0', sl: 3.4, sd: 2, md: 1, stop: 0.2, ear: 'prick', es: 2.6, ex: -0.25, ey: -0.8, er: 0.22, iris: '#e0a12a', slit: 0, noseCol: C.nose, ang: 8,
      marks: h => circle(h.H.eye[0] * h.r, h.H.eye[1] * h.r, h.r * 0.38, '#2a2624', { sw: 0 }) + ellipse(h.nx, h.md, h.sd * 1.1, h.sd * 0.9, '#2a2624', { sw: 0 }) + ellipse(-h.r * 0.7, -h.r * 0.4, h.r * 0.6, h.r * 0.9, '#7d7873', { sw: 0 }) },
    tail: { type: 'squirrel', len: 24, w: 2.2, keep: 1, marks: rings('#2a2624', 7, 1.3), tip: '#2a2624', tipLen: 0.1 } }, 25],
  'grizzly-bear': ['Grizzly bear', { coat: '#7a5434', L: 30, D: 22, Dh: 18, legF: 28, legH: 26, lw: 7.5, thigh: 1.3, fore: 1.15, stance: 'bear', foot: 'pad', chest: 0.3, rump: 0.45, tuck: 0.05, wither: 4, toes: false, elbowLine: false, poses: ['stand', 'walk'],
    marks: m => ellipse(m.L * 0.75, m.ts * 1.1, m.L * 0.35, m.D * 0.2, '#a17a52', { sw: 0 }),
    neck: { len: 4, w: 15, ang: 10 },
    head: { r: 8, sl: 6, sd: 5.5, md: 2.6, stop: 0.55, cheek: 0.8, ear: 'round', es: 3.4, ex: -0.25, ey: -0.85, er: 0.1, ang: 12, marks: HM.muzzle('#a8835a', 0.3) },
    tail: { type: 'stub', len: 2.5, w: 4 } }, 75],
  'polar-bear': ['Polar bear', { coat: '#efe9da', L: 34, D: 22, Dh: 20, legF: 28, legH: 29, lw: 7.5, thigh: 1.3, stance: 'bear', foot: 'pad', chest: 0.3, rump: 0.45, tuck: 0.05, toes: false, elbowLine: false, poses: ['stand', 'walk'],
    neck: { len: 13, w: 14, ang: 22 },
    head: { r: 7, sl: 8, sd: 5.2, md: 2.2, stop: 0.1, dome: 0.9, ear: 'round', es: 2.6, ex: -0.3, ey: -0.85, er: 0.1, ang: 14 },
    tail: { type: 'stub', len: 2.5, w: 4 } }, 80],
  'red-panda': ['Red panda', { coat: '#b9532b', legCol: '#2b2220', L: 15, D: 9, Dh: 9, legF: 8.5, legH: 9.5, lw: 2.6, stance: 'bear', foot: 'pad', chest: 0.35, rump: 0.5, tuck: 0, toes: false, elbowLine: false, poses: ['stand', 'walk'],
    neck: { len: 2, w: 6, ang: 30 },
    head: { r: 4.4, sl: 2.6, sd: 2.2, md: 1, stop: 0.6, cheek: 0.8, ear: 'cat', es: 2.8, ex: -0.15, ey: -0.85, er: 0.16, noseCol: C.nose, inner: '#f1ece2', ang: 4,
      marks: h => HM.muzzle('#f4efe4', 0.4)(h) + circle(h.H.eye[0] * h.r - h.r * 0.05, h.H.eye[1] * h.r - h.r * 0.4, h.r * 0.2, '#f4efe4', { sw: 0 }) + band(`M${f(h.H.eye[0] * h.r)} ${f(h.H.eye[1] * h.r)}L${f(h.r * 0.2)} ${f(h.r * 0.9)}`, '#7a2f18', (h.r * 0.12 * 5) / 5) },
    tail: { type: 'bushy', len: 15, w: 2.4, ang: 5, marks: rings('#7a3a20', 5, 1.2) } }, 22],
  kangaroo: ['Kangaroo', { coat: '#b88a5c', L: 16, D: 13, Dh: 15, legF: 10, legH: 26, lw: 2.6, thigh: 1.8, stance: 'dog', foot: 'paw', footLen: 3, paw: 1.2, chest: 0.3, rump: 0.6, tuck: 0, toes: false, elbowLine: false,
    poses: ['stand', 'walk'], poseMap: { stand: 'sit', walk: 'sit' }, sitUp: 40, sitComp: 1, marks: M.belly('#e3cfb2', 1.2),
    neck: { len: 5, w: 6, ang: 60 },
    head: { r: 4.4, sl: 4.6, sd: 2.8, md: 1.2, stop: 0.2, ear: 'tall', es: 5.6, et: -10, ex: -0.2, ey: -0.82, er: 0.15, noseCol: C.nose, ang: 4 },
    tail: { type: 'low', len: 30, w: 4.4, ang: 25, keep: 1 } }, 95],
  camel: ['Camel', { coat: '#c9a06b', L: 34, D: 22, Dh: 18, legF: 44, legH: 44, lw: 4.2, thigh: 1.3, stance: 'hoof', foot: 'pad', chest: 0.3, rump: 0.35, tuck: 0.2,
    extra: ({ body }) => [[smooth([body[2], mid(body[2], body[3], 0.4), [lerp(body[2][0], body[4][0], 0.45), body[3][1] - 18], mid(body[3], body[4], 0.6), body[4]]), null, 'body']],
    neck: { len: 26, w: 9, ang: 28, x: 0.85 },
    head: { r: 6, sl: 9, sd: 5.4, md: 2, stop: 0.2, ear: 'round', es: 2.4, ex: -0.4, ey: -0.8, er: 0.13, noseShape: 'nostril', ang: -12, brow: 1, attach: [-5, 3] },
    tail: { type: 'rope', len: 22, w: 2, tip: '#7a5a3a', tipLen: 0.2 } }, 215],
  hippo: ['Hippopotamus', { coat: '#8a7d86', L: 40, D: 30, Dh: 28, legF: 24, legH: 25, lw: 9.5, stance: 'column', foot: 'pad', chest: 0.2, rump: 0.35, tuck: -0.1, toes: false, elbowLine: false, thighLine: false, marks: M.belly('#b39aa0', 0.6),
    neck: { len: 2, w: 24, ang: 12, x: 0.92 },
    head: { r: 11, sl: 9, sd: 13, md: 4, stop: 0.6, dome: 0.8, cheek: 0.6, ear: 'round', es: 3, ex: -0.5, ey: -0.85, er: 0.08, nose: 0, mouth: true, ang: 8,
      extra: h => circle(h.nx - 1, h.mt + 1, 1.3, C.nose, { sw: 0 }) + path(smooth([[h.r * 0.25, -h.r * 0.55], [h.r * 0.5, -h.r * 0.95], [h.r * 0.85, -h.r * 0.55]]), 'none', { sw: 1.2 }), marks: HM.muzzle('#b59aa0', 0.2) },
    tail: { type: 'stub', len: 5, w: 3, ang: 30 } }, 95],
  rhinoceros: ['Rhinoceros', { coat: '#8e8b85', L: 42, D: 30, Dh: 26, legF: 32, legH: 33, lw: 9, stance: 'column', foot: 'pad', chest: 0.25, rump: 0.4, tuck: 0.05, toes: false, elbowLine: false, thighLine: false,
    marks: m => stroke(`M${f(m.L * 0.82)} ${f(m.ts * 1.1)}Q${f(m.L * 0.72)} ${f(0)} ${f(m.L * 0.82)} ${f(m.bs * 0.9)}M${f(m.L * 0.1)} ${f(m.th)}Q${f(m.L * 0.2)} ${f(0)} ${f(m.L * 0.1)} ${f(m.bh * 0.7)}`, 1),
    neck: { len: 6, w: 20, ang: -8, x: 0.95 },
    head: { r: 10, sl: 13, sd: 9, md: 3, stop: 0, dome: 0.75, ear: 'leaf', es: 5.5, et: -30, ex: -0.4, ey: -0.85, er: 0.07, noseShape: 'nostril', ang: 22, mouth: true,
      extra: h => path(smooth([[h.nx - h.sd * 0.7, h.mt + 0.5], [h.nx - h.sd * 0.1, h.mt - h.r * 1.5, 1], [h.nx + h.sd * 0.1, h.mt + 0.6]]), '#c9c0ae', { sw: 1.2 }) + path(smooth([[h.fx + h.H.sl * 0.25, h.mt - h.r * 0.1], [h.fx + h.H.sl * 0.4, h.mt - h.r * 0.8, 1], [h.fx + h.H.sl * 0.55, h.mt + 0.2]]), '#c9c0ae', { sw: 1.1 }) },
    tail: { type: 'rope', len: 14, w: 2.2, tip: '#4a4540', tipLen: 0.2 } }, 110],
  'river-otter': ['River otter', { coat: '#6b4a33', L: 20, D: 7, Dh: 7, legF: 5.5, legH: 6, lw: 2.2, stance: 'bear', foot: 'pad', chest: 0.4, rump: 0.6, tuck: 0, arch: 1.5, toes: false, elbowLine: false, marks: M.belly('#a8845f'),
    neck: { len: 4, w: 6, ang: 30 },
    head: { r: 3.6, sl: 2, sd: 2.4, md: 1.1, stop: 0.4, ear: 'round', es: 1.2, ex: -0.25, ey: -0.85, er: 0.14, noseCol: C.nose, whiskers: 1, ang: 4, marks: HM.muzzle('#b99572', 0.3) },
    tail: { type: 'thin', len: 14, w: 3.6, ang: -12 } }, 18],
  bison: ['American bison', { coat: '#6a4a30', L: 34, D: 30, Dh: 20, legF: 34, legH: 28, lw: 6, stance: 'hoof', foot: 'hoof', cloven: 1, chest: 0.3, rump: 0.35, tuck: 0.15, wither: 7, toes: false,
    extra: ({ body }) => [[fluffD(body.slice(3, 9), 1.8, 4) + smooth(body.slice(3, 9)), '#3e2a1c', 'body']],
    neck: { len: 3, w: 22, ang: -10, x: 0.95 },
    head: { r: 9, sl: 6, sd: 8, md: 3.5, stop: 0.2, dome: 1.1, ear: 'none', er: 0.09, noseShape: 'nostril', ang: 26, col: '#3e2a1c', fluff: 2, fluffPts: h => [[h.r * 0.6, -h.r * 0.95], [-h.r * 0.2, -h.r * 1.15], [-h.r * 0.95, -h.r * 0.4]],
      extra: h => path(smooth([[-h.r * 0.1, -h.r * 0.75], [-h.r * 0.45, -h.r * 1.35], [-h.r * 0.05, -h.r * 1.75, 1], [h.r * 0.05, -h.r * 1.3], [h.r * 0.25, -h.r * 0.75]]), '#2a2420', { sw: 1 }) + path(smooth([[h.fx, h.mb], [h.nx - h.sd * 0.2, h.mb + 0.5], [h.fx + h.H.sl * 0.2, h.mb + h.sd * 1.1, 1], [h.r * 0.1, h.mb + h.sd * 0.4]]), '#3e2a1c', { sw: 1.1 }) },
    tail: { type: 'rope', len: 14, w: 1.8, tip: '#2a2420', tipLen: 0.3 } }, 120],
  moose: ['Moose', { coat: '#4f3a2c', legCol: '#8a7a6a', L: 36, D: 26, Dh: 20, legF: 50, legH: 46, lw: 5, stance: 'hoof', foot: 'hoof', cloven: 1, chest: 0.25, rump: 0.35, tuck: 0.15, wither: 4,
    neck: { len: 10, w: 15, ang: 20, x: 0.92 },
    head: { r: 8, sl: 14, sd: 8.5, md: 4, stop: 0, dome: 0.85, jowl: 0.6, bbox: r => [[-r * 2.6, -r * 2.8], [r * 0.2, -r * 2.8]], ear: 'side', es: 6, et: -25, ex: -0.3, ey: -0.7, er: 0.09, noseShape: 'nostril', ang: 32,
      extra: h => { const r = h.r; return path(smooth([[-r * 0.1, -r * 0.85], [-r * 1.2, -r * 1.3], [-r * 2.4, -r * 1.6], [-r * 2.6, -r * 2.4, 1], [-r * 2.0, -r * 2.1], [-r * 1.7, -r * 2.7, 1], [-r * 1.2, -r * 2.2], [-r * 0.6, -r * 2.8, 1], [-r * 0.4, -r * 2.0], [r * 0.2, -r * 2.2, 1], [r * 0.1, -r * 1.3]]), '#d2c4a4', { sw: 1.2 })
        + path(smooth([[h.fx - r * 0.3, h.mb + r * 0.2], [h.fx + h.H.sl * 0.1, h.mb + r * 0.4], [h.fx - r * 0.1, h.mb + r * 1.6, 1], [h.fx - r * 0.5, h.mb + r * 0.4]]), '#4f3a2c', { sw: 1.1 }); } },
    tail: { type: 'stub', len: 4, w: 3 } }, 200],
  'gray-wolf': ['Gray wolf', { coat: '#8d8780', L: 23, D: 13, Dh: 10.5, legF: 18, legH: 18.5, lw: 3.4, chest: 0.4, tuck: 0.35, poses: DOGPOSES,
    marks: M.join(M.saddle('#4d4945', 0.5), M.belly('#e5e1d8'), M.chest('#e5e1d8', 0.9)),
    neck: { len: 6, w: 9, ang: 45 },
    head: { r: 5.4, sl: 5.4, sd: 3.4, md: 1.5, stop: 0.35, cheek: 0.8, ear: 'prick', es: 4, ex: -0.1, ey: -0.85, er: 0.12, iris: '#d4a93e', slit: 0, ang: 14, marks: HM.cheek('#e5e1d8') },
    tail: { type: 'brush', len: 16, w: 2.6, ang: 25, fluff: 0.6, tip: '#2e2a27', tipLen: 0.15 } }, 52],
  tapir: ['Malayan tapir', { coat: '#2a2624', L: 36, D: 22, Dh: 22, legF: 22, legH: 23, lw: 5, stance: 'hoof', foot: 'hoof', hoofCol: '#3a3532', chest: 0.25, rump: 0.4, tuck: 0, toes: false,
    marks: m => path(smooth([[m.L * 0.05, m.ts * 1.6], [m.L * 0.68, m.ts * 1.6], [m.L * 0.62, m.bs * 1.5], [-m.R * 0.15, m.bs * 1.5], [-m.R * 0.5, m.th * 0.4]]), '#efebe2', { sw: 0 }),
    neck: { len: 4, w: 16, ang: 10 },
    head: { r: 7.5, sl: 10, sd: 5.5, md: 3, stop: 0, ear: 'round', es: 3.2, ex: -0.3, ey: -0.85, er: 0.09, nose: 0, mouth: true, ang: 24, inner: '#efebe2',
      extra: h => path(limb([[h.nx - h.sd * 0.4, h.mt + h.sd * 0.3], [h.nx + h.sd * 0.4, h.mt + h.sd * 0.4], [h.nx + h.sd * 0.6, h.md + h.sd * 0.7]], [h.sd * 0.55, h.sd * 0.42, h.sd * 0.3]), '#2a2624', { sw: 1.2 }) },
    tail: { type: 'stub', len: 2, w: 2 } }, 62],
  okapi: ['Okapi', { coat: '#4a2e24', L: 32, D: 22, Dh: 18, legF: 34, legH: 32, lw: 4.2, stance: 'hoof', foot: 'hoof', cloven: 1, chest: 0.25, rump: 0.35, tuck: 0.15, socks: { col: '#f2ece0', h: 0.45 },
    marks: m => Array.from({ length: 6 }, (_, i) => band(`M${f(-m.R - 2)} ${f(lerp(m.th * 0.3, m.bh * 1.2, i / 5))}Q${f(-m.R * 0.2)} ${f(lerp(m.th * 0.3, m.bh * 1.2, i / 5) - 1.5)} ${f(m.L * 0.12)} ${f(lerp(m.th * 0.3, m.bh * 1.2, i / 5) + 1)}`, '#f2ece0', (1.3 * 5 * 0.4) / 5)).join(''),
    legMarks: (lg) => lg.kind === 'h' ? legBars('#f2ece0', 5, 0.05)(lg) : '',
    neck: { len: 22, w: 11, ang: 52 },
    head: { r: 6.4, sl: 11, sd: 5.6, md: 2.4, stop: 0.15, ear: 'leaf', es: 7.5, et: -15, ex: -0.2, ey: -0.85, er: 0.11, noseShape: 'nostril', ang: 28, col: '#e4d6c0', marks: h => ellipse(-h.r * 0.5, -h.r * 0.5, h.r * 0.9, h.r * 0.8, '#7a4a35', { sw: 0 }) + ellipse(h.nx, h.mt, h.sd * 0.6, h.sd * 0.6, '#3a2520', { sw: 0 }) },
    tail: { type: 'rope', len: 18, w: 2, tip: '#2a1e1a', tipLen: 0.3 } }, 160],
  armadillo: ['Armadillo', { coat: '#b6a69a', L: 13, D: 9, Dh: 10, legF: 6.5, legH: 7.5, lw: 2, stance: 'bear', foot: 'pad', chest: 0.4, rump: 0.6, tuck: 0, arch: 3, toes: false, elbowLine: false, thighLine: false,
    marks: m => Array.from({ length: 8 }, (_, i) => stroke(`M${f(lerp(-m.R * 0.3, m.L * 0.95, i / 7))} ${f(m.ts * 1.5)}Q${f(lerp(-m.R * 0.3, m.L * 0.95, i / 7) - 1)} ${f(0)} ${f(lerp(-m.R * 0.3, m.L * 0.95, i / 7))} ${f(m.bs * 0.6)}`, 0.8)).join('') + `<rect x="${f(-m.R * 2)}" y="${f(m.bs * 0.55)}" width="${f(m.L * 2)}" height="${f(m.D)}" fill="#d9c6b6"/>`,
    neck: { len: 1, w: 5, ang: 10 },
    head: { r: 2.6, sl: 4.2, sd: 1.6, md: 0.9, stop: 0, ear: 'prick', es: 2.4, et: -20, ex: -0.3, ey: -0.8, er: 0.14, noseCol: '#8a7a70', ang: 18, inner: false, col: '#c8b6a8' },
    tail: { type: 'thin', len: 9, w: 2.4, marks: rings('#8a7a6e', 4, 0.6) } }, 13],
  meerkat: ['Meerkat', { coat: '#c4a57c', L: 9, D: 6.5, Dh: 7.5, legF: 4, legH: 7, lw: 1.6, stance: 'bear', foot: 'pad', chest: 0.4, rump: 0.6, tuck: 0, toes: false, elbowLine: false,
    poses: ['stand', 'walk', 'sit'], poseMap: { stand: 'sit' }, sitUp: 19, sitComp: 1.05, marks: M.join(M.belly('#e3cfa8', 1.2), M.stripes('#8f7553', 7, 0.6)),
    neck: { len: 2, w: 4, ang: 70 },
    head: { r: 2.8, sl: 2.2, sd: 1.6, md: 0.8, stop: 0.3, ear: 'round', es: 1.1, ex: -0.35, ey: -0.6, er: 0.2, noseCol: C.nose, ang: 4, marks: h => circle(h.H.eye[0] * h.r, h.H.eye[1] * h.r, h.r * 0.38, '#3a2c22', { sw: 0 }) + HM.muzzle('#e3cfa8', 0.2)(h) },
    tail: { type: 'low', len: 10, w: 1.6, ang: 30, keep: 1, tip: '#3a2c22', tipLen: 0.2 } }, 18],
};
// ---- custom bodies that are not quadrupeds -------------------------------------
// merged ink silhouette from [d, fill] parts (outer line only)
const merged = parts => parts.map(([d]) => silStroke(d)).join('') + parts.map(([d, c]) => silFill(d, c)).join('');
const eye = (x, y, r, col = C.eye) => circle(x, y, r, col, { sw: 0 }) + circle(x + r * 0.35, y - r * 0.35, r * 0.32, '#fff', { sw: 0 });
function bat(o = {}) {
  const col = o.color || '#5b463a', wing = dark(col, 0.25);
  if (o.pose === 'hang') {
    // hanging from its feet at (0,0), wings folded round the body
    const body = smooth([[0, 0.6], [2.2, 2.5], [2.6, 7], [1.6, 10.2], [-1.6, 10.2], [-2.6, 7], [-2.2, 2.5]]);
    const head = circ([0, 11.2], 2), ears = smooth([[-1.6, 11.8], [-2.4, 14.6, 1], [-0.6, 12.8], [0.6, 12.8], [2.4, 14.6, 1], [1.6, 11.8]]);
    track([[-3, 0], [3, 14.6]]);
    return line(-0.6, 0, -0.6, 1.6, { sw: 1 }) + line(0.6, 0, 0.6, 1.6, { sw: 1 }) + merged([[body, wing], [ears, col], [head, col]])
      + stroke('M-1.8 3Q-0.5 6.5 -1.2 9.5M1.8 3Q0.5 6.5 1.2 9.5', 0.8) + eye(-0.8, 10.8, 0.4) + eye(0.8, 10.8, 0.4);
  }
  const W = (k) => {
    const pts = [[1.2, -6.2], [4, -9], [7.5, -10.8, 1], [9.8, -9.6, 1], [10.6, -6.4, 1], [9, -6.1], [8.2, -4.4, 1], [6.6, -4.9], [5.6, -3, 1], [4.2, -3.9], [1.6, -3.2]];
    return smooth(pts.map(p => [p[0] * k, p[1], p[2]]));
  };
  track([[-10.6, 0], [10.6, -11]]);
  const body = smooth([[0, -2], [1.8, -3.8], [1.8, -6.6], [0, -7.4], [-1.8, -6.6], [-1.8, -3.8]]);
  const ears = smooth([[-1.3, -8], [-2, -11, 1], [-0.4, -9.3], [0.4, -9.3], [2, -11, 1], [1.3, -8]]);
  const bones = [1, -1].map(k => stroke(`M${1.4 * k} -6.2L${7.5 * k} -10.6M${4 * k} -8.6L${10.4 * k} -6.6M${4 * k} -8.6L${8.2 * k} -4.6M${4 * k} -8.6L${5.6 * k} -3.2`, 0.6)).join('');
  return merged([[W(1), wing], [W(-1), wing], [body, col], [ears, col], [circ([0, -7.6], 1.7), col]]) + bones
    + eye(-0.65, -7.8, 0.38) + eye(0.65, -7.8, 0.38) + line(-0.7, -1.8, -0.9, -0.3, { sw: 0.8 }) + line(0.7, -1.8, 0.9, -0.3, { sw: 0.8 });
}
function harborSeal(o = {}) {
  const col = o.color || '#a8a49c', rockC = '#8f8a82';
  const rock = smooth([[-44, 0, 1], [-40, -12], [-24, -19], [0, -21], [22, -18], [38, -10], [44, 0, 1]]);
  const top = y => -21 + Math.abs(y) * 0;
  const seal = smooth([[-40, -22], [-32, -27], [-14, -33], [4, -35], [16, -38], [22, -46], [27, -51], [33, -51], [38, -47], [38, -43], [33, -41], [26, -36], [20, -25], [8, -21], [-20, -20], [-34, -20], [-44, -19, 1], [-47, -24, 1]]);
  const flip = smooth([[6, -26], [12, -24], [16, -20, 1], [8, -21]]);
  const r = rng(5);
  let spots = '';
  for (let i = 0; i < 26; i++) spots += circle(r.range(-36, 30), r.range(-36, -22), r.range(0.6, 1.4), dark(col, 0.35), { sw: 0 });
  track([[-47, 0], [44, -51]]);
  return part(rock, rockC) + stroke('M-30 -9Q-20 -14 -8 -12M10 -10Q22 -15 30 -9', 1) + merged([[seal, col]]) + clip(seal, spots + path(smooth([[-34, -20], [-10, -20], [20, -24], [26, -34], [32, -40], [36, -44], [40, -40], [30, -30], [10, -12], [-30, -12]]), light(col, 0.35), { sw: 0 }))
    + part(flip, dark(col, 0.15), { sw: 1.1 }) + eye(31, -47, 1.5) + circle(37.6, -45.6, 0.9, C.nose, { sw: 0 })
    + [-1, 0, 1].map(k => line(36, -43.6 + k * 0.6, 41, -44 + k * 1.6, { sw: 0.4 })).join('') + stroke('M-46 -23Q-44 -21 -44 -19', 0.8);
}
function seaLion(o = {}) {
  const col = o.color || '#6b5240', pose = o.pose === 'walk' ? 'walk' : 'stand';
  const body = smooth([[-44, -3], [-34, -9], [-18, -15], [-2, -22], [8, -34], [12, -48], [16, -58], [22, -64], [30, -64.5], [37, -61.5], [41, -58.5, 1], [35, -56], [28, -53], [24, -44], [22, -30], [18, -14], [12, -4], [-10, -2], [-30, -1]]);
  const fl = pose === 'walk' ? [[14, -24], [24, -12], [32, -1]] : [[14, -24], [19, -10], [24, -1]];
  const front = limb(fl, [8, 5.5, 4]);
  const toe = smooth([add(fl[2], [-3, -2]), add(fl[2], [8, -1.5]), add(fl[2], [9, 1, 1]), add(fl[2], [-3, 1, 1])]);
  const hind = smooth([[-38, -3], [-50, -6, 1], [-52, -1], [-46, 0, 1], [-34, 0]]);
  track([[-52, 0], [41, -64.5]]);
  return part(limb([[10, -24], [12, -10], [16, -1]], [6, 4.5, 3.5]), dark(col, 0.25)) + merged([[hind, dark(col, 0.1)], [body, col], [front, col], [toe, col]])
    + clip(body, path(smooth([[22, -64], [30, -64], [36, -60], [30, -54], [26, -40], [20, -16], [12, -6], [10, -24]]), light(col, 0.15), { sw: 0 }))
    + stroke('M14 -26Q22 -18 20 -6', 1) + eye(29.5, -60, 1.5) + circle(40, -59, 1, C.nose, { sw: 0 }) + part(smooth([[21, -62], [19, -64.5, 1], [22.5, -63]]), dark(col, 0.2), { sw: 0.8 })
    + [-1, 0, 1].map(k => line(37, -57 + k * 0.7, 43, -57 + k * 1.8, { sw: 0.4 })).join('') + stroke('M35 -56.5Q37 -55.4 40 -57', 0.8);
}
function walrus(o = {}) {
  const col = o.color || '#b98a72';
  const body = smooth([[-55, -2], [-60, -12], [-50, -26], [-25, -40], [5, -52], [24, -55], [36, -50], [42, -40], [40, -24], [30, -10], [10, -2]]);
  const hind = smooth([[-52, -6], [-66, -12, 1], [-68, -4], [-62, 0, 1], [-48, 0]]);
  const front = smooth([[14, -14], [26, -4], [36, -1, 1], [22, 0, 1], [6, -2]]);
  const r = rng(4);
  let folds = '';
  for (let i = 0; i < 6; i++) { const x = -40 + i * 10; folds += stroke(`M${x} ${-30 + i * -2.4}q3 8 0 ${16 + i}`, 0.8); }
  track([[-68, 0], [44, -55]]);
  return merged([[hind, dark(col, 0.12)], [body, col], [front, dark(col, 0.08)]]) + folds
    + path(smooth([[20, -44], [36, -44], [44, -38], [42, -32], [30, -30], [20, -34]]), light(col, 0.25), { sw: 1.1 })
    + Array.from({ length: 12 }, (_, i) => circle(26 + (i % 6) * 3, -40 + Math.floor(i / 6) * 4, 0.45, INK, { sw: 0 })).join('')
    + [26, 33].map(x => path(smooth([[x - 1.8, -32], [x + 1.6, -32], [x + 1, -10, 1], [x - 0.6, -10.5, 1]]), C.white, { sw: 1 })).join('')
    + eye(28, -48, 1.3) + circle(41, -44, 0.9, C.nose, { sw: 0 });
}
function sloth(o = {}) {
  const col = o.color || '#9b8a72', bark = '#7a5234';
  const trunk = smooth([[30, 0, 1], [30, -60], [34, -64], [38, -60], [38, 0, 1]]);
  const branch = limb([[-40, -58], [0, -60], [34, -62]], [5, 4.5, 4.5]);
  // the sloth, drawn in its own frame with the branch at y = 0, then enlarged
  const body = () => {
    const bp = [[-16, 20], [-8, 14], [8, 15], [15, 20], [12, 27], [-2, 30], [-14, 27]];
    const arms = [[[-12, 20], [-16, 10], [-18, 1]], [[-6, 18], [-8, 8], [-10, 1]], [[8, 18], [10, 8], [12, 1]], [[12, 20], [17, 10], [19, 1]]];
    const claw = a => stroke(`M${f(a[2][0] - 2)} ${f(a[2][1] + 1.5)}q2 -4.5 4.5 0`, 1);
    let s = arms.slice(0, 2).map(a => part(limb(a, [3.8, 3.2, 2.6]), dark(col, 0.2)) + claw(a)).join('');
    s += merged([[smooth(bp) + fluffD(bp, 1.6, 2), col], ...arms.slice(2).map(a => [limb(a, [4.2, 3.5, 2.8]), col]), [circ([18, 28], 6.2), light(col, 0.1)]]);
    s += arms.slice(2).map(claw).join('');
    s += path(smooth([[14, 24], [24, 24], [25, 30], [18, 33], [12, 30]]), '#efe6d2', { sw: 0 }) + band('M14.6 26.4L19 28.4M21 28.4L25.2 26.6', '#3a2c22', 1.5)
      + eye(17.2, 27.4, 0.8) + eye(22.6, 27.4, 0.8) + circle(20, 30, 0.9, C.nose, { sw: 0 }) + stroke('M18 31.6Q20 33 22 31.6', 0.7);
    return s;
  };
  track([[-42, 0], [40, -64]]);
  return part(trunk, bark) + stroke('M33 -10L33 -24M35 -36L35 -48', 0.8) + part(branch, bark) + scaled(-4, -60, 1.45, body);
}
const ENTRIES = {};
for (const [k, [label, spec, size]] of Object.entries(DOGS)) ENTRIES[k] = entry('dog', label, dog(spec), size);
for (const [k, [label, spec, size]] of Object.entries(CATS)) ENTRIES[k] = entry('cat', label, cat(spec), size);
for (const [k, [label, spec, size, by]] of Object.entries(RODENTS)) ENTRIES[k] = entry('rodent', label, rod(spec), size, by);
for (const [k, [label, spec, size, by]] of Object.entries(WILD)) ENTRIES[k] = entry('wildlife', label, wild(spec), size, by);
for (const [k, [label, spec, size, by]] of Object.entries(FARM)) ENTRIES[k] = entry('farm', label, horse(spec), size, by);
for (const [k, v] of Object.entries(ZOO)) if (v) { const [label, spec, size, by] = v; ENTRIES[k] = entry('zoo', label, { ...wildBase, ...spec, neck: { ...wildBase.neck, ...spec.neck }, head: { ...HEAD, ear: 'round', ...spec.head }, tail: { ...wildBase.tail, ...spec.tail } }, size, by); }
ENTRIES.bat = { ...entry('wildlife', 'Bat', bat, 18, 'w'), poses: ['fly', 'hang'], fly: true };
ENTRIES['sea-lion'] = { ...entry('zoo', 'Sea lion', seaLion, 70), poses: ['stand', 'walk'] };
ENTRIES.walrus = { ...entry('zoo', 'Walrus', walrus, 75), poses: ['lie'] };
ENTRIES.sloth = { ...entry('zoo', 'Sloth on a branch', sloth, 60), poses: ['hang'] };
ENTRIES['harbor-seal'] = { ...entry('wildlife', 'Harbor seal on a rock', harborSeal, 100, 'w'), poses: ['lie'] };

export default ENTRIES;
