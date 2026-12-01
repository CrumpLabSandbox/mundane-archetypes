// animals/birds.js — birds, fish, sea life, reptiles, amphibians, insects and other small things.
// See dev/STUDIO.md §4. Each entry: { family, w, h, fly?, label, draw(o) }, facing right, feet
// (or belly, for fish, sea life and snakes) at (0,0), y up negative, in the shared units
// (a standing adult is 100 tall). Every animal is built in its own "canonical" frame by a
// parametric family drawer (bird, fish, insect, …) and then scaled to its true size, so the
// ink line stays even. Silhouettes are drawn as a union (one outline around body, neck, head,
// tail and legs), then plumage patches clipped to it, then wings, beaks and eyes on top.
import { INK, circle, scaled, mix, sw } from '../ink.js';

// ---- geometry -----------------------------------------------------------
const f2 = n => Math.round(n * 100) / 100;
const D2R = Math.PI / 180;
let BB = null; // bounding box recorder used to measure each animal once
const track = pts => { if (BB) for (const [x, y] of pts) { if (x < BB[0]) BB[0] = x; if (y < BB[1]) BB[1] = y; if (x > BB[2]) BB[2] = x; if (y > BB[3]) BB[3] = y; } };
const add2 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const rotv = ([x, y], deg) => { const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R); return [x * c + y * s, -x * s + y * c]; };
// a frame: origin o, rotated deg counter-clockwise on screen, axes scaled by sx, sy
const frame = (o, deg = 0, sx = 1, sy = 1) => p => { const q = add2(o, rotv([p[0] * sx, p[1] * sy], deg)); return p[2] ? [q[0], q[1], 1] : q; };
const dirv = deg => [Math.cos(deg * D2R), Math.sin(deg * D2R)]; // deg measured clockwise (y down)

// Smooth path through points (Catmull-Rom). A point [x, y, 1] is a sharp corner.
function sp(pts, closed = true, k = 1) {
  track(pts);
  const n = pts.length, Q = i => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f2(pts[0][0])} ${f2(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
    const t1 = p1[2] ? 0 : k / 6, t2 = p2[2] ? 0 : k / 6;
    d += `C${f2(p1[0] + (p2[0] - p0[0]) * t1)} ${f2(p1[1] + (p2[1] - p0[1]) * t1)} ${f2(p2[0] - (p3[0] - p1[0]) * t2)} ${f2(p2[1] - (p3[1] - p1[1]) * t2)} ${f2(p2[0])} ${f2(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}
const pl = (pts, closed = true) => { track(pts); return 'M' + pts.map(p => `${f2(p[0])} ${f2(p[1])}`).join('L') + (closed ? 'Z' : ''); };
function ep(cx, cy, rx, ry, deg = 0) {
  const pts = [];
  for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * Math.PI; pts.push(add2([cx, cy], rotv([rx * Math.cos(t), ry * Math.sin(t)], deg))); }
  return sp(pts);
}
const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return [0, 1].map(i => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3)); };
function sample(pts, per = 5) {
  const n = pts.length, Q = i => pts[Math.max(0, Math.min(n - 1, i))], out = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < per; j++) out.push(cr(Q(i - 1), Q(i), Q(i + 1), Q(i + 2), j / per));
  out.push(pts[n - 1]);
  return out;
}
// A closed outline around a smooth centreline whose full width runs w0 -> w1 (or o.wf(t)).
function tube(pts, w0, w1 = w0, o = {}) {
  const c = sample(pts, o.per || 5), n = c.length, L = [], R = [];
  const W = t => (o.wf ? o.wf(t) : w0 + (w1 - w0) * t) / 2;
  for (let i = 0; i < n; i++) {
    const p = c[Math.max(0, i - 1)], q = c[Math.min(n - 1, i + 1)];
    let dx = q[0] - p[0], dy = q[1] - p[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = W(i / (n - 1));
    L.push([c[i][0] + dy * w, c[i][1] - dx * w]); R.push([c[i][0] - dy * w, c[i][1] + dx * w]);
  }
  const dir = (i, j) => { const dx = c[j][0] - c[i][0], dy = c[j][1] - c[i][1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const e = add2(c[n - 1], dir(n - 2, n - 1), W(1) * (o.capEnd ?? 0.9)), s = add2(c[0], dir(1, 0), W(0) * (o.capStart ?? 0.9));
  return sp([...L, [...e, o.sharp ? 1 : 0], ...R.reverse(), s]);
}

// ---- ink ----------------------------------------------------------------
const OW = 1.5, IW = 0.9; // outer silhouette and inner detail weights
const fillp = (d, f, op) => `<path d="${d}" fill="${f}"${op != null ? ` opacity="${op}"` : ''}/>`;
const strk = (d, w = IW, c = INK, op) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw(w)}" stroke-linecap="round" stroke-linejoin="round"${op != null ? ` opacity="${op}"` : ''}/>`;
const shp = (d, f, w = IW) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${sw(w)}" stroke-linejoin="round" stroke-linecap="round"/>`;
// One outline around the union of parts [[d, fill], ...], then the fills in order.
function sil(parts, ow = OW) {
  parts = parts.filter(Boolean);
  return parts.map(([d]) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${sw(ow * 2)}" stroke-linejoin="round"/>`).join('') + parts.map(([d, f]) => fillp(d, f)).join('');
}
let CID = 0;
const clip = (ds, inner) => {
  if (!inner) return '';
  const id = 'anb' + (++CID).toString(36);
  return `<clipPath id="${id}">${[].concat(ds).filter(Boolean).map(d => `<path d="${d}"/>`).join('')}</clipPath><g clip-path="url(#${id})">${inner}</g>`;
};
const W_ = '#fbf7ea';
// An eye that reads at small size: dark pupil (or iris + pupil), optional ring, a catchlight.
const eye = (x, y, r, o = {}) => (o.ring ? circle(x, y, r + (o.rw ?? r * 0.55), o.ring, { sw: 0.5 }) : '')
  + (o.iris ? circle(x, y, r, o.iris, { sw: 0.55 }) + circle(x, y, r * (o.pupil ?? 0.55), INK, { sw: 0 }) : circle(x, y, r, INK, { sw: 0 }))
  + circle(x + r * 0.32, y - r * 0.34, r * 0.3, '#fff', { sw: 0 });
const dots = (pts, r, f, op) => pts.map(([x, y]) => `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${f}"${op != null ? ` opacity="${op}"` : ''}/>`).join('');

// ---- registry -----------------------------------------------------------
const REG = {};
const r1 = n => Math.round(n * 10) / 10;
// meas: { h } scales so the canonical height above y=0 is h; { len } so the canonical width is len; { k } is a fixed scale.
function reg(name, family, label, meas, draw, extra = {}) {
  BB = [1e9, 1e9, -1e9, -1e9];
  try { draw({}); } finally { /* keep BB */ }
  const bb = BB; BB = null;
  // meas.k: an explicit scale (insects are sized by body length, not antennae or legs)
  const k = meas.k || (meas.h ? meas.h / Math.max(0.01, Math.max(bb[3], 0) - bb[1]) : meas.len / (bb[2] - bb[0]));
  REG[name] = { family, label, w: r1((bb[2] - bb[0]) * k), h: r1((Math.max(bb[3], 0) - bb[1]) * k), ...extra, draw: (o = {}) => scaled(0, 0, k, () => draw(o)) };
}

// =========================================================================
// BIRDS — one parametric drawer. Canonical songbird: body half-length a=7, half-depth b=4.6.
// =========================================================================
const BIRD = {
  a: 7, b: 4.6, taper: 0.32, breast: 0.08, tilt: 22, leg: 3.6, legW: 0.85, legC: '#6b5a4a', stance: 1.1, knee: 0, toe: 2.2, web: false,
  hr: 3.3, sa: -48, headAt: [1.6, -2.2], eyeAt: [0.3, -0.18], hTilt: 0,
  beak: { t: 'cone', l: 2.6, d: 1.9, a: 8, c: '#4a443e' },
  tail: { l: 6, w0: 2, w1: 2.4, a: 28, t: 'wedge' }, wing: { tip: 2 }, span: 1, wt: 'round', flyTilt: 4,
  poses: ['stand', 'walk', 'perch', 'fly'],
};

function bodyPts(a, b, taper, breast) {
  const pts = [];
  for (let i = 0; i < 20; i++) {
    const t = i / 20 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
    let y = b * s;
    if (c < 0) y *= 1 - taper * Math.pow(-c, 1.6); else if (s > 0) y *= 1 + breast * c;
    pts.push([a * c, y]);
  }
  return pts;
}

function beakSvg(G) {
  const S = G.S, k = S.beak, l = k.l, d = k.d, c = G.C.beak || k.c;
  const bd = (k.a ?? 8) - (S.hTilt || 0) + (G.beakTurn || 0);
  const base = G.H(Math.cos(bd * D2R) * (k.at ?? 0.82), Math.sin(bd * D2R) * (k.at ?? 0.82));
  const F = frame(base, -bd);
  const m = pts => pts.map(F);
  let s = '';
  const t = k.t;
  if (t === 'hook' || t === 'parrot') {
    const big = t === 'parrot';
    if (big) s += shp(sp(m([[-0.3, d * 0.15, 1], [l * 0.55, d * 0.3], [l * 0.55, d * 0.85], [-0.2, d * 0.7, 1]])), G.C.beak2 || c);
    s += shp(sp(m(big
      ? [[-0.3, -d * 0.55, 1], [l * 0.45, -d * 0.78], [l * 0.95, -d * 0.35], [l * 1.02, d * 0.35], [l * 0.78, d * 0.98, 1], [l * 0.72, d * 0.4], [l * 0.35, d * 0.22], [-0.3, d * 0.25, 1]]
      : [[-0.4, -d / 2, 1], [l * 0.35, -d * 0.62], [l * 0.82, -d * 0.35], [l * 1.0, d * 0.2], [l * 0.88, d * 0.78, 1], [l * 0.72, d * 0.22], [l * 0.3, d * 0.42], [-0.4, d / 2, 1]])), c);
    if (k.cere) s += shp(sp(m([[-0.4, -d / 2, 1], [l * 0.28, -d * 0.6], [l * 0.3, d * 0.05], [-0.4, d * 0.15, 1]])), k.cere);
    if (!big) s += strk(sp(m([[-0.2, d * 0.18], [l * 0.45, d * 0.2], [l * 0.7, d * 0.2]]), false), 0.6);
  } else if (t === 'flat') {
    s += shp(sp(m([[-0.4, -d * 0.48, 1], [l * 0.3, -d * 0.4], [l * 0.85, -d * 0.36], [l * 1.02, -d * 0.05], [l * 0.95, d * 0.3], [l * 0.5, d * 0.4], [-0.4, d * 0.55, 1]])), c);
    s += strk(sp(m([[-0.2, d * 0.18], [l * 0.5, d * 0.16], [l * 0.95, d * 0.12]]), false), 0.6);
    s += fillp(ep(...F([l * 0.9, -d * 0.18]), l * 0.09, d * 0.17, -bd), k.nail || mix(c, INK, 0.5));
    s += fillp(ep(...F([l * 0.2, -d * 0.18]), l * 0.06, d * 0.07, -bd), INK); // nostril
  } else if (t === 'pouch') {
    s += shp(sp(m([[-0.2, d * 0.3, 1], [l * 0.25, d * 1.9], [l * 0.62, d * 1.6], [l * 0.92, d * 0.4, 1]])), k.pouch);
    s += shp(sp(m([[-0.4, -d * 0.5, 1], [l * 0.5, -d * 0.4], [l * 0.95, -d * 0.35], [l * 1.04, d * 0.15], [l * 0.97, d * 0.42, 1], [l * 0.9, d * 0.12], [l * 0.5, d * 0.32], [-0.4, d * 0.4, 1]])), c);
  } else if (t === 'bent') {
    const pts = m([[-0.4, -d * 0.5, 1], [l * 0.45, -d * 0.48], [l * 0.72, d * 0.15], [l * 0.92, d * 1.25, 1], [l * 0.66, d * 0.95], [l * 0.45, d * 0.55], [-0.4, d * 0.5, 1]]);
    s += shp(sp(pts), c);
    s += clip(sp(pts), fillp(pl(m([[l * 0.62, -d * 2], [l * 2, -d * 2], [l * 2, d * 3], [l * 0.55, d * 3]])), INK));
    s += strk(sp(pts), IW);
  } else {
    // cone | thin | dagger | needle | chick
    const u = t === 'cone' ? 0.3 : t === 'chick' ? 0.42 : 0.24;
    const pts = m([[-0.4, -d / 2, 1], [l * 0.45, -d * u], [l, d * (t === 'chick' ? 0.15 : 0.04), 1], [l * 0.45, d * 0.3], [-0.4, d / 2, 1]]);
    s += shp(sp(pts), c);
    if (k.tip) s += clip(sp(pts), fillp(pl(m([[l * 0.62, -d * 2], [l * 2, -d * 2], [l * 2, d * 2], [l * 0.62, d * 2]])), k.tip));
    if (k.tip) s += strk(sp(pts), IW);
    if (k.spot) s += fillp(ep(...F([l * 0.72, d * 0.22]), l * 0.08, d * 0.2, -bd), k.spot);
    if (l > 3 * d || t === 'cone') s += strk(pl(m([[-0.1, d * 0.06], [l * 0.82, d * 0.06]]), false), 0.55);
  }
  return s;
}

function drawBird(S, o = {}) {
  const pose = S.poses.includes(o.pose) ? o.pose : 'stand';
  const C = S.col(o.color || S.main);
  const fly = pose === 'fly', perch = pose === 'perch', swim = pose === 'swim', walk = pose === 'walk';
  const a = S.a, b = S.b;
  const tilt = fly ? S.flyTilt : perch ? S.tilt + (S.perchTilt ?? 14) : swim ? (S.swimTilt ?? 4) : S.tilt;
  const leg = perch ? S.leg * (S.perchLeg ?? 0.3) : S.leg;
  const ext = Math.sqrt((a * Math.sin(tilt * D2R)) ** 2 + (b * Math.cos(tilt * D2R)) ** 2);
  const cy = swim ? -ext * (S.float ?? 0.5) : fly ? -(S.leg + ext * 1.2) : -leg - ext * 0.9;
  const Bf = frame([S.cx ?? 0, cy], tilt);
  const Bd = (x, y, c) => Bf([x * a, y * b, c]);
  const bodyD = sp(bodyPts(a, b, S.taper, S.breast).map(Bf));
  const sh = Bd(Math.cos(S.sa * D2R), Math.sin(S.sa * D2R));
  // head and neck
  const nk = (fly && S.flyNeck) || (perch && S.perchNeck) || (swim && S.swimNeck) || S.neck;
  let neckD = null, hc;
  if (nk) {
    const pts = [Bd(0.3, -0.1), sh, ...nk.map(p => add2(sh, p))];
    hc = pts[pts.length - 1];
    neckD = tube(pts, S.neckW[0], S.neckW[1], { capEnd: 0.3 });
  } else hc = add2(sh, fly ? (S.flyHead || [S.hr * 1.0, -S.hr * 0.25]) : S.headAt);
  const hr = S.hr, hry = S.hry ?? hr, hT = S.hTilt || 0;
  const Hf = frame(hc, hT);
  const H = (x, y, c) => Hf([x * hr, y * hry, c]);
  const headD = ep(hc[0], hc[1], hr, hry, hT);
  // tail
  const ta = fly ? (S.tail.fa ?? 4) : perch ? S.tail.a + (S.tail.pa ?? 18) : swim ? (S.tail.sa ?? -12) : S.tail.a;
  const troot = Bd(-0.8, -0.05), td = [-Math.cos(ta * D2R), Math.sin(ta * D2R)], tn = [-td[1], td[0]];
  const T = (u, v, c) => { const p = add2(add2(troot, td, u * S.tail.l), tn, v); return c ? [p[0], p[1], 1] : p; };
  const { w0, w1 } = S.tail, tl = fly && S.tail.spread ? w1 * S.tail.spread : w1;
  const tailPts = {
    wedge: [T(-0.1, w0), T(1, tl, 1), T(1, -tl, 1), T(-0.1, -w0)],
    round: [T(-0.1, w0), T(0.85, tl), T(1.05, 0), T(0.85, -tl), T(-0.1, -w0)],
    fork: [T(-0.1, w0), T(1, tl, 1), T(0.78, 0, 1), T(1, -tl, 1), T(-0.1, -w0)],
    point: [T(-0.1, w0), T(0.55, tl), T(1, 0, 1), T(0.55, -tl), T(-0.1, -w0)],
  }[S.tail.t];
  const tailD = sp(tailPts);
  const G = { S, C, pose, a, b, Bf, Bd, H, hc, hr, hry, sh, cy, ext, tilt, T, tailD, bodyD, headD, neckD };
  G.bel = (x, y, rx, ry, f, rot = 0) => fillp(ep(...Bd(x, y), rx * a, ry * b, tilt + rot), f);
  G.hel = (x, y, rx, ry, f, rot = 0) => fillp(ep(...H(x, y), rx * hr, ry * hry, hT + rot), f);
  G.bp = (pts, f, ow) => (ow ? shp : fillp)(sp(pts.map(p => Bd(...p))), f, ow);
  G.hp = (pts, f, ow) => (ow ? shp : fillp)(sp(pts.map(p => H(...p))), f, ow);
  // legs
  const legC = C.leg || S.legC, far = mix(legC, INK, 0.3);
  const legParts = (fx, col, back) => {
    if (fly || swim) return [];
    const top = [fx - 0.2 + (back ? -0.4 : 0), cy + ext * 0.45];
    const lean = walk ? (back ? -1 : 1) * leg * 0.35 : 0;
    const foot = [fx + lean, 0];
    const pts = S.knee ? [top, [foot[0] - S.knee + lean * 0.3, -leg * (S.kneeH ?? 0.55)], [foot[0], -0.35]] : [top, [foot[0], -0.35]];
    if (S.oneLeg && !back && !walk && !perch) { // flamingo: near leg tucked up
      const k2 = [foot[0] - S.knee * 0.9, -leg * 0.6];
      return [[tube([top, k2, [foot[0] + leg * 0.12, -leg * 0.72]], S.legW, S.legW * 0.9), col]];
    }
    const out = [[tube(pts, S.legW * 1.1, S.legW), col]];
    const t = S.toe, tw = S.legW * 0.75;
    if (perch) {
      out.push([tube([[foot[0] - t * 0.45, 0.7], [foot[0] - t * 0.25, -0.05], [foot[0], -0.3], [foot[0] + t * 0.5, -0.1], [foot[0] + t * 0.68, 0.7]], tw), col]);
    } else {
      if (S.web) out.push([pl([[foot[0] - t * 0.1, -0.4], [foot[0] + t * 1.15, 0], [foot[0] - t * 0.25, 0]]), col]);
      out.push([tube([[foot[0] - t * 0.42, -0.05], [foot[0], -0.3], [foot[0] + t, -0.05]], tw), col]);
    }
    if (S.thigh) out.push([ep(top[0] + 0.2, top[1] + S.thigh * 0.15, S.thigh * 0.62, S.thigh, tilt - 75), C.thigh || C.belly || C.body]);
    return out;
  };
  const st = S.stance;
  const trail = fly && S.trail ? [[tube([Bd(-0.2, 0.5), Bd(-0.9, 0.55), add2(Bd(-1, 0.45), [-S.leg * 0.85, 0])], S.legW, S.legW * 0.9), legC]] : [];
  // flight wings
  const wingF = (root, lean, col, prim, isFar) => {
    const Sp = S.span * a * 2.1, Ch = a * (S.chord ?? 0.95);
    const U = [-Math.sin(lean * D2R), -Math.cos(lean * D2R)], V = [-Math.cos(lean * D2R), Math.sin(lean * D2R)];
    const Wp = (u, v, c) => { const p = add2(add2(root, U, u * Sp), V, v * Ch); return c ? [p[0], p[1], 1] : p; };
    let pts;
    if (S.wt === 'point') pts = [Wp(0, 0), Wp(0.45, -0.14), Wp(1.0, 0.55, 1), Wp(0.65, 0.7), Wp(0.35, 0.86), Wp(0, 0.95)];
    else if (S.wt === 'finger') pts = [Wp(0, 0), Wp(0.45, -0.12), Wp(0.82, -0.04), Wp(1.0, 0.08, 1), Wp(0.88, 0.2, 1), Wp(1.0, 0.28, 1), Wp(0.87, 0.38, 1), Wp(0.96, 0.47, 1), Wp(0.82, 0.55, 1), Wp(0.86, 0.66, 1), Wp(0.62, 0.82), Wp(0.3, 0.95), Wp(0, 0.95)];
    else pts = [Wp(0, 0), Wp(0.45, -0.12), Wp(0.85, 0.0), Wp(1.0, 0.25), Wp(0.95, 0.5), Wp(0.75, 0.68), Wp(0.45, 0.82), Wp(0.15, 0.95), Wp(0, 0.95)];
    const d = sp(pts);
    let s = sil([[d, col]]);
    let inner = prim ? fillp(pl([Wp(0.56, -1), Wp(2, -1), Wp(2, 2), Wp(0.56, 2)]), prim) : '';
    if (S.flyMarks) inner += S.flyMarks(Wp, G) || '';
    if (!isFar) for (let i = 0; i < 5; i++) { const u = 0.15 + i * 0.17; inner += strk(pl([Wp(u, 0.45 + i * 0.02), Wp(u + 0.03 + i * 0.03, 0.95)], false), 0.55, INK, 0.7); }
    s += clip(d, inner) + (inner ? strk(d, OW * 0.9) : '');
    s += isFar ? '' : strk(sp([Wp(0.02, 0.32), Wp(0.4, 0.28), Wp(0.75, 0.3)], false), 0.6, INK, 0.7);
    return s;
  };
  // ---- paint ----
  let s = '';
  if (S.under) s += S.under(G) || '';
  if (fly) s += wingF(Bd(0.15, -0.8), S.wt === 'point' ? 58 : 50, mix(C.wing || C.body, INK, 0.28), C.prim ? mix(C.prim, INK, 0.28) : null, true);
  s += sil(legParts(-st * 0.6, far, true));
  const main = [[tailD, C.tail || C.wing || C.body], ...trail, ...legParts(st * 0.6, legC, false)];
  if (S.silBack) main.push(...S.silBack(G));
  main.push([bodyD, C.body]);
  if (neckD) main.push([neckD, C.neck || C.head || C.body]);
  main.push([headD, C.head || C.body]);
  if (S.silFront) main.push(...S.silFront(G));
  s += sil(main);
  // tail marks
  if (S.tailMarks) s += clip(tailD, S.tailMarks(G));
  // plumage patches clipped to body + neck + head
  let pat = '';
  if (C.belly) pat += G.bel(0.05, 0.78, 1.05, 0.68, C.belly);
  if (C.breast) pat += G.bel(0.62, 0.22, 0.62, 0.95, C.breast);
  if (C.head && neckD && !S.neck2) pat += fillp(neckD, C.neck || C.head);
  if (C.head) pat += fillp(headD, C.head);
  if (S.marks) pat += S.marks(G) || '';
  s += clip([bodyD, neckD, headD], pat);
  // folded wing
  if (!fly && S.wing) {
    const tipx = -1 - (S.wing.tip ?? 2) / a, ty = S.wing.ty ?? -0.12, top = S.wing.top ?? 0;
    const wp = [[0.5, -0.5 + top], [0.15, -0.92 + top], [-0.45, -0.85 + top], [tipx, ty, 1], [-0.55, 0.32], [0.05, 0.45], [0.48, 0.1]].map(p => Bd(...p));
    const wd = sp(wp);
    let inner = '';
    if (C.prim) inner += fillp(sp([[-0.62, -1.2], [-0.85, -1.0], [tipx - 0.3, ty - 0.4], [tipx - 0.3, ty + 0.6], [-0.95, 0.6], [-0.7, 0.6]].map(p => Bd(...p))), C.prim);
    if (S.wingMarks) inner += S.wingMarks(G) || '';
    s += shp(wd, C.wing || C.body, IW) + clip(wd, inner) + (inner ? strk(wd, IW) : '');
    s += strk(sp([[-0.25, -0.55], [-0.6, -0.4], [tipx * 0.92, ty - 0.02]].map(p => Bd(...p)), false), 0.55, INK, 0.75);
    s += strk(sp([[-0.3, -0.05], [-0.65, 0.02], [tipx * 0.9, ty + 0.06]].map(p => Bd(...p)), false), 0.55, INK, 0.75);
    if (!S.noCoverts) s += strk(sp([[0.4, -0.55], [0.1, -0.15], [0.3, 0.2]].map(p => Bd(...p)), false), 0.55, INK, 0.6);
  }
  if (fly) s += wingF(Bd(0.35, -0.75), S.wt === 'point' ? 34 : 26, C.wing || C.body, C.prim, false);
  if (S.over) s += S.over(G) || '';
  // beak and eye
  s += beakSvg(G);
  const ex = H(S.eyeAt[0], S.eyeAt[1]);
  s += eye(ex[0], ex[1], S.eyeR ?? hr * 0.2, { iris: C.eye, ring: C.ring, pupil: S.pupil });
  if (S.top) s += S.top(G) || '';
  if (swim) {
    s = clip('M-400 -600H400V0H-400Z', s);
    s += strk(pl([[-a * 1.6, 0], [-a * 1.05, 0]], false), 0.8) + strk(pl([[a * 0.9, 0], [a * 1.5, 0]], false), 0.8);
  }
  return s;
}

const BIRDS = [];
function B(name, label, H, spec) {
  const S = { ...BIRD, ...spec, beak: { ...BIRD.beak, ...spec.beak }, tail: { ...BIRD.tail, ...spec.tail }, wing: spec.wing === false ? false : { ...BIRD.wing, ...spec.wing } };
  if (spec.swim) S.poses = [...S.poses.filter(p => p !== 'perch'), 'swim'];
  if (spec.flightless) S.poses = S.poses.filter(p => p !== 'fly' && p !== 'perch');
  reg(name, 'bird', label, { h: H }, o => drawBird(S, o), { fly: !spec.flightless });
}

// --- palette shortcuts ---
const K = { black: '#2a2730', white: '#f6f3ea', grey: '#a8b0b6', dgrey: '#6f747a', brown: '#8a6446', tan: '#c8ab86', rust: '#b5532f', yellow: '#efc63a', orange: '#e2873a', pink: '#d98a88', red: '#c4362c', leg: '#7a6a5a', beak: '#3a3634' };

// ---- city birds ----
const pigeonSpec = (main, light) => ({
  main, a: 7.4, b: 4.9, tilt: 12, taper: 0.36, leg: 2.5, legW: 0.9, legC: '#c8625a', hr: 2.6, sa: -42,
  neck: [[1.4, -3.0]], neckW: [5.4, 3.6], eyeAt: [0.22, -0.2], eyeR: 0.55,
  beak: { t: 'thin', l: 1.7, d: 1.1, a: 14, c: light ? '#d9b7a8' : '#3a3634' },
  tail: { l: 5.5, w0: 2, w1: 2.6, a: 14, t: 'wedge' }, wing: { tip: 2.2 },
  col: m => ({ body: m, head: light ? m : mix(m, '#5d6b78', 0.35), wing: mix(m, '#ffffff', light ? 0 : 0.18), prim: light ? mix(m, '#c9c2b2', 0.4) : mix(m, '#3a3f48', 0.5), tail: m, eye: '#e0782a' }),
  marks: G => light ? '' : G.bel(0.62, -0.62, 0.42, 0.42, '#6f9a7c', 0) + G.bel(0.72, -0.3, 0.3, 0.35, '#8c6a92') + fillp(ep(...lerp(G.sh, G.hc, 0.35), 2.1, 1.8, 0), '#6f9a7c', 0.9),
  wingMarks: G => light ? '' : [-0.05, -0.38].map(x => G.bp([[x + 0.05, -0.8], [x + 0.13, -0.8], [x - 0.02, 0.4], [x - 0.12, 0.4]], '#2f3239')).join(''),
  tailMarks: G => light ? '' : fillp(pl([G.T(0.78, -5), G.T(1.3, -5), G.T(1.3, 5), G.T(0.78, 5)]), '#33363c'),
  over: G => fillp(ep(...G.H(0.95, -0.08), 0.55, 0.38, -10), light ? '#efe6df' : '#e9e4da'),
});
B('pigeon', 'Rock pigeon', 12, pigeonSpec('#8e97a2'));
B('white-pigeon', 'White pigeon', 12, pigeonSpec('#f1eee6', true));

B('house-sparrow', 'House sparrow', 8, {
  main: '#9c7148', a: 6.6, b: 4.6, tilt: 20, leg: 2.6, hr: 3.4, headAt: [1.5, -2.0],
  beak: { t: 'cone', l: 2.3, d: 2.1, a: 6, c: '#3a3430' }, tail: { l: 5, a: 26 },
  col: m => ({ body: '#bdb5a6', wing: m, prim: '#5a4232', tail: '#6e5238', leg: '#b48a6a' }),
  marks: G => G.hel(-0.15, -0.55, 1.2, 0.65, '#8d8b86') + G.hp([[0.3, -0.25], [-0.2, -0.05], [-0.95, 0.2], [-1.2, -0.6], [-0.5, -0.5]], '#8a4f2a')
    + G.hp([[-0.6, 0.15], [0.3, 0.2], [0.35, 0.65], [-0.3, 1.0], [-0.9, 0.6]], '#e4ddd0') + G.hp([[0.55, 0.3], [0.95, 0.4], [0.5, 1.3], [0.1, 1.4], [0.1, 0.7]], '#2a2622')
    + G.bel(0.62, -0.02, 0.32, 0.38, '#2a2622'),
  wingMarks: G => G.bp([[-0.05, -0.2], [0.18, -0.2], [0.05, 0.05], [-0.15, 0.05]], '#efe8da') + [-0.25, -0.45, -0.65].map(x => G.bp([[x, -0.85], [x + 0.1, -0.85], [x - 0.05, 0.3], [x - 0.13, 0.3]], '#4a3324')).join(''),
});

B('european-starling', 'European starling', 9, {
  main: '#2e2b35', a: 7, b: 4.6, tilt: 14, leg: 3, legC: '#c98a7a', hr: 2.9, headAt: [1.9, -2.2],
  beak: { t: 'thin', l: 3.4, d: 1.4, a: 4, c: '#e6c23a' }, tail: { l: 3.6, w0: 2, w1: 2, a: 22 }, wing: { tip: 1.4 },
  col: m => ({ body: m, wing: mix(m, '#5a4a3a', 0.35), prim: mix(m, '#000000', 0.2), tail: m }),
  marks: G => G.bel(0.6, -0.4, 0.5, 0.5, '#4e6a5a', 0) + G.bel(0.1, -0.6, 0.6, 0.35, '#5e4a6e')
    + dots([[0.2, 0.3], [-0.1, 0.5], [0.4, 0.55], [-0.4, 0.25], [0.1, 0.75], [0.55, 0.25], [-0.25, 0.7], [0.7, 0.0], [0.3, 0.05]].map(p => G.Bd(...p)), 0.32, '#e9dfc4'),
  wingMarks: G => dots([[-0.1, -0.5], [-0.3, -0.3], [-0.5, -0.5], [-0.2, 0.1], [0.1, -0.2]].map(p => G.Bd(...p)), 0.3, '#c9b08a'),
});

const gull = (o) => ({
  a: 8.2, b: 5, tilt: 8, taper: 0.4, leg: 4.6, legW: 0.9, web: true, toe: 2.4, hr: 2.9, hry: 2.6, sa: -40, neck: [[1.1, -2.6]], neckW: [5, 3.6],
  eyeAt: [0.28, -0.22], eyeR: 0.48, beak: { t: 'thin', l: 3.6, d: 1.5, a: 6 }, tail: { l: 3.6, w0: 2, w1: 2.2, a: 12, t: 'wedge' }, wing: { tip: 4.2, ty: -0.05 },
  wt: 'point', span: 1.35, flyNeck: [[1.8, -1.0]], swim: true, ...o,
});
B('herring-gull', 'Herring gull', 22, gull({
  main: '#a9b3ba', legC: '#e0a39a', beak: { t: 'thin', l: 3.8, d: 1.6, a: 6, c: '#efc63a', spot: '#d0342a' },
  col: m => ({ body: '#f6f3ea', wing: m, prim: '#2a2730', tail: '#f6f3ea', eye: '#f0d36a' }),
  wingMarks: G => dots([[-1.35, -0.12], [-1.15, -0.05]].map(p => G.Bd(...p)), 0.4, '#ffffff') + G.bp([[-0.3, 0.33], [-0.55, 0.3], [-0.5, 0.42], [-0.2, 0.45]], '#ffffff'),
  flyMarks: (Wp) => dots([Wp(0.85, 0.35), Wp(0.92, 0.5)], 0.45, '#ffffff'),
}));

B('laughing-gull', 'Laughing gull', 18, gull({
  main: '#6f7880', legC: '#8a2e2a', a: 7.6, b: 4.4, hr: 2.6, beak: { t: 'thin', l: 3.6, d: 1.4, a: 10, c: '#8a2e2a' }, wing: { tip: 4.6, ty: -0.05 },
  col: m => ({ body: '#f6f3ea', wing: m, prim: '#22201f', head: '#26242a', tail: '#f6f3ea' }),
  top: G => { const e = G.H(0.3, -0.18); return `<path d="M${f2(e[0] - 0.7)} ${f2(e[1] - 0.75)}A0.9 0.9 0 0 1 ${f2(e[0] + 0.7)} ${f2(e[1] - 0.75)}" fill="none" stroke="#fff" stroke-width="${sw(0.7)}"/><path d="M${f2(e[0] - 0.7)} ${f2(e[1] + 0.75)}A0.9 0.9 0 0 0 ${f2(e[0] + 0.7)} ${f2(e[1] + 0.75)}" fill="none" stroke="#fff" stroke-width="${sw(0.7)}"/>`; },
}));

// ---- raptors ----
const raptor = o => ({
  a: 7.2, b: 5.2, tilt: 58, taper: 0.25, leg: 2.6, legW: 1.05, legC: '#e8c24a', toe: 2.4, thigh: 2.2, stance: 1.4, hr: 3.3, sa: -30, headAt: [0.6, -2.4],
  eyeAt: [0.35, -0.2], eyeR: 0.62, beak: { t: 'hook', l: 2.4, d: 2.1, a: 14, c: '#3a3634', cere: '#e8c24a' },
  tail: { l: 7, w0: 2.2, w1: 2.8, a: 72, t: 'round', fa: 2, spread: 1.6 }, wing: { tip: 2.5 }, perchTilt: 6, perchLeg: 0.4,
  wt: 'finger', span: 1.45, chord: 1.05, flyTilt: 2, flyHead: [3.4, 0.3], ...o,
});
B('red-tailed-hawk', 'Red-tailed hawk', 26, raptor({
  main: '#7a5236',
  col: m => ({ body: '#efe4cf', wing: m, prim: mix(m, '#1f1a17', 0.45), head: mix(m, '#a8763e', 0.3), tail: '#c2603a', thigh: '#efe4cf', eye: '#c98a3a' }),
  marks: G => G.bel(0.9, -0.15, 0.55, 0.85, mix('#7a5236', '#ffffff', 0.1)) + dots([[0.05, 0.45], [0.25, 0.55], [-0.1, 0.6], [0.4, 0.35], [-0.25, 0.4], [0.15, 0.75]].map(p => G.Bd(...p)), 0.45, '#6a4430')
    + G.hp([[-0.1, 0.3], [0.65, 0.35], [0.9, 0.9], [0.1, 1.2]], '#f3ead8'),
  wingMarks: G => [[-0.2, -0.5], [-0.5, -0.3], [-0.1, 0.0], [0.15, -0.5], [-0.4, 0.1]].map(([x, y]) => G.bel(x, y, 0.1, 0.12, '#e3d2b4')).join(''),
  tailMarks: G => fillp(pl([G.T(0.9, -5), G.T(1.3, -5), G.T(1.3, 5), G.T(0.9, 5)]), '#2f2722'),
}));
B('peregrine-falcon', 'Peregrine falcon', 22, raptor({
  main: '#5f6b7a', a: 6.8, b: 5, thigh: 2, wt: 'point', span: 1.5, chord: 0.85, tail: { l: 6, w0: 2, w1: 2.2, a: 74, t: 'wedge', fa: 2 }, wing: { tip: 4, ty: 0 },
  beak: { t: 'hook', l: 2, d: 2, a: 14, c: '#4a5262', cere: '#efc63a' },
  col: m => ({ body: '#ece4d4', wing: m, prim: mix(m, '#1f1a17', 0.5), head: '#2f3440', tail: m, thigh: '#ece4d4', ring: '#efc63a' }),
  marks: G => G.hp([[0.1, 0.0], [0.75, 0.25], [0.95, 0.85], [0.2, 1.3], [-0.2, 0.6]], '#f1ebdd') + G.hp([[-0.05, -0.1], [0.32, 0.0], [0.25, 1.0], [-0.1, 1.05]], '#2f3440')
    + [0.2, 0.45, 0.7, -0.05].map(y => G.bp([[0.7, y], [-0.5, y + 0.05], [-0.5, y + 0.12], [0.7, y + 0.08]], '#5f6b7a')).join(''),
  tailMarks: G => [0.3, 0.55, 0.8].map(u => fillp(pl([G.T(u, -5), G.T(u + 0.08, -5), G.T(u + 0.08, 5), G.T(u, 5)]), '#3c4552')).join(''),
}));

// ---- garden birds ----
B('american-robin', 'American robin', 11, {
  main: '#6e675f', a: 7.4, b: 4.9, tilt: 26, leg: 4.2, legC: '#6b5a4a', hr: 3.2, headAt: [1.5, -2.3],
  beak: { t: 'thin', l: 3.0, d: 1.5, a: 6, c: '#e3b33a' }, tail: { l: 6.5, w0: 2, w1: 2.4, a: 24 },
  col: m => ({ body: m, breast: '#cf6a35', belly: null, head: '#2e2b2a', wing: mix(m, '#000000', 0.08), prim: mix(m, '#000000', 0.3), tail: '#2e2b2a' }),
  marks: G => G.bel(0.35, 0.3, 0.95, 0.85, '#cf6a35') + G.bel(-0.6, 0.75, 0.3, 0.25, '#f1ebdd') + G.hp([[0.5, 0.45], [0.9, 0.6], [0.4, 1.2], [0.0, 1.0]], '#f1ebdd'),
  top: G => { const e = G.H(0.3, -0.18); return `<path d="M${f2(e[0] - 0.85)} ${f2(e[1] - 0.8)}A1 1 0 0 1 ${f2(e[0] + 0.8)} ${f2(e[1] - 0.8)}" fill="none" stroke="#fff" stroke-width="${sw(0.8)}"/><path d="M${f2(e[0] - 0.85)} ${f2(e[1] + 0.8)}A1 1 0 0 0 ${f2(e[0] + 0.8)} ${f2(e[1] + 0.8)}" fill="none" stroke="#fff" stroke-width="${sw(0.8)}"/>`; },
});

const crest = (G, pts, f) => [[sp(pts.map(p => G.H(...p))), f]];
B('blue-jay', 'Blue jay', 13, {
  main: '#4f7fbf', a: 7.6, b: 4.9, tilt: 22, leg: 4, legC: '#3a3634', hr: 3.4, headAt: [1.4, -2.4],
  beak: { t: 'thin', l: 3.2, d: 1.8, a: 6, c: '#2a2730' }, tail: { l: 8.5, w0: 2, w1: 2.6, a: 26, t: 'round' },
  col: m => ({ body: '#e8e6e0', wing: m, prim: mix(m, '#2d3c58', 0.3), head: m, tail: m }),
  silBack: G => crest(G, [[-0.7, -0.6], [-1.5, -1.75, 1], [-0.1, -1.05], [0.3, -0.7]], '#4f7fbf'),
  marks: G => G.bel(0.1, -0.7, 1.1, 0.55, '#4f7fbf') + G.hp([[0.2, 0.1], [0.95, 0.15], [0.9, 0.85], [0.1, 0.9]], '#efece5')
    + strk(sp([G.H(-0.6, -0.3), G.H(-0.5, 0.6), G.H(0.2, 1.05), G.H(0.85, 0.75)], false), 1.0, '#1f1d22') + G.hp([[0.75, -0.25], [1.05, -0.1], [0.95, 0.15], [0.7, 0.05]], '#1f1d22'),
  wingMarks: G => [-0.15, -0.35, -0.55, -0.75].map(x => G.bp([[x, -0.8], [x + 0.05, -0.8], [x - 0.08, 0.4], [x - 0.13, 0.4]], '#1f1d22')).join('') + G.bp([[0.1, 0.2], [-0.9, 0.12], [-0.9, 0.26], [0.1, 0.34]], '#ffffff'),
  tailMarks: G => [0.3, 0.5, 0.7].map(u => fillp(pl([G.T(u, -5), G.T(u + 0.04, -5), G.T(u + 0.04, 5), G.T(u, 5)]), '#1f1d22')).join('') + fillp(pl([G.T(0.9, -5), G.T(1.2, -5), G.T(1.2, 5), G.T(0.9, 5)]), '#ffffff'),
});

B('northern-cardinal', 'Northern cardinal', 10, {
  main: '#c8322a', a: 7.2, b: 4.8, tilt: 24, leg: 3.4, legC: '#8a5a4a', hr: 3.5, headAt: [1.3, -2.2],
  beak: { t: 'cone', l: 2.7, d: 2.6, a: 6, c: '#ec7a3a' }, tail: { l: 8, w0: 2, w1: 2.5, a: 30, t: 'wedge' },
  col: m => ({ body: m, wing: mix(m, '#5a1a14', 0.25), prim: mix(m, '#3a1a14', 0.45), tail: mix(m, '#5a1a14', 0.2) }),
  silBack: G => crest(G, [[-0.6, -0.5], [-0.75, -1.9, 1], [0.0, -1.2], [0.35, -0.7]], '#c8322a'),
  marks: G => G.hp([[0.25, -0.35], [1.0, -0.25], [1.05, 0.55], [0.5, 0.75], [0.1, 0.15]], '#26221f'),
});

B('mourning-dove', 'Mourning dove', 12, {
  main: '#c2a98c', a: 7.8, b: 4.7, tilt: 10, taper: 0.4, leg: 2.4, legC: '#d07a7a', hr: 2.4, sa: -40, neck: [[1.2, -2.4]], neckW: [4.6, 3.2],
  beak: { t: 'thin', l: 1.8, d: 1.0, a: 12, c: '#2a2730' }, eyeR: 0.5, tail: { l: 9, w0: 1.6, w1: 2.2, a: 14, t: 'point' }, wing: { tip: 2.5 },
  col: m => ({ body: m, head: mix(m, '#d9c6b2', 0.4), wing: mix(m, '#8a8070', 0.35), prim: '#6a645c', tail: mix(m, '#8a8070', 0.4), ring: '#8fb0c6', belly: mix(m, '#e8d8c4', 0.5) }),
  marks: G => G.hel(-0.1, -0.6, 0.9, 0.5, '#a9b0b6') + fillp(ep(...G.H(0.2, 0.55), 0.35, 0.28), '#2a2730'),
  wingMarks: G => [[-0.1, -0.35], [-0.35, -0.15], [-0.15, 0.1], [-0.5, -0.45], [0.1, -0.1]].map(([x, y]) => G.bel(x, y, 0.07, 0.11, '#2a2730')).join(''),
});

B('american-crow', 'American crow', 18, {
  main: '#25242b', a: 7.8, b: 5, tilt: 16, leg: 4.4, legW: 1, legC: '#25242b', hr: 3.4, hry: 3.1, sa: -40, headAt: [2.0, -2.3],
  beak: { t: 'thin', l: 4.0, d: 2.2, a: 8, c: '#1c1b20' }, tail: { l: 6.5, w0: 2.1, w1: 2.6, a: 18, t: 'round' }, wing: { tip: 3 }, wt: 'finger', span: 1.3,
  col: m => ({ body: m, wing: mix(m, '#3a4a6a', 0.18), prim: mix(m, '#000000', 0.2), tail: m }),
  marks: G => strk(sp([G.Bd(0.5, -0.6), G.Bd(0, -0.85), G.Bd(-0.6, -0.7)], false), 0.6, '#5d6b98', 0.8),
});

B('common-grackle', 'Common grackle', 13, {
  main: '#3a2f2a', a: 7.6, b: 4.4, tilt: 18, leg: 4, legC: '#25242b', hr: 2.9, headAt: [2.0, -2.0],
  beak: { t: 'thin', l: 3.8, d: 1.6, a: 8, c: '#1c1b20' }, tail: { l: 9.5, w0: 1.8, w1: 2.6, a: 22, t: 'round' }, wing: { tip: 2 },
  col: m => ({ body: m, head: '#3b3366', neck: '#3b3366', wing: mix(m, '#000000', 0.2), prim: '#1c1b20', tail: '#2a2430', eye: '#efd45a' }),
  marks: G => G.bel(0.7, -0.35, 0.5, 0.55, '#3b3366') + G.hel(-0.2, 0, 0.6, 0.8, '#2f5a6a'),
  tailMarks: G => strk(pl([G.T(0, 0), G.T(1.1, 0)], false), 0.6, INK, 0.6),
});

// ---- water birds ----
B('mallard', 'Mallard', 22, {
  main: '#b9b7ae', a: 9.4, b: 5.4, tilt: 4, taper: 0.3, breast: 0.12, leg: 2.4, legW: 1, legC: '#e8873a', web: true, toe: 2.4, hr: 3.1, hry: 2.8, sa: -45, neck: [[0.8, -2.4]], neckW: [4.8, 3.6], hTilt: 4,
  beak: { t: 'flat', l: 4.0, d: 1.7, a: 10, c: '#e6c23a' }, eyeAt: [0.15, -0.22], eyeR: 0.5, tail: { l: 3, w0: 2.2, w1: 1.4, a: -10, t: 'point', sa: -15 }, wing: { tip: 0.6, ty: -0.25 }, swim: true, span: 1.2, flyNeck: [[2.4, -0.8]], flyTilt: 2,
  col: m => ({ body: m, head: '#2c6a4a', neck: '#2c6a4a', wing: mix(m, '#7a6a5a', 0.4), prim: '#5a5248', tail: '#2a2730' }),
  silFront: G => [[tube([G.T(0.2, 0.5), G.T(0.45, 2.4), G.T(0.25, 2.6), G.T(0.18, 2.1)], 0.6, 0.4), '#2a2730']],
  marks: G => G.bel(0.85, 0.05, 0.42, 0.95, '#7a3f2e') + fillp(tube([G.Bd(0.7, -0.75), G.Bd(0.95, -0.55)], 1.0), '#f6f3ea') + G.bel(-0.92, -0.1, 0.25, 0.7, '#2a2730'),
  wingMarks: G => G.bp([[-0.2, 0.2], [-0.75, 0.15], [-0.75, 0.32], [-0.2, 0.38]], '#3a5fae'),
  over: G => '',
});

B('canada-goose', 'Canada goose', 45, {
  main: '#8c7a66', a: 10, b: 6, tilt: 12, taper: 0.3, breast: 0.1, leg: 4.8, legW: 1.1, legC: '#2a2730', web: true, toe: 2.8, hr: 2.9, hry: 2.6, sa: -42,
  neck: [[1.2, -4], [2.6, -9.5], [3.4, -12.5]], neckW: [5.6, 2.8], hTilt: 4, swimNeck: [[1.4, -4], [2.4, -9], [3.4, -12]],
  beak: { t: 'flat', l: 3.6, d: 1.6, a: 8, c: '#25242b' }, eyeAt: [0.2, -0.15], eyeR: 0.45, tail: { l: 3.2, w0: 2.4, w1: 2.2, a: 0, t: 'round' }, wing: { tip: 1.8, ty: -0.15 }, swim: true,
  span: 1.35, flyNeck: [[2, -1], [5.5, -2], [8.5, -2]], flyTilt: 4,
  col: m => ({ body: m, head: '#26252a', neck: '#26252a', breast: mix(m, '#e8dcc8', 0.55), belly: mix(m, '#e8dcc8', 0.45), wing: mix(m, '#4a3a2a', 0.25), prim: '#3a342e', tail: '#26252a' }),
  marks: G => G.hp([[-0.55, 0.2], [0.15, 0.15], [0.3, 0.75], [-0.1, 1.1], [-0.6, 0.85]], '#f6f3ea') + G.bel(-0.9, 0.35, 0.3, 0.35, '#f6f3ea'),
  wingMarks: G => [-0.1, -0.35, -0.6].map(x => strk(sp([G.Bd(x, -0.9), G.Bd(x - 0.1, -0.2), G.Bd(x - 0.05, 0.3)], false), 0.5, '#e8dcc8', 0.9)).join(''),
});

B('mute-swan', 'Mute swan', 60, {
  main: '#f6f3ea', a: 11, b: 6.2, tilt: 8, taper: 0.25, breast: 0.12, leg: 3.8, legW: 1.2, legC: '#2a2730', web: true, toe: 3, hr: 2.4, hry: 2.1, sa: -40,
  neck: [[0.4, -5], [-0.6, -11], [0.6, -15.5], [2.4, -16.4]], neckW: [5.6, 2.6], hTilt: -14, swimNeck: [[0.6, -5], [-0.4, -11], [0.8, -15], [2.6, -15.6]],
  beak: { t: 'flat', l: 3.8, d: 1.6, a: 24, c: '#e2783a', tip: null }, eyeAt: [0.05, -0.1], eyeR: 0.4, tail: { l: 4, w0: 2.6, w1: 1.6, a: -25, t: 'point', sa: -30 },
  wing: { tip: 0.5, ty: -0.5, top: -0.2 }, swim: true, span: 1.4, flyNeck: [[2.5, -1.4], [7, -2.2], [11, -2]], flyTilt: 2, noCoverts: true,
  col: m => ({ body: m, wing: mix(m, '#ffffff', 0.4), tail: m }),
  over: G => fillp(ep(...G.H(1.05, -0.15), 0.7, 0.6, 0), '#26242a') + fillp(ep(...G.H(0.55, 0.05), 0.8, 0.55, -20), '#26242a'),
  wingMarks: G => [-0.2, -0.5, -0.8].map(x => strk(sp([G.Bd(x + 0.15, -1.0), G.Bd(x, -0.4), G.Bd(x - 0.15, 0.1)], false), 0.5, INK, 0.35)).join(''),
});

const heron = o => ({
  a: 8.4, b: 4.4, tilt: 30, taper: 0.45, leg: 14, legW: 0.9, knee: 0.8, kneeH: 0.55, toe: 3, stance: 1.6, hr: 2.0, hry: 1.7, sa: -50,
  eyeAt: [0.25, -0.2], eyeR: 0.4, tail: { l: 2.5, w0: 2, w1: 1.6, a: 55, t: 'round' }, wing: { tip: 1.5, ty: 0.1 }, perchLeg: 0.5,
  trail: true, flyTilt: 0, span: 1.5, chord: 1.1, ...o,
});
B('great-blue-heron', 'Great blue heron', 70, heron({
  main: '#7c8ea0', legC: '#8a7a5a',
  neck: [[1.4, -3.5], [-0.6, -8], [0.8, -13], [2.0, -14.4]], neckW: [3.4, 2.0], flyNeck: [[2.5, -1.2], [1.0, -2.5], [3.2, -2.8]],
  beak: { t: 'dagger', l: 6.4, d: 1.3, a: 4, c: '#d9a93a' },
  col: m => ({ body: m, neck: '#a8a39a', head: '#f1ece2', wing: m, prim: '#3a4250', tail: m }),
  marks: G => G.hp([[-1.0, -0.6], [0.6, -0.55], [0.7, -0.25], [-0.3, -0.25], [-1.6, 0.1]], '#22252d') + G.bel(0.6, 0.7, 0.4, 0.4, '#3a4250')
    + strk(sp([G.sh, lerp(G.sh, G.hc, 0.5)], false), 0.7, '#3a4250', 0.8),
  silBack: G => [[tube([G.H(-0.6, -0.2), G.H(-2.2, 0.0), G.H(-3.4, 0.6)], 0.5, 0.15, { sharp: true }), '#22252d'],
    [sp([G.Bd(0.55, -0.4), G.Bd(0.45, 0.9), G.Bd(0.2, 1.5, 1), G.Bd(0.75, 0.6)]), '#a8a39a']],
}));
B('great-egret', 'Great egret', 60, heron({
  main: '#f8f6ef', legC: '#2a2730', a: 7.6, b: 4,
  neck: [[1.4, -3.5], [-0.8, -9], [0.6, -14.5], [1.8, -15.6]], neckW: [3, 1.8], flyNeck: [[2.5, -1.2], [1.0, -2.5], [3.2, -2.8]],
  beak: { t: 'dagger', l: 6.2, d: 1.2, a: 4, c: '#e9c23a' },
  col: m => ({ body: m, wing: m, tail: m, eye: '#e9c23a' }),
  silBack: G => [[sp([G.Bd(-0.2, -0.8), G.Bd(-1.3, -0.4), G.Bd(-1.9, 0.6, 1), G.Bd(-1, 0.1)]), '#f8f6ef']],
  wingMarks: G => [-0.2, -0.5].map(x => strk(sp([G.Bd(x + 0.1, -0.9), G.Bd(x - 0.1, 0.1)], false), 0.5, INK, 0.3)).join(''),
}));
B('black-crowned-night-heron', 'Black-crowned night heron', 28, heron({
  main: '#a9adb0', a: 8, b: 5.2, tilt: 24, taper: 0.4, leg: 5, knee: 0.4, legW: 1.1, legC: '#d9c24a', hr: 2.9, hry: 2.6, sa: -45,
  neck: [[0.8, -2.2]], neckW: [5.6, 4.4], flyNeck: [[2.2, -0.6]], beak: { t: 'dagger', l: 3.8, d: 1.7, a: 6, c: '#26242a' }, eyeR: 0.6,
  col: m => ({ body: '#ecebe6', wing: m, prim: mix(m, '#4a4e55', 0.4), tail: m, eye: '#c22a2a' }),
  marks: G => G.bel(0.1, -0.7, 1.2, 0.55, '#26303a') + G.hel(-0.1, -0.55, 1.15, 0.6, '#26303a'),
  silBack: G => [[tube([G.H(-0.5, -0.4), G.H(-1.8, 0.2), G.H(-2.8, 1.2)], 0.4, 0.15, { sharp: true }), '#f6f3ea']],
}));
B('double-crested-cormorant', 'Double-crested cormorant', 40, {
  main: '#2a2a2e', a: 8.6, b: 4.4, tilt: 55, taper: 0.35, leg: 2.6, legW: 1.2, legC: '#26242a', web: true, toe: 3, stance: 1.6, hr: 2.4, hry: 2.1, sa: -35,
  neck: [[1.2, -2.6], [0.6, -5.8], [1.4, -7.2]], neckW: [4, 2.6], hTilt: 8, eyeR: 0.45,
  beak: { t: 'hook', l: 3.8, d: 1.2, a: 6, c: '#4a443e' }, tail: { l: 5.5, w0: 1.6, w1: 2.2, a: 80, t: 'round', sa: -10 }, wing: { tip: 1, ty: 0 }, swim: true, swimTilt: 10,
  swimNeck: [[1.6, -3], [1.6, -6], [2.6, -7]], flyNeck: [[2.8, -0.8], [5.5, -1.2]], span: 1.35,
  col: m => ({ body: m, wing: '#4a4236', prim: '#2a2622', tail: m, eye: '#3fa8a0' }),
  over: G => fillp(sp([G.H(0.35, 0.3), G.H(1.4, 0.4), G.H(0.5, 1.1), G.H(-0.1, 0.8)]), '#e0873a'),
  wingMarks: G => [[-0.1, -0.5], [-0.4, -0.3], [-0.2, 0], [-0.6, -0.6], [0.1, -0.2]].map(([x, y]) => strk(sp([G.Bd(x, y), G.Bd(x - 0.12, y + 0.08), G.Bd(x, y + 0.16)], false), 0.5, '#1c1a18')).join(''),
});

// ---- owls ----
const owl = o => ({
  a: 7.2, b: 5.6, tilt: 78, taper: 0.15, breast: 0, leg: 1.4, legW: 1.4, toe: 2, thigh: 2.2, stance: 1.6, hr: 4.6, hry: 4.0, sa: -5, headAt: [0.4, -3.6],
  eyeAt: [0.42, -0.08], beak: { t: 'hook', l: 1.4, d: 1.6, a: 40, at: 0.55 }, tail: { l: 3.5, w0: 2, w1: 2.4, a: 85, t: 'round', fa: 2, spread: 1.4 }, wing: { tip: 0.5, ty: 0.25, top: 0.15 },
  perchTilt: 2, perchLeg: 0.8, flyTilt: 8, flyHead: [3.2, -0.5], span: 1.25, chord: 1.1, noCoverts: true, ...o,
});
const owlFace = (G, disc, rim, eyeC, tufts) => {
  const r = G.hr;
  let s = fillp(ep(...G.H(0.2, 0.08), r * 0.92, r * 0.78), disc) + strk(sp([G.H(-0.45, -0.6), G.H(-0.62, 0.2), G.H(-0.3, 0.75), G.H(0.3, 0.92)], false), 0.9, rim);
  for (const ex of [0.62, 0.02]) {
    const p = G.H(ex, -0.12), er = r * (ex > 0.3 ? 0.26 : 0.2);
    s += fillp(ep(p[0], p[1], er * 1.35, er * 1.35), mix(disc, '#ffffff', 0.25)) + (ex > 0.3 ? eye(p[0], p[1], er, { iris: eyeC, pupil: 0.55 }) : fillp(ep(p[0] - er * 0.35, p[1], er * 0.6, er), eyeC) + fillp(ep(p[0] - er * 0.3, p[1], er * 0.35, er * 0.6), INK));
  }
  return s;
};
B('great-horned-owl', 'Great horned owl', 30, owl({
  main: '#8a6a48', legC: '#c9b48c',
  beak: { t: 'hook', l: 1.4, d: 1.6, a: 50, at: 0.55, c: '#3a3634' },
  col: m => ({ body: mix(m, '#c9b48c', 0.35), wing: m, prim: mix(m, '#3a2a1e', 0.35), head: m, tail: m, thigh: '#d9c7a0' }),
  silBack: G => [[sp([G.H(-0.35, -0.75), G.H(-1.0, -1.55, 1), G.H(-0.6, -0.55)]), '#6a4e34'], [sp([G.H(0.4, -0.85), G.H(0.45, -1.7, 1), G.H(0.9, -0.6)]), '#6a4e34']],
  marks: G => [0.0, 0.25, 0.5, 0.75, -0.25].map(y => [-0.5, -0.1, 0.3].map(x => strk(sp([G.Bd(x - 0.12 + y * 0.1, y * 0.9 - 0.1), G.Bd(x + y * 0.1, y * 0.9 - 0.05), G.Bd(x + 0.12 + y * 0.1, y * 0.9 - 0.1)], false), 0.55, '#4a3626', 0.85)).join('')).join('')
    + G.hp([[0.3, 0.75], [0.95, 0.85], [0.75, 1.25], [0.2, 1.15]], '#f1ebdd'),
  over: G => owlFace(G, '#c98a4a', '#3a2a1e', '#efc63a'),
  wingMarks: G => [[-0.2, -0.3], [0.1, 0], [-0.5, 0.1], [0.3, -0.4]].map(([x, y]) => G.bel(x, y, 0.1, 0.1, '#e3d2b4')).join(''),
}));
B('screech-owl', 'Eastern screech owl', 12, owl({
  main: '#8d8a85', a: 6.6, b: 5.4, hr: 4.4, hry: 3.8, legC: '#c9c2b8',
  beak: { t: 'hook', l: 1.3, d: 1.5, a: 50, at: 0.55, c: '#9a9a6a' },
  col: m => ({ body: mix(m, '#e8e4dc', 0.3), wing: m, prim: mix(m, '#3a3634', 0.3), head: m, tail: m, thigh: '#d9d4ca' }),
  silBack: G => [[sp([G.H(-0.3, -0.75), G.H(-0.75, -1.4, 1), G.H(-0.6, -0.45)]), '#6f6c68'], [sp([G.H(0.35, -0.85), G.H(0.45, -1.45, 1), G.H(0.85, -0.6)]), '#6f6c68']],
  marks: G => [[-0.3, 0.1], [0.1, 0.3], [-0.1, 0.6], [0.3, 0.0], [0.2, 0.7], [-0.5, 0.45]].map(([x, y]) => strk(pl([G.Bd(x - 0.15, y), G.Bd(x + 0.2, y + 0.02)], false), 0.6, '#3a3634')).join(''),
  over: G => owlFace(G, '#b8b3a8', '#3a3634', '#efc63a'),
  wingMarks: G => [[-0.2, -0.3], [0.1, 0], [-0.5, 0.1]].map(([x, y]) => G.bel(x, y, 0.1, 0.1, '#f1ebdd')).join(''),
}));

B('downy-woodpecker', 'Downy woodpecker', 8, {
  main: '#26242a', a: 6.4, b: 4.2, tilt: 40, leg: 2.4, legC: '#5a5450', hr: 3.1, headAt: [1.2, -2.4],
  beak: { t: 'dagger', l: 2.2, d: 1.4, a: 0, c: '#3a3634' }, tail: { l: 5.5, w0: 1.8, w1: 1.6, a: 60, t: 'point' }, wing: { tip: 1.2 },
  col: m => ({ body: '#f1ece2', wing: m, head: '#f1ece2', tail: m, prim: m }),
  marks: G => G.bel(-0.1, -0.65, 1.1, 0.4, '#26242a') + G.bel(0.1, -0.85, 0.8, 0.18, '#f6f3ea') + G.hel(-0.05, -0.65, 1.0, 0.45, '#26242a') + G.hel(-0.75, -0.35, 0.35, 0.35, '#d0342a')
    + G.hp([[0.25, -0.15], [-0.9, -0.15], [-1.2, 0.1], [0.25, 0.12]], '#26242a') + G.hp([[0.4, 0.4], [-0.7, 0.5], [-1.1, 0.9], [0.2, 0.7]], '#26242a'),
  wingMarks: G => dots([[-0.1, -0.4], [-0.35, -0.2], [-0.6, -0.4], [-0.2, 0.05], [-0.5, 0.0], [-0.8, -0.15], [0.15, -0.15]].map(p => G.Bd(...p)), 0.38, '#f6f3ea'),
});

B('ruby-throated-hummingbird', 'Ruby-throated hummingbird', 5, {
  main: '#4f8a52', a: 6, b: 3.8, tilt: 30, taper: 0.4, leg: 0.9, legW: 0.6, toe: 1.2, legC: '#3a3634', hr: 2.8, headAt: [1.3, -1.6],
  beak: { t: 'needle', l: 7, d: 1.0, a: 2, c: '#26242a' }, tail: { l: 3.6, w0: 1.5, w1: 1.8, a: 40, t: 'fork' }, wing: { tip: 3.6, ty: -0.25 },
  wt: 'point', span: 1.2, chord: 0.7, flyTilt: 36, flyHead: [2.4, -1.2],
  col: m => ({ body: '#e9e6dc', wing: '#5a5f5a', prim: '#4a4e4a', head: m, tail: '#3a4a3a' }),
  marks: G => G.bel(0.0, -0.55, 1.15, 0.65, '#4f8a52') + G.hp([[0.55, 0.15], [1.0, 0.35], [0.85, 1.05], [0.0, 1.25], [-0.2, 0.75]], '#b8213a') + G.hp([[0.7, 0.35], [0.4, 0.9], [0.9, 0.6]], '#e3466a'),
});

// ---- parrots and cage birds ----
const parrot = o => ({
  a: 6.4, b: 4.6, tilt: 58, taper: 0.3, leg: 1.6, legW: 1.1, toe: 2, stance: 1.3, legC: '#9a9a96', hr: 3.6, hry: 3.4, sa: -30, headAt: [0.9, -2.3],
  beak: { t: 'parrot', l: 2.4, d: 2.4, a: 22, at: 0.85 }, eyeAt: [0.25, -0.22], tail: { l: 10, w0: 1.6, w1: 1.6, a: 76, t: 'point' }, wing: { tip: 2.5, ty: 0.1 },
  perchTilt: 6, perchLeg: 0.8, flyTilt: 10, wt: 'point', span: 1.3, ...o,
});
B('monk-parakeet', 'Monk parakeet', 13, parrot({
  main: '#7cb24a', legC: '#a8a39a', beak: { t: 'parrot', l: 2.4, d: 2.4, a: 22, c: '#e7b292' },
  col: m => ({ body: m, wing: mix(m, '#3d6a2a', 0.25), prim: '#3f6fae', tail: mix(m, '#3d6a2a', 0.2) }),
  marks: G => G.bel(0.35, 0.05, 0.75, 1.05, '#c9cbc0') + G.hp([[0.0, -0.5], [1.0, -0.3], [1.05, 0.6], [0.4, 1.2], [-0.3, 0.9], [-0.45, 0.1]], '#c9cbc0')
    + [0.1, 0.35, 0.6].map(y => strk(sp([G.Bd(0.75, y - 0.6), G.Bd(0.5, y - 0.5), G.Bd(0.25, y - 0.6)], false), 0.45, '#8f918a')).join(''),
}));
B('budgie', 'Budgie', 9, parrot({
  main: '#74b84a', a: 6, b: 4.2, hr: 3.4, hry: 3.2, tail: { l: 9, w0: 1.3, w1: 1.2, a: 70, t: 'point' }, legC: '#a8a39a',
  beak: { t: 'parrot', l: 1.6, d: 1.9, a: 32, c: '#d9b896', at: 0.85 },
  col: m => ({ body: m, wing: '#e9df7a', prim: '#2a2730', head: '#efe27a', tail: '#3a5fae' }),
  marks: G => [-1.05, -0.85, -0.65, -0.45].map(y => strk(sp([G.H(-1.1, y + 0.25), G.H(-0.5, y), G.H(0.2, y - 0.2)], false), 0.55, '#2a2730')).join('')
    + dots([G.H(0.55, 0.95), G.H(0.15, 1.0), G.H(0.85, 0.8)], 0.32, '#2a2730') + fillp(ep(...G.H(0.85, 0.55), 0.6, 0.45), '#5f6fd0'),
  wingMarks: G => [-0.1, -0.3, -0.5, -0.7, 0.1].flatMap(x => [-0.5, -0.1, 0.25].map(y => strk(sp([G.Bd(x + 0.1, y - 0.1), G.Bd(x, y + 0.05), G.Bd(x + 0.1, y + 0.18)], false), 0.6, '#2a2730'))).join(''),
  over: G => fillp(ep(...G.H(0.92, -0.25), 0.55, 0.35, 30), '#5f7fd0'),
}));
B('cockatiel', 'Cockatiel', 14, parrot({
  main: '#9a9894', a: 6.4, b: 4.4, hr: 3.2, hry: 3.0, tail: { l: 12, w0: 1.4, w1: 1.4, a: 72, t: 'point' }, legC: '#b9a89a',
  beak: { t: 'parrot', l: 1.8, d: 2.0, a: 28, c: '#a8a39a' },
  col: m => ({ body: m, wing: mix(m, '#7a7874', 0.4), prim: '#5a5854', head: '#efe08a', tail: '#6a6864' }),
  silBack: G => [[sp([G.H(-0.2, -0.7), G.H(-0.7, -2.4, 1), G.H(-0.2, -1.2), G.H(0.1, -2.6, 1), G.H(0.3, -0.7)]), '#efe08a']],
  marks: G => fillp(ep(...G.H(0.25, 0.35), 1.0, 0.85), '#e8853a'),
  wingMarks: G => G.bp([[0.4, -0.7], [-0.2, -0.85], [-0.25, -0.2], [0.35, -0.1]], '#f6f3ea'),
}));
B('african-grey-parrot', 'African grey parrot', 18, parrot({
  main: '#9a9da0', a: 6.8, b: 5, hr: 3.8, hry: 3.5, tail: { l: 4.4, w0: 1.8, w1: 2, a: 70, t: 'round' }, legC: '#6a6866', wing: { tip: 2.2 },
  beak: { t: 'parrot', l: 2.8, d: 2.8, a: 22, c: '#26242a' }, eyeAt: [0.3, -0.18],
  col: m => ({ body: m, wing: mix(m, '#5a5d60', 0.35), prim: '#3a3a3e', tail: '#c22e2a', ring: '#f1efe8' }),
  marks: G => [-0.4, -0.1, 0.2, 0.5].flatMap(y => [-0.4, 0.0, 0.4].map(x => strk(sp([G.Bd(x + 0.18, y - 0.12), G.Bd(x, y), G.Bd(x - 0.18, y - 0.12)], false), 0.5, '#6a6d70'))).join('')
    + G.hp([[0.05, -0.55], [0.95, -0.4], [1.05, 0.15], [0.45, 0.2], [0.0, 0.1]], '#e2e3e0'),
  rw: 0,
}));
B('macaw', 'Scarlet macaw', 36, parrot({
  main: '#c8302a', a: 7, b: 5, hr: 4, hry: 3.8, tail: { l: 22, w0: 1.8, w1: 1.6, a: 78, t: 'point' }, legC: '#4a4644', wing: { tip: 4, ty: 0.15 },
  beak: { t: 'parrot', l: 3.4, d: 3.4, a: 22, c: '#efe8da', beak2: '#26242a' }, eyeAt: [0.15, -0.22],
  col: m => ({ body: m, wing: '#efc63a', prim: '#2f5fb0', tail: m, head: m, beak2: '#26242a', eye: '#efe4c8' }),
  marks: G => G.hp([[-0.2, -0.45], [0.75, -0.55], [0.95, 0.25], [0.3, 0.6], [-0.35, 0.3]], '#f3efe6'),
  wingMarks: G => G.bp([[-0.1, -0.2], [-1.0, -0.1], [-1.2, 0.5], [-0.1, 0.6]], '#2f5fb0') + G.bp([[0.5, 0.1], [-0.2, -0.15], [-0.3, 0.2], [0.4, 0.45]], '#3a9a5a'),
  tailMarks: G => fillp(pl([G.T(0.55, -5), G.T(1.2, -5), G.T(1.2, 5), G.T(0.55, 5)]), '#2f5fb0'),
}));
B('canary', 'Canary', 7.5, {
  main: '#f0cf3a', a: 6.6, b: 4.5, tilt: 26, leg: 2.6, legC: '#d4a7a0', hr: 3.3, headAt: [1.4, -2.0],
  beak: { t: 'cone', l: 2.0, d: 1.8, a: 8, c: '#e7b8a8' }, tail: { l: 5.5, w0: 1.8, w1: 2.2, a: 30, t: 'fork' },
  col: m => ({ body: m, wing: mix(m, '#c99a2a', 0.3), prim: mix(m, '#9a7a2a', 0.5), tail: mix(m, '#c99a2a', 0.3) }),
});

// ---- farm ----
const fowl = o => ({
  a: 8, b: 6, tilt: 14, taper: 0.1, breast: 0.15, leg: 5, legW: 1.4, toe: 3, stance: 1.5, legC: '#e2b54a', hr: 2.9, hry: 2.7, sa: -50,
  neck: [[0.8, -3.2]], neckW: [5.4, 3.8], eyeAt: [0.2, -0.15], eyeR: 0.5, beak: { t: 'chick', l: 2.0, d: 1.7, a: 14, c: '#e2b54a' },
  tail: { l: 5.5, w0: 3.2, w1: 3.2, a: -50, t: 'round' }, wing: { tip: 0.6, ty: -0.2 }, flightless: true, noCoverts: true, ...o,
});
const comb = (G, big) => [[sp((big ? [[-0.6, -0.8], [-0.55, -1.55], [-0.25, -1.15], [0.0, -1.85], [0.25, -1.2], [0.55, -1.75], [0.7, -1.0], [1.0, -1.3], [0.95, -0.65]] : [[-0.4, -0.85], [-0.2, -1.4], [0.1, -1.05], [0.35, -1.45], [0.55, -1.0], [0.85, -1.15], [0.85, -0.6]]).map(p => G.H(...p))), '#d0342a'],
  [sp((big ? [[0.6, 0.6], [1.0, 0.6], [1.0, 1.7], [0.7, 1.9], [0.5, 1.2]] : [[0.6, 0.6], [0.95, 0.6], [0.9, 1.3], [0.65, 1.35]]).map(p => G.H(...p))), '#d0342a']];
B('chicken', 'Chicken (hen)', 24, fowl({
  main: '#b86a34',
  col: m => ({ body: m, head: mix(m, '#e8b070', 0.2), wing: mix(m, '#7a3a1a', 0.25), tail: mix(m, '#3a2a1e', 0.55), ring: null, eye: '#e0a03a' }),
  silBack: G => comb(G, false).slice(0, 1), silFront: G => comb(G, false).slice(1),
  marks: G => G.hp([[0.55, -0.3], [0.85, 0.0], [0.55, 0.3]], '#d0342a'),
  wingMarks: G => [-0.1, -0.4, -0.7].map(x => strk(sp([G.Bd(x + 0.1, -0.7), G.Bd(x, -0.2), G.Bd(x + 0.1, 0.25)], false), 0.55, '#5a2a12')).join(''),
}));
B('rooster', 'Rooster', 33, fowl({
  main: '#a8452a', leg: 6.4, a: 8.2, b: 5.8, tilt: 22, neck: [[0.6, -4.4]], neckW: [6, 3.8], tail: { l: 5, w0: 3, w1: 3.2, a: -55, t: 'round' },
  col: m => ({ body: m, neck: '#d98a3a', head: '#d0342a', wing: mix(m, '#5a1a0a', 0.2), tail: '#1f3a32', breast: '#2a2420', belly: '#2a2420', eye: '#e0a03a' }),
  silBack: G => [...comb(G, true).slice(0, 1),
    [sp([G.Bd(-0.6, -0.5), G.Bd(-1.3, -2.4), G.Bd(-2.1, -2.2), G.Bd(-2.5, -0.6), G.Bd(-2.25, 0.7, 1), G.Bd(-2.0, -0.8), G.Bd(-1.5, -1.6), G.Bd(-1.1, -0.3)]), '#1f3a32'],
    [sp([G.Bd(-0.6, -0.2), G.Bd(-1.5, -1.3), G.Bd(-2.0, -0.4), G.Bd(-1.9, 0.6, 1), G.Bd(-1.6, -0.3), G.Bd(-1.0, 0.0)]), '#2c5246'],
    [sp([G.Bd(0.6, -0.7), G.Bd(0.1, -1.0), G.Bd(-0.6, -0.9), G.Bd(-1.0, 0.0, 1), G.Bd(0.2, -0.2)]), '#d98a3a']],
  silFront: G => comb(G, true).slice(1),
  marks: G => G.hel(0.0, 0.1, 0.9, 0.8, '#e09a4a') + fillp(ep(...G.H(0.1, 0.0), 0.9, 0.8), '#d0342a') + G.bel(0.6, -0.7, 0.55, 0.4, '#d98a3a'),
  wingMarks: G => G.bp([[-0.1, 0.1], [-0.9, 0.0], [-0.9, 0.3], [-0.1, 0.4]], '#1f3a32'),
}));
const turkeyHead = (G) => fillp(ep(...G.H(0.05, 0.1), G.hr * 1.0, G.hry * 0.95), '#9ab4d6') + G.hp([[0.25, 0.2], [0.7, 0.55], [0.5, 1.6], [0.0, 2.0], [-0.4, 1.0]], '#c8302a');
B('turkey', 'Turkey (farm)', 50, fowl({
  main: '#f1ede2', a: 10, b: 7.2, tilt: 14, leg: 7, legW: 1.5, legC: '#d9a898', hr: 2.4, hry: 2.2, neck: [[1.0, -3.2], [2.0, -6]], neckW: [5.6, 2.6], tail: { l: 5, w0: 3.4, w1: 3.6, a: 10, t: 'round' },
  beak: { t: 'chick', l: 1.8, d: 1.4, a: 18, c: '#e8c88a' },
  col: m => ({ body: m, wing: mix(m, '#c9c2b2', 0.4), tail: m, head: '#c8302a', neck: '#d9a0a0' }),
  marks: G => turkeyHead(G) + strk(sp([G.Bd(0.75, -0.1), G.Bd(0.85, 0.4), G.Bd(0.7, 0.7)], false), 0.5, INK, 0.4),
  silFront: G => [[tube([G.H(0.75, -0.6), G.H(1.05, 0.3), G.H(1.2, 1.4)], 0.55, 0.45), '#c8302a']],
}));
B('wild-turkey', 'Wild turkey', 55, fowl({
  main: '#4a3a2e', a: 10, b: 7, tilt: 10, leg: 7, legW: 1.5, legC: '#c98a7a', hr: 2.4, hry: 2.2, neck: [[1.4, -3.4], [2.6, -6.2]], neckW: [5.6, 2.4], tail: { l: 2, w0: 3, w1: 3, a: -80, t: 'round' },
  beak: { t: 'chick', l: 1.8, d: 1.4, a: 18, c: '#c8a87a' },
  col: m => ({ body: m, wing: mix(m, '#8a6a4a', 0.3), prim: '#3a3230', tail: m, head: '#c8302a', neck: '#b85a5a' }),
  under: G => { // the display fan
    const c = G.Bd(-0.75, -0.65); let s = '', pts = [];
    for (let i = 0; i <= 14; i++) { const ang = 205 - i * 13.5, R = 15; pts.push(add2(c, [Math.cos(ang * D2R) * R, -Math.sin(ang * D2R) * R * 1.05])); }
    const fan = sp([add2(c, [3, 4]), ...pts, add2(c, [3.5, 1])]);
    let inner = '';
    for (const [R, f] of [[16, '#d9c3a0'], [14.6, '#3a2a20'], [13.6, '#8a5a3a'], [10, '#5a3a2a']]) inner += fillp(ep(c[0], c[1], R, R * 1.05), f);
    for (let i = 0; i <= 14; i++) { const ang = 205 - i * 13.5; inner += strk(pl([c, add2(c, [Math.cos(ang * D2R) * 16, -Math.sin(ang * D2R) * 16])], false), 0.5, INK, 0.6); }
    s += sil([[fan, '#8a5a3a']]) + clip(fan, inner);
    return s;
  },
  marks: G => turkeyHead(G) + [-0.4, 0, 0.4].flatMap(x => [-0.3, 0.2, 0.6].map(y => strk(sp([G.Bd(x + 0.15, y - 0.12), G.Bd(x, y), G.Bd(x - 0.15, y - 0.12)], false), 0.6, '#a8865a', 0.8))).join(''),
  silFront: G => [[tube([G.Bd(0.85, -0.35), G.Bd(0.95, 0.3)], 0.7, 0.4), '#1f1a17']],
  flightless: false, poses: ['stand', 'walk', 'fly'],
}));
B('duckling', 'Duckling', 8, {
  main: '#f2d24a', a: 6.4, b: 5, tilt: 10, taper: 0.25, breast: 0.1, leg: 1.8, legW: 1, legC: '#e8873a', web: true, toe: 2, hr: 3.6, hry: 3.4, headAt: [1.2, -2.2],
  beak: { t: 'flat', l: 2.6, d: 1.4, a: 8, c: '#e8873a' }, eyeAt: [0.28, -0.2], eyeR: 0.6, tail: { l: 2, w0: 2, w1: 1, a: -20, t: 'point' }, wing: { tip: -2, ty: 0 },
  swim: true, flightless: true, noCoverts: true,
  col: m => ({ body: m, wing: mix(m, '#c9a42a', 0.25), head: mix(m, '#fff3a0', 0.2) }),
  marks: G => G.hel(-0.6, -0.1, 0.5, 0.14, mix(G.C.body, '#7a5a2a', 0.35), -10),
});
B('penguin', 'King penguin', 50, {
  main: '#2a2d36', a: 10, b: 5.6, tilt: 84, taper: 0.1, breast: 0, leg: 0.8, legW: 2, legC: '#26242a', web: true, toe: 3, stance: 2, hr: 3.2, hry: 3.0, sa: 0, headAt: [0.8, -2.6], hTilt: -8,
  beak: { t: 'dagger', l: 5, d: 1.4, a: 12, c: '#26242a' }, eyeAt: [0.25, -0.2], eyeR: 0.45, tail: { l: 2, w0: 2, w1: 1, a: 80, t: 'point' }, wing: false,
  swim: true, swimTilt: 6, swimNeck: null, flightless: true,
  col: m => ({ body: '#f6f3ea', head: m, belly: null }),
  marks: G => G.bel(-0.1, -0.75, 1.3, 0.55, '#2a2d36') + G.bel(0.85, 0.15, 0.4, 0.6, '#f2c43a') + G.hp([[-0.3, 0.2], [0.2, 0.0], [0.15, 0.6], [-0.4, 1.3]], '#f0a02a') + G.hp([[0.3, 0.55], [0.9, 0.6], [0.7, 1.5], [0.2, 1.4]], '#f0a02a'),
  over: G => sil([[tube([G.Bd(0.55, -0.4), G.Bd(0.0, -0.2), G.Bd(-0.5, 0.1)], 2.0, 1.2), '#2a2d36']], IW) + fillp(sp([G.H(0.9, 0.3), G.H(2.0, 0.45), G.H(0.9, 0.5)]), '#f0a02a'),
});
B('flamingo', 'American flamingo', 80, heron({
  main: '#ef8a86', a: 7.6, b: 4.4, tilt: 10, taper: 0.35, leg: 19, legW: 1.0, knee: -0.6, kneeH: 0.55, stance: 0.4, legC: '#e2726a', hr: 2.0, hry: 1.8, oneLeg: true,
  neck: [[1.5, -4.5], [-0.8, -10], [0.6, -15], [2.0, -15.5]], neckW: [2.8, 1.8], flyNeck: [[3, -0.5], [7.5, -0.7], [11, 0]],
  beak: { t: 'bent', l: 4.2, d: 1.6, a: 10, c: '#f2e4d6' }, eyeAt: [0.1, -0.2], eyeR: 0.38, tail: { l: 2, w0: 2, w1: 1.2, a: 20, t: 'round' }, wing: { tip: 1.2, ty: -0.05 },
  col: m => ({ body: m, wing: mix(m, '#e05a5a', 0.3), prim: '#2a2730', tail: m, eye: '#efd45a' }),
}));
B('peacock', 'Peacock', 55, fowl({
  main: '#2f5fb0', a: 7.8, b: 5, tilt: 22, leg: 9, legW: 1.2, legC: '#9a9086', hr: 2.4, hry: 2.2, neck: [[0.8, -3.0], [1.6, -6.4]], neckW: [4.2, 2.4], tail: { l: 4, w0: 2, w1: 2, a: 10, t: 'round' },
  beak: { t: 'chick', l: 1.8, d: 1.3, a: 12, c: '#b8a88a' }, wing: { tip: 1, ty: 0.1 }, flightless: false, poses: ['stand', 'walk', 'perch', 'fly'], flyTilt: 4,
  col: m => ({ body: m, neck: m, head: m, wing: '#c9b28a', prim: '#a86a3a', tail: '#3f7a4a' }),
  under: G => { // the train, trailing
    const r0 = G.Bd(-0.6, -0.2), L = 30;
    const tr = sp([add2(r0, [0, -2.4]), add2(r0, [-L * 0.5, -1.0]), add2(r0, [-L, 2.2 - G.cy * 0.12]), add2(r0, [-L - 1, 6.2 - G.cy * 0.12]), add2(r0, [-L * 0.55, 4.6]), add2(r0, [0, 3])]);
    let inner = fillp(tr, '#3f7a4a');
    for (let i = 0; i < 14; i++) { const t = 0.25 + (i % 7) * 0.12, row = i < 7 ? -0.2 : 1; const p = add2(r0, [-L * t - (i < 7 ? 0 : 1.6), row * 1.8 + t * 3]); inner += fillp(ep(p[0], p[1], 1.6, 1.1), '#d9b23a') + fillp(ep(p[0], p[1], 1.1, 0.8), '#2a8a7a') + fillp(ep(p[0] + 0.15, p[1], 0.6, 0.5), '#1f2a6a'); }
    for (let i = 0; i < 7; i++) inner += strk(sp([r0, add2(r0, [-L * 0.5, 0.5 + i * 0.5]), add2(r0, [-L, 2 + i * 0.6])], false), 0.4, '#24502e', 0.7);
    return sil([[tr, '#3f7a4a']]) + clip(tr, inner);
  },
  silBack: G => [0.2, 0.0, -0.2, -0.4].map((x, i) => [tube([G.H(-0.1, -0.7), G.H(x - 0.2, -2.4 + i * 0.05)], 0.25, 0.25), '#2f5fb0']).concat([0.2, 0.0, -0.2, -0.4].map((x, i) => [ep(...G.H(x - 0.2, -2.5 + i * 0.05), 0.5, 0.4), '#2f5fb0'])),
  marks: G => G.hp([[0.0, -0.05], [0.55, -0.15], [0.5, 0.15], [0.0, 0.2]], '#f6f3ea') + G.hp([[-0.1, 0.4], [0.45, 0.4], [0.3, 0.6], [-0.1, 0.6]], '#f6f3ea') + G.bel(-0.5, 0.2, 0.6, 0.9, '#3f7a4a'),
  wingMarks: G => [-0.1, -0.35, -0.6].flatMap(x => [-0.5, -0.1].map(y => strk(sp([G.Bd(x + 0.1, y - 0.1), G.Bd(x, y + 0.05), G.Bd(x + 0.1, y + 0.18)], false), 0.55, '#5a4a3a'))).join(''),
}));
B('pelican', 'Brown pelican', 50, {
  main: '#7c7a76', a: 10, b: 5.6, tilt: 30, taper: 0.35, leg: 3.4, legW: 1.4, legC: '#3a3634', web: true, toe: 3, stance: 1.6, hr: 2.6, hry: 2.3, sa: -45,
  neck: [[0.6, -3.5], [-0.4, -7], [0.8, -9.5]], neckW: [4.4, 3], hTilt: -6, swimNeck: [[0.8, -3.2], [0, -6.4], [1.2, -8.6]], flyNeck: [[2.2, -2.4], [1.4, -3.4], [3.2, -3.2]],
  beak: { t: 'pouch', l: 9, d: 1.5, a: 20, c: '#b8a88a', pouch: '#5a4a3a' }, eyeAt: [0.15, -0.2], eyeR: 0.45, tail: { l: 3, w0: 2.4, w1: 2, a: 20, t: 'round' }, wing: { tip: 1.5 },
  swim: true, span: 1.55, wt: 'finger', flyTilt: 2,
  col: m => ({ body: m, neck: '#f1ece2', head: '#f1ece2', wing: mix(m, '#a8a39a', 0.3), prim: '#2a2730', tail: m }),
  marks: G => G.hel(-0.1, -0.6, 0.8, 0.5, '#efd27a') + (G.pose === 'fly' ? '' : fillp(tube([lerp(G.sh, G.hc, 0.15), lerp(G.sh, G.hc, 0.85)], 1.2), '#5a3e2e')),
  wingMarks: G => [-0.2, -0.45, 0.0].flatMap(x => [-0.6, -0.2, 0.15].map(y => strk(pl([G.Bd(x, y), G.Bd(x - 0.15, y + 0.05)], false), 0.55, '#4a4844'))).join(''),
});
B('ostrich', 'Ostrich', 150, {
  main: '#2a2727', a: 13, b: 9, tilt: 8, taper: 0.1, breast: 0.05, leg: 17, legW: 2.2, knee: 1.8, kneeH: 0.5, toe: 3, stance: 1.6, legC: '#d9a49a', hr: 1.9, hry: 1.6, sa: -55,
  neck: [[0.8, -6], [0.6, -14], [1.6, -20]], neckW: [3.2, 1.6], beak: { t: 'flat', l: 2.8, d: 1.3, a: 8, c: '#d9a898' }, eyeAt: [0.15, -0.2], eyeR: 0.55, hTilt: 0,
  tail: { l: 4, w0: 3, w1: 3.6, a: -20, t: 'round' }, wing: { tip: -2, ty: 0.1, top: 0.1 }, flightless: true, noCoverts: true, thigh: 4,
  col: m => ({ body: m, wing: m, head: '#c9b8b0', neck: '#d9b0a8', tail: '#f1ece2', thigh: '#d9a49a' }),
  silBack: G => [[sp([G.Bd(-0.4, -0.3), G.Bd(-1.2, -0.8), G.Bd(-1.5, 0.2, 1), G.Bd(-1.1, 0.6)]), '#f1ece2']],
  wingMarks: G => G.bp([[-0.5, -0.2], [-1.4, -0.1], [-1.2, 0.5], [-0.5, 0.5]], '#f1ece2') + [-0.1, 0.3].map(x => strk(sp([G.Bd(x + 0.2, -0.8), G.Bd(x, -0.1), G.Bd(x + 0.1, 0.4)], false), 0.5, '#5a5656')).join(''),
  over: G => strk(sp([G.H(0.4, -0.45), G.H(0.15, -0.7), G.H(-0.2, -0.55)], false), 0.6),
});
B('bald-eagle', 'Bald eagle', 45, raptor({
  main: '#4a3426', a: 7.8, b: 5.6, hr: 3.4, hry: 3.1, beak: { t: 'hook', l: 3.4, d: 2.6, a: 12, c: '#efc63a', cere: '#efd45a' }, legC: '#efc63a', eyeR: 0.55, span: 1.6,
  col: m => ({ body: m, wing: mix(m, '#2a1e16', 0.2), prim: '#1f1814', head: '#f6f3ea', neck: '#f6f3ea', tail: '#f6f3ea', thigh: m, eye: '#efd45a' }),
  marks: G => fillp(ep(...G.H(-0.2, 0.6), G.hr * 1.3, G.hry * 1.0), '#f6f3ea'),
  top: G => strk(sp([G.H(0.0, -0.45), G.H(0.4, -0.38), G.H(0.7, -0.2)], false), 0.8),
}));
B('osprey', 'Osprey', 33, raptor({
  main: '#4a3a30', a: 7.2, b: 5, hr: 3.1, hry: 2.8, beak: { t: 'hook', l: 2.6, d: 2.0, a: 14, c: '#26242a', cere: '#6a7a8a' }, legC: '#b8c2c6', thigh: 1.8, wt: 'finger', span: 1.6,
  col: m => ({ body: '#f6f3ea', wing: m, prim: '#26201c', head: '#f6f3ea', tail: mix(m, '#7a6a5a', 0.3), thigh: '#f6f3ea', eye: '#efd45a' }),
  marks: G => G.hp([[-0.05, -0.05], [0.4, -0.15], [-0.6, 0.35], [-1.3, 0.5], [-1.2, 0.15]], '#2f2622') + G.hel(-0.3, -0.8, 0.6, 0.3, '#8a7a6a') + G.bel(0.85, -0.05, 0.3, 0.4, '#b89a7a'),
  tailMarks: G => [0.3, 0.55, 0.8].map(u => fillp(pl([G.T(u, -5), G.T(u + 0.07, -5), G.T(u + 0.07, 5), G.T(u, 5)]), '#2f2622')).join(''),
}));
B('chickadee', 'Black-capped chickadee', 7, {
  main: '#8d9297', a: 6.4, b: 4.8, tilt: 18, taper: 0.25, leg: 2.6, legC: '#4a4644', hr: 3.6, headAt: [1.3, -1.8],
  beak: { t: 'thin', l: 1.6, d: 1.3, a: 6, c: '#26242a' }, tail: { l: 6, w0: 1.6, w1: 1.9, a: 26, t: 'round' },
  col: m => ({ body: '#ece8de', wing: m, prim: mix(m, '#26242a', 0.3), head: '#f3efe6', tail: m }),
  marks: G => G.bel(-0.1, -0.7, 1.1, 0.55, '#8d9297') + G.bel(-0.2, 0.55, 0.9, 0.45, '#dcc4a0') + G.hel(-0.1, -0.6, 1.2, 0.62, '#1f1d22') + G.hp([[0.25, 0.3], [0.95, 0.4], [0.8, 1.3], [0.1, 1.35]], '#1f1d22'),
  wingMarks: G => [-0.2, -0.45].map(x => strk(sp([G.Bd(x, -0.7), G.Bd(x - 0.3, 0.2)], false), 0.6, '#f1ece2')).join(''),
});
B('sanderling', 'Sanderling', 9, {
  main: '#c2c2bc', a: 6.6, b: 4.3, tilt: 6, taper: 0.4, leg: 4.6, legC: '#26242a', legW: 0.75, hr: 2.4, headAt: [1.6, -1.6],
  beak: { t: 'dagger', l: 3.2, d: 1.1, a: 10, c: '#26242a' }, eyeR: 0.5, tail: { l: 2.8, w0: 1.6, w1: 1.4, a: 10, t: 'round' }, wing: { tip: 2.8, ty: -0.05 }, wt: 'point', span: 1.3,
  col: m => ({ body: '#f6f3ea', wing: m, prim: '#3a3634', head: mix(m, '#f6f3ea', 0.45), tail: m }),
  marks: G => G.bel(0.0, -0.75, 1.1, 0.4, '#c2c2bc'),
  wingMarks: G => strk(sp([G.Bd(0.45, -0.5), G.Bd(0.3, -0.1), G.Bd(0.4, 0.2)], false), 1.2, '#3a3634') + [-0.2, -0.5].map(x => strk(sp([G.Bd(x + 0.1, -0.8), G.Bd(x, 0.2)], false), 0.5, '#8a8a84')).join(''),
});

// =========================================================================
// FISH — one parametric drawer. Canonical body (nose to tail root) is 20 long, centred on x=0,
// nose to the right; the lowest point of the body sits on y=0. u runs 0 (nose) .. 1 (tail root),
// v runs -1 (top edge) .. 1 (bottom edge).
// =========================================================================
const FISH = { L: 20, d: 0.36, peak: 0.36, top: 0.52, ped: 0.14, blunt: 0.55, noseY: 0.1, tail: { t: 'fork', l: 6, h: 1 }, eyeU: 0.11, eyeV: -0.3, eyeR: 0.9, gill: 0.26, mouth: 1 };
function drawFish(S, o = {}) {
  const C = S.col(o.color || S.main);
  const L = S.L, D = S.d * L;
  const th = u => {
    u = Math.max(0, Math.min(1, u));
    const s = u < S.peak ? Math.pow(Math.sin(u / S.peak * Math.PI / 2), S.blunt) : Math.pow(Math.cos((u - S.peak) / (1 - S.peak) * Math.PI / 2), S.aft ?? 0.9);
    return u < S.peak ? s : S.ped + (1 - S.ped) * s;
  };
  const base = D * (1 - S.top);
  const X = u => L / 2 - u * L;
  const mid = u => (S.noseY * D) * (1 - Math.min(1, u / S.peak)) + (S.midY ? S.midY(u) * D : 0);
  const U = (u, v) => { const t = th(u); return [X(u), mid(u) - base + (v < 0 ? v * t * D * S.top : v * t * D * (1 - S.top))]; };
  const N = 22, topPts = [], botPts = [];
  for (let i = 0; i <= N; i++) { const u = i / N; topPts.push(U(u, -1)); botPts.push(U(u, 1)); }
  const pedT = U(1, -1), pedB = U(1, 1), pm = lerp(pedT, pedB, 0.5), ph = (pedB[1] - pedT[1]) / 2;
  const bodyD = sp([[...U(0, 0), S.pointy ? 1 : 0], ...topPts.slice(1, N), [...pedT, 1], [...pedB, 1], ...botPts.slice(1, N).reverse()]);
  const G = { S, C, U, D, L, X, th, bodyD, pm, ph };
  // tail fin
  const tl = S.tail.l, tH = Math.max(ph * 2.2, D * 0.42) * (S.tail.h ?? 1);
  const T = (x, y, c) => [pm[0] - x, pm[1] + y, c ? 1 : 0];
  const tailPts = {
    fork: [T(-0.6, -ph * 0.8), T(tl * 0.55, -tH * 0.7), T(tl, -tH, 1), T(tl * 0.72, -tH * 0.2), T(tl * 0.45, 0, 1), T(tl * 0.72, tH * 0.2), T(tl, tH, 1), T(tl * 0.55, tH * 0.7), T(-0.6, ph * 0.8)],
    round: [T(-0.6, -ph * 0.8), T(tl * 0.5, -tH * 0.75), T(tl * 0.95, -tH * 0.55), T(tl * 1.08, 0), T(tl * 0.95, tH * 0.55), T(tl * 0.5, tH * 0.75), T(-0.6, ph * 0.8)],
    fan: [T(-0.6, -ph * 0.8), T(tl * 0.6, -tH * 0.8), T(tl, -tH, 1), T(tl * 0.88, -tH * 0.3), T(tl * 0.95, 0), T(tl * 0.88, tH * 0.3), T(tl, tH, 1), T(tl * 0.6, tH * 0.8), T(-0.6, ph * 0.8)],
    lunate: [T(-0.6, -ph * 0.8), T(tl * 0.6, -tH * 0.6), T(tl * 1.05, -tH * 1.05, 1), T(tl * 0.55, 0), T(tl * 1.05, tH * 1.05, 1), T(tl * 0.6, tH * 0.6), T(-0.6, ph * 0.8)],
    shark: [T(-0.6, -ph * 0.8), T(tl * 0.7, -tH * 1.0), T(tl * 1.1, -tH * 1.45, 1), T(tl * 0.85, -tH * 0.6), T(tl * 0.55, tH * 0.05), T(tl * 0.62, tH * 0.55, 1), T(tl * 0.25, tH * 0.45), T(-0.6, ph * 0.8)],
    veil: [T(-0.6, -ph * 0.8), T(tl * 0.45, -tH * 1.1), T(tl * 0.95, -tH * 1.3), T(tl * 1.2, -tH * 0.4), T(tl * 1.05, tH * 0.3), T(tl * 1.18, tH * 1.0), T(tl * 0.7, tH * 1.25), T(tl * 0.3, tH * 0.9), T(-0.6, ph * 0.8)],
    eel: [T(-0.6, -ph), T(tl, 0, 1), T(-0.6, ph)],
  }[S.tail.t];
  const finCol = C.fin || mix(C.body, '#ffffff', 0.25);
  const rays = (d, a, b, n = 6) => { let s = ''; for (let i = 1; i < n; i++) s += strk(pl([lerp(a[0], a[1], i / n), lerp(b[0], b[1], i / n)], false), 0.45, INK, 0.45); return clip(d, s); };
  // fins: [u0, u1, height, sweep, kind]  kind: tri | round | spiny | sail
  const finD = (f, bottom) => {
    const [u0, u1, h, sweep = 0.3, kind = 'tri'] = f, sg = bottom ? 1 : -1, v = bottom ? 1 : -1;
    const a = U(u0, v * 0.92), b = U(u1, v * 0.92), hh = h * D * sg;
    let pts;
    if (kind === 'round') pts = [a, add2(lerp(a, b, 0.25), [0, hh * 0.9]), add2(lerp(a, b, 0.65), [-sweep * (u1 - u0) * L * 0.3, hh]), add2(b, [-sweep * 2, hh * 0.45]), b];
    else if (kind === 'spiny') { pts = [a]; const n = 7; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = lerp(a, b, t); pts.push([...add2(p, [-sweep * 0.8, hh * (1 - Math.abs(t - 0.35) * 0.9)]), 1]); pts.push([...lerp(a, b, (i + 1) / n).map((q, j) => q + (j ? hh * 0.25 : 0)), 1]); } pts.push(b); }
    else if (kind === 'sail') pts = [a, [...add2(lerp(a, b, 0.2), [-sweep * L * 0.4, hh]), 1], add2(lerp(a, b, 0.8), [-sweep * L * 0.1, hh * 0.25]), b];
    else pts = [a, [...add2(lerp(a, b, 0.3), [-sweep * L * 0.18, hh]), 1], add2(lerp(a, b, 0.85), [-sweep * L * 0.1, hh * 0.3]), b];
    const d = sp(pts);
    return [d, a, b, hh];
  };
  let back = '', s = '';
  if (S.under) back += S.under(G) || '';
  const tailD = sp(tailPts);
  back += shp(tailD, C.tail || finCol, IW) + rays(tailD, [T(0, -ph), T(0, ph)], [T(tl * 1.1, -tH * 1.2), T(tl * 1.1, tH * 1.2)], 8);
  if (S.tailMarks) back += clip(tailD, S.tailMarks(G, T, tl, tH));
  for (const [list, bottom] of [[S.dorsal || [], false], [S.anal || [], true]]) for (const f of list) {
    const [d, a, b, hh] = finD(f, bottom);
    back += shp(d, f[5] || finCol, IW) + rays(d, [a, b], [add2(a, [-2, hh * 1.2]), add2(b, [-4, hh * 1.2])], 7);
  }
  s += back + sil([[bodyD, C.body]]);
  let pat = '';
  if (C.back) pat += fillp(sp([U(-0.1, -1.4), ...[0.2, 0.5, 0.8].map(u => U(u, -1.4)), U(1.1, -1.4), U(1.1, S.backV ?? -0.15), ...[0.8, 0.5, 0.2].map(u => U(u, S.backV ?? -0.15)), U(-0.1, S.backV ?? -0.15)]), C.back);
  if (C.belly) pat += fillp(sp([U(-0.1, 1.4), ...[0.2, 0.5, 0.8].map(u => U(u, 1.4)), U(1.1, 1.4), U(1.1, 0.45), ...[0.8, 0.5, 0.2].map(u => U(u, 0.4)), U(-0.1, 0.45)]), C.belly);
  if (S.scales) for (let u = S.gill + 0.06; u < 0.95; u += 0.065) for (let v = -0.8; v < 0.9; v += 0.32) { const p = U(u, v + ((u * 15) % 2 < 1 ? 0.16 : 0)), r = th(u) * D * 0.13 + 0.25; pat += strk(`M${f2(p[0] + r * 0.2)} ${f2(p[1] - r)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(p[0] + r * 0.2)} ${f2(p[1] + r)}`, 0.4, INK, 0.35); }
  if (S.marks) pat += S.marks(G) || '';
  s += clip(bodyD, pat);
  // gill, pectoral and pelvic fins
  if (S.gill) { const g0 = U(S.gill, -0.75), g1 = U(S.gill + 0.04, 0), g2 = U(S.gill, 0.75); s += strk(sp([g0, g1, g2], false), 0.7); }
  if (S.pelvic !== false) { const pv = S.pelvic || [0.42, 0.35]; const a = U(pv[0], 0.85), b = U(pv[0] + 0.1, 0.92); s += shp(sp([a, [...add2(b, [-pv[1] * D * 0.4, pv[1] * D]), 1], b]), finCol, IW * 0.8); }
  if (S.pect !== false) { const pc = S.pect || [S.gill + 0.06, 0.3, 0.3]; const a = U(pc[0], pc[1] - 0.15), b = U(pc[0], pc[1] + 0.2), tip = add2(lerp(a, b, 0.5), [-pc[2] * L * 0.45, (pc[3] ?? pc[2] * 0.3) * D]); const d = sp([a, add2(lerp(a, tip, 0.5), [0, -D * 0.06]), [...tip, 1], add2(lerp(b, tip, 0.5), [0, D * 0.04]), b]); s += shp(d, C.pect || finCol, IW * 0.8) + rays(d, [a, b], [tip, tip], 4); }
  if (S.over) s += S.over(G) || '';
  // mouth and eye
  const nose = U(0, 0);
  if (S.mouth) s += strk(sp([add2(nose, [0.1, D * 0.03]), add2(nose, [-D * 0.12 * S.mouth, D * 0.06]), add2(nose, [-D * 0.18 * S.mouth, D * 0.02])], false), 0.7);
  const e = U(S.eyeU, S.eyeV);
  s += eye(e[0], e[1], S.eyeR * (L / 20), { iris: C.eye || '#e9d9a0', ring: C.ring, pupil: 0.62 });
  if (S.last) s += S.last(G) || '';
  return s;
}
function F(name, label, len, spec, family = 'fish') {
  const S = { ...FISH, ...spec, tail: { ...FISH.tail, ...spec.tail } };
  reg(name, family, label, { len }, o => drawFish(S, o));
}
const bars = (G, us, w, col, edge) => us.map(u => { const p = (v, du = 0) => G.U(u + du, v); const d = sp([p(-1.5, -w / 2), p(-1.5, w / 2), p(0, w / 2 + 0.01), p(1.5, w / 2), p(1.5, -w / 2), p(0, -w / 2 - 0.01)]); return (edge ? strk(d, 1.1, edge) : '') + fillp(d, col); }).join('');
const stripes = (G, vs, w, col, u0 = 0.18, u1 = 1.05) => vs.map(v => fillp(tube([0, 0.25, 0.5, 0.75, 1].map(t => G.U(u0 + (u1 - u0) * t, v)), w, w * 0.6), col)).join('');

F('goldfish', 'Goldfish', 5, {
  main: '#ec8a2a', d: 0.56, peak: 0.38, top: 0.55, ped: 0.2, blunt: 0.5, tail: { t: 'veil', l: 9, h: 0.9 }, eyeR: 1.4, eyeV: -0.25, eyeU: 0.12,
  dorsal: [[0.3, 0.68, 0.45, 0.4, 'round']], anal: [[0.72, 0.88, 0.3, 0.3, 'round']], pelvic: [0.45, 0.4], scales: true,
  col: m => ({ body: m, fin: mix(m, '#f6d08a', 0.4), belly: mix(m, '#f6d08a', 0.5) }),
});
F('betta', 'Betta', 4, {
  main: '#2f55b8', d: 0.3, peak: 0.3, top: 0.5, ped: 0.35, tail: { t: 'veil', l: 14, h: 1.8 }, eyeR: 1.1, eyeV: -0.2,
  dorsal: [[0.45, 0.95, 0.9, 0.55, 'round']], anal: [[0.3, 0.98, 1.4, 0.7, 'round']], pelvic: [0.3, 0.8], mouth: 0.6,
  col: m => ({ body: m, fin: mix(m, '#c22e3a', 0.55), tail: mix(m, '#c22e3a', 0.4) }),
  tailMarks: (G, T, tl, tH) => [0.3, 0.55, 0.8].map(t => strk(sp([T(tl * t, -tH * 1.3), T(tl * t + 1, 0), T(tl * t, tH * 1.3)], false), 0.6, '#2a2a6a', 0.6)).join(''),
  marks: G => [0.3, 0.45, 0.6, 0.75].map(u => strk(sp([G.U(u, -0.8), G.U(u + 0.03, 0), G.U(u, 0.8)], false), 0.5, '#7aa0ff', 0.5)).join(''),
});
F('koi', 'Koi', 40, {
  main: '#f3efe4', d: 0.28, peak: 0.35, top: 0.55, ped: 0.22, tail: { t: 'fan', l: 5, h: 1 }, eyeR: 0.6, eyeV: -0.35, eyeU: 0.08,
  dorsal: [[0.3, 0.78, 0.25, 0.2, 'round']], anal: [[0.78, 0.88, 0.22, 0.2, 'round']], scales: true, mouth: 0.6,
  col: m => ({ body: m, fin: mix(m, '#ffffff', 0.4) }),
  marks: G => fillp(sp([G.U(0.0, -1.2), G.U(0.12, -1.2), G.U(0.16, 0.1), G.U(0.03, 0.4)]), '#e0502a') + fillp(sp([G.U(0.3, -1.3), G.U(0.6, -1.3), G.U(0.55, -0.1), G.U(0.42, 0.25), G.U(0.33, -0.2)]), '#e0502a') + fillp(sp([G.U(0.7, -1.3), G.U(0.85, -1.3), G.U(0.8, -0.3)]), '#e0502a') + dots([G.U(0.5, -0.6), G.U(0.66, 0.1), G.U(0.24, -0.6)], 0.7, '#26242a'),
  last: G => strk(sp([add2(G.U(0.02, 0.4), [0, 0]), add2(G.U(0.02, 0.4), [0.3, 1.2])], false), 0.6),
});
F('guppy', 'Guppy', 2.5, {
  main: '#a8aa98', d: 0.26, peak: 0.3, top: 0.5, ped: 0.35, tail: { t: 'round', l: 11, h: 1.9 }, eyeR: 1.3, eyeV: -0.2,
  dorsal: [[0.55, 0.85, 0.7, 0.6, 'round']], anal: [[0.75, 0.9, 0.3, 0.3, 'tri']], mouth: 0.5,
  col: m => ({ body: m, tail: '#e8832e', fin: '#e8a84e' }),
  tailMarks: (G, T, tl, tH) => dots([T(tl * 0.4, -tH * 0.3), T(tl * 0.7, tH * 0.4), T(tl * 0.8, -tH * 0.6), T(tl * 0.55, tH * 0.1)], 1.1, '#2f6fbf') + fillp(ep(...T(tl * 0.2, 0), 1.5, 1.2), '#26242a'),
  marks: G => fillp(ep(...G.U(0.55, 0.1), 1.6, 1), '#e8832e') + fillp(ep(...G.U(0.75, -0.2), 1.2, 0.8), '#3fa0c0'),
});
F('angelfish', 'Angelfish', 9, {
  main: '#d9d6c8', d: 0.82, peak: 0.42, top: 0.5, ped: 0.12, blunt: 0.7, noseY: -0.05, tail: { t: 'lunate', l: 6, h: 1.2 }, eyeR: 1.2, eyeV: -0.15, eyeU: 0.14, gill: 0.3,
  dorsal: [[0.2, 0.75, 0.95, 0.55, 'sail']], anal: [[0.3, 0.8, 0.95, 0.55, 'sail']], pelvic: [0.4, 1.3], pointy: true,
  col: m => ({ body: m, fin: mix(m, '#ffffff', 0.3) }),
  marks: G => bars(G, [0.17, 0.48, 0.8], 0.06, '#2a2730'),
  under: G => '',
});
F('striped-bass', 'Striped bass', 40, {
  main: '#c6ccce', d: 0.27, peak: 0.36, top: 0.48, ped: 0.24, tail: { t: 'fork', l: 6, h: 1 }, eyeR: 0.75, eyeV: -0.3, mouth: 1.4,
  dorsal: [[0.3, 0.52, 0.45, 0.2, 'spiny'], [0.58, 0.78, 0.4, 0.3, 'tri']], anal: [[0.7, 0.84, 0.35, 0.25, 'tri']],
  col: m => ({ body: m, back: '#5f7a78', belly: '#f1efe8', fin: '#9aa8a8' }),
  marks: G => stripes(G, [-0.7, -0.45, -0.2, 0.05, 0.3, 0.52], 0.32, '#3a4048', 0.24),
});
F('bluefish', 'Bluefish', 35, {
  main: '#9fbcb8', d: 0.25, peak: 0.38, top: 0.5, ped: 0.2, tail: { t: 'fork', l: 6.5, h: 1.1 }, eyeR: 0.85, eyeV: -0.25, mouth: 1.8, noseY: 0.25,
  dorsal: [[0.33, 0.45, 0.3, 0.2, 'spiny'], [0.5, 0.8, 0.35, 0.3, 'tri']], anal: [[0.55, 0.82, 0.3, 0.25, 'tri']],
  col: m => ({ body: '#e8ece6', back: '#3f7a8a', fin: '#8fb0b0', pect: '#2f5a6a' }),
  backV: 0.05,
  over: G => fillp(ep(...G.U(0.3, 0.05), 0.7, 0.6), '#26303a'),
});
F('summer-flounder', 'Summer flounder (fluke)', 30, {
  main: '#a8865a', d: 0.42, peak: 0.42, top: 0.5, ped: 0.15, blunt: 0.7, tail: { t: 'round', l: 4.5, h: 0.9 }, eyeR: 0.8, eyeV: -0.55, eyeU: 0.13, gill: 0.2, mouth: 1.4, noseY: 0,
  dorsal: [[0.08, 0.95, 0.14, 0.15, 'round']], anal: [[0.22, 0.95, 0.12, 0.15, 'round']], pelvic: false, pect: [0.24, -0.1, 0.18],
  col: m => ({ body: m, fin: mix(m, '#d9c3a0', 0.3) }),
  marks: G => [[0.4, -0.3], [0.6, 0.3], [0.78, -0.2], [0.35, 0.45], [0.55, -0.5], [0.85, 0.35]].map(([u, v]) => { const p = G.U(u, v); return fillp(ep(p[0], p[1], 1.1, 0.9), '#5a4030') + fillp(ep(p[0], p[1], 0.55, 0.45), '#d9c3a0'); }).join('')
    + dots([[0.3, 0], [0.48, 0.05], [0.7, 0.05], [0.62, -0.35], [0.9, -0.1], [0.45, -0.6]].map(([u, v]) => G.U(u, v)), 0.5, '#7a5a3a'),
  last: G => { const p = G.U(0.09, -0.25); return eye(p[0], p[1], 0.75, { iris: '#e9d9a0', pupil: 0.62 }); },
});
F('porgy', 'Porgy (scup)', 18, {
  main: '#cfcac0', d: 0.5, peak: 0.35, top: 0.55, ped: 0.15, blunt: 0.75, noseY: 0.3, tail: { t: 'fork', l: 5.5, h: 0.9 }, eyeR: 1, eyeV: -0.2, eyeU: 0.17, gill: 0.28,
  dorsal: [[0.3, 0.6, 0.38, 0.2, 'spiny'], [0.6, 0.85, 0.25, 0.3, 'tri']], anal: [[0.65, 0.88, 0.25, 0.25, 'tri']], pect: [0.33, 0.25, 0.45],
  col: m => ({ body: m, back: mix(m, '#8a8070', 0.4), fin: '#c8b8a8' }), backV: -0.3,
  marks: G => [-0.5, -0.2, 0.1, 0.4].map(v => strk(sp([0.2, 0.45, 0.7, 0.95].map(u => G.U(u, v)), false), 0.5, '#8a7a6a', 0.55)).join(''),
});
// American eel: a long tube with a fin fringe, lying in a gentle S.
reg('american-eel', 'fish', 'American eel', { len: 50 }, (o = {}) => {
  const c = o.color || '#6a6a3a';
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([12 - t * 30, -1.3 - Math.sin(t * Math.PI * 1.6) * 2.2 + t * 0.6]); }
  const wf = t => t < 0.04 ? 1.3 + t * 15 : 1.9 * (1 - Math.pow(t, 1.8) * 0.9);
  const body = tube(pts, 0, 0, { wf, capEnd: 0.4, capStart: 0.7 });
  const fin = tube(pts.slice(4), 0, 0, { wf: t => 2.9 * (1 - Math.pow(t, 1.6) * 0.85), capEnd: 0.6 });
  let s = sil([[fin, mix(c, '#a89a5a', 0.5)]]) + sil([[body, c]]);
  s += clip(body, fillp(tube(pts.map(p => [p[0], p[1] + 0.7]), 0, 0, { wf: t => wf(t) * 0.55 }), '#d8cf8a'));
  s += shp(sp([[9.6, -2.2], [8.4, -1.6], [8.6, -0.6, 1]]), mix(c, '#a89a5a', 0.4), IW * 0.8);
  s += strk(sp([[10.2, -2.1], [10.3, -1.4], [10.0, -0.7]], false), 0.6) + strk(pl([[12.6, -1.0], [11.3, -1.0]], false), 0.6);
  s += eye(11.5, -1.75, 0.32);
  return s;
});
F('carp', 'Common carp', 40, {
  main: '#b8923a', d: 0.33, peak: 0.36, top: 0.56, ped: 0.24, blunt: 0.6, tail: { t: 'fork', l: 5.5, h: 1 }, eyeR: 0.7, eyeV: -0.25, eyeU: 0.1, scales: true, mouth: 0.6,
  dorsal: [[0.33, 0.78, 0.28, 0.15, 'round']], anal: [[0.75, 0.86, 0.25, 0.2, 'tri']],
  col: m => ({ body: m, back: mix(m, '#4a4020', 0.4), belly: mix(m, '#f1e6c8', 0.5), fin: mix(m, '#8a5a3a', 0.4) }),
  last: G => { const n = G.U(0.01, 0.35); return strk(sp([n, add2(n, [-0.3, 1.0]), add2(n, [-0.1, 1.6])], false), 0.6) + strk(sp([add2(n, [-0.6, 0]), add2(n, [-0.9, 0.9])], false), 0.6); },
});
F('sand-tiger-shark', 'Sand tiger shark', 170, {
  main: '#9a8e7e', d: 0.22, peak: 0.42, top: 0.5, ped: 0.15, blunt: 0.55, noseY: -0.15, tail: { t: 'shark', l: 6, h: 1.6 }, eyeR: 0.4, eyeV: -0.3, eyeU: 0.08, gill: 0, mouth: 0, pointy: true,
  dorsal: [[0.36, 0.5, 0.55, 0.45, 'tri'], [0.62, 0.74, 0.5, 0.4, 'tri']], anal: [[0.76, 0.84, 0.28, 0.35, 'tri']], pelvic: [0.6, 0.35], pect: [0.24, 0.7, 0.32, 0.55],
  col: m => ({ body: m, belly: '#ece6d8', fin: mix(m, '#5a5248', 0.25), pect: mix(m, '#5a5248', 0.2) }),
  marks: G => dots([[0.4, -0.5], [0.55, -0.2], [0.7, -0.6], [0.48, 0.1], [0.82, -0.2], [0.62, 0.15], [0.35, -0.1]].map(([u, v]) => G.U(u, v)), 0.3, '#6a5a44'),
  over: G => [0.18, 0.2, 0.22, 0.24, 0.26].map(u => strk(pl([G.U(u, -0.25), G.U(u + 0.008, 0.35)], false), 0.55)).join('')
    + shp(sp([G.U(0.05, 0.6), G.U(0.13, 0.75), G.U(0.12, 0.95), G.U(0.04, 0.85)]), '#7a3a3a', 0.6)
    + [0.06, 0.08, 0.1, 0.12].map(u => { const p = G.U(u, 0.72); return shp(pl([add2(p, [-0.2, -0.1]), add2(p, [0.15, 0.7]), add2(p, [0.3, -0.1])]), '#f6f3ea', 0.4); }).join(''),
});
F('clownfish', 'Clownfish', 5, {
  main: '#ec7a2a', d: 0.48, peak: 0.36, top: 0.52, ped: 0.3, blunt: 0.7, tail: { t: 'round', l: 5.5, h: 0.9 }, eyeR: 1.3, eyeV: -0.2, eyeU: 0.14, gill: 0, mouth: 0.6,
  dorsal: [[0.28, 0.48, 0.35, 0.15, 'spiny'], [0.5, 0.88, 0.42, 0.2, 'round']], anal: [[0.62, 0.88, 0.4, 0.2, 'round']], pect: [0.3, 0.3, 0.4],
  col: m => ({ body: m, fin: m, tail: m }),
  marks: G => bars(G, [0.24, 0.55], 0.1, '#fbf7ea', '#26242a') + bars(G, [0.92], 0.05, '#fbf7ea', '#26242a'),
  tailMarks: (G, T, tl, tH) => fillp(pl([T(tl * 0.85, -9), T(tl * 2, -9), T(tl * 2, 9), T(tl * 0.85, 9)]), '#26242a'),
});

// Cownose ray: seen from a little above, wings spread, the notched "cow nose" in front.
reg('cownose-ray', 'fish', 'Cownose ray', { len: 60 }, (o = {}) => {
  const c = o.color || '#8a6a4a', sy = 0.42;
  const P = (x, y, k) => [x, -1.2 + y * sy, k ? 1 : 0];
  const body = sp([P(9.5, -1.5), P(10.5, 0, 1), P(9.5, 1.5), P(6.5, 3), P(4, 7.5), P(-1.5, 11.5, 1), P(-2.5, 7), P(-5, 3), P(-7, 1.2), P(-7.5, 0, 1), P(-7, -1.2), P(-5, -3), P(-2.5, -7), P(-1.5, -11.5, 1), P(4, -7.5), P(6.5, -3)]);
  const tail = tube([P(-7, 0), P(-14, 0.4), P(-22, 1.2)], 0.9, 0.2);
  let s = sil([[tail, mix(c, '#3a2a20', 0.2)], [body, c]]);
  s += clip(body, fillp(sp([P(-8, 12), P(12, 12), P(9, 2), P(0, 4), P(-6, 2)]), mix(c, '#3a2a20', 0.15)) + strk(sp([P(8.5, -1.2), P(9.2, 0), P(8.5, 1.2)], false), 0.6));
  s += strk(sp([P(6, -1.5), P(3, -1.8), P(-3, -1.2), P(-6, 0)], false), 0.6, INK, 0.6) + strk(sp([P(6, 1.5), P(3, 1.8), P(-3, 1.2), P(-6, 0)], false), 0.6, INK, 0.6);
  s += eye(...P(7.5, -1.9).slice(0, 2), 0.35) + eye(...P(7.5, 1.9).slice(0, 2), 0.35);
  return s;
});

// =========================================================================
// SEA — crustaceans, molluscs, echinoderms, jellies. Belly (or the lowest point) on y=0.
// =========================================================================
const mirror = pts => pts.map(([x, y, c]) => [-x, y, c]);
const legT = (pts, w, col) => [tube(pts, w, w * 0.7, { capEnd: 0.5 }), col];
const claw = (base, ang, len, w, col, tip) => { // a crab or lobster pincer: palm + fixed finger + movable finger
  const F_ = frame(base, ang);
  const palm = sp([[0, -w * 0.5], [len * 0.45, -w * 0.62], [len * 0.62, -w * 0.4], [len * 0.62, w * 0.35], [len * 0.4, w * 0.55], [0, w * 0.45]].map(F_));
  const fixed = sp([[len * 0.55, w * 0.05], [len * 0.85, w * 0.12], [len * 1.0, w * 0.32, 1], [len * 0.8, w * 0.36], [len * 0.55, w * 0.38]].map(F_));
  const moving = sp([[len * 0.55, -w * 0.4], [len * 0.82, -w * 0.38], [len * 1.02, -w * 0.05, 1], [len * 0.8, -w * 0.08], [len * 0.55, -w * 0.02]].map(F_));
  return { parts: [[fixed, tip || col], [moving, tip || col], [palm, col]], palm };
};

// Blue crab, seen from the front: the wide carapace with its long side spines, blue claws.
reg('blue-crab', 'sea', 'Blue crab', { len: 10 }, (o = {}) => {
  const c = o.color || '#6f7f6a', blue = '#4f7fc0', legc = mix(blue, '#8fb0d0', 0.3);
  let back = [], front = [];
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) { const x0 = k * (4 + i * 1.6), y0 = -4.2 + i * 0.3; back.push(legT([[x0, y0], [k * (7.5 + i * 1.8), -6.5 + i * 0.8], [k * (9.5 + i * 1.9), -0.2]], 0.9, i === 2 ? mix(legc, INK, 0.2) : legc)); }
    back.push(legT([[k * 4, -4.6], [k * 9.5, -8.5], [k * 11.2, -9.6]], 0.9, legc));
    back.push([ep(k * 11.4, -10, 1.3, 0.7, k * 30), legc]); // swimming paddles
  }
  const cara = sp([[-10.5, -6.2, 1], [-6.5, -7.6], [-3, -8.9], [0, -9.2], [3, -8.9], [6.5, -7.6], [10.5, -6.2, 1], [6, -5.2], [3, -3.8], [0, -3.6], [-3, -3.8], [-6, -5.2]]);
  let s = sil(back);
  // claws: arms reach forward and down toward the viewer, pincers meet in front
  for (const k of [-1, 1]) {
    const cl = claw([k * 3.4, -3.4], k > 0 ? 200 : -20, 4.6, 2.2, blue, '#c8402a');
    const arm = tube([[k * 4.5, -4.6], [k * 6.2, -2.6], [k * 4.2, -2.2]], 1.3, 1.5);
    front.push([arm, blue], ...cl.parts);
  }
  s += sil([[cara, c]]);
  s += clip(cara, fillp(sp([[-10, -6.5], [0, -10], [10, -6.5], [0, -6.8]]), mix(c, '#4a5a4a', 0.3)) + [-6, -3, 0, 3, 6].map(x => strk(pl([[x, -8.6 + Math.abs(x) * 0.2], [x * 0.9, -5]], false), 0.4, INK, 0.35)).join(''));
  for (let i = -3; i <= 3; i++) if (i) s += shp(pl([[i * 0.95 - 0.35, -3.75], [i * 0.95, -3.1, 1], [i * 0.95 + 0.35, -3.75]]), c, 0.5);
  for (const k of [-1, 1]) s += strk(pl([[k * 1.0, -3.9], [k * 1.5, -4.9]], false), 0.9) + eye(k * 1.55, -5.0, 0.5);
  s += sil(front, IW * 1.4);
  return s;
});

// American lobster, side view facing right: tail fan, segmented tail, carapace, big claws, antennae.
reg('lobster', 'sea', 'American lobster', { len: 25 }, (o = {}) => {
  const c = o.color || '#8a3e2a', dk = mix(c, INK, 0.3), acc = '#e0803a';
  let legs = [];
  for (let i = 0; i < 4; i++) { const x = 3.5 - i * 1.7; legs.push(legT([[x, -2.6], [x + 0.6, -1.6], [x - 0.4, 0]], 0.5, i % 2 ? dk : c)); }
  const segs = [];
  let s = sil(legs.map(([d, f]) => [d, mix(f, INK, 0.25)]));
  // tail: 6 segments from the carapace back, then the fan
  const tailD = sp([[-1, -4.6], [-5, -4.5], [-9, -3.9], [-12.2, -3.0], [-13.6, -1.9], [-12.2, -1.0], [-9, -1.6], [-5, -1.9], [-1, -2.0]]);
  const fan = sp([[-12.8, -2.8], [-15.8, -4.3, 1], [-16.6, -2.5], [-16.2, -0.4, 1], [-12.8, -1.2]]);
  const cara = sp([[-1.4, -4.8], [2.5, -5.3], [6, -4.9], [8.4, -4.0], [9.4, -3.6, 1], [8.2, -3.0], [6, -2.2], [2, -1.8], [-1.4, -2.0]]);
  s += sil([[fan, c], [tailD, c], [cara, c]]);
  s += clip(tailD, [-3.6, -6, -8.4, -10.6].map(x => strk(sp([[x + 0.4, -5], [x, -3.2], [x + 0.3, -1.4]], false), 0.55)).join('') + fillp(sp([[-1, -2.6], [-13, -1.9], [-13, 0], [-1, 0]]), mix(c, acc, 0.3)));
  s += strk(pl([[-12.8, -2], [-16.2, -2.5]], false), 0.5) + strk(pl([[-12.8, -2.2], [-15.6, -3.8]], false), 0.5);
  s += clip(cara, strk(sp([[3.5, -5.3], [3, -3.6], [3.4, -1.8]], false), 0.6) + dots([[5, -4.3], [6.5, -3.9], [1, -4.5], [-0.3, -3.6]], 0.25, dk));
  // antennae and claws
  s += strk(sp([[8.6, -3.9], [11, -8.5], [16, -11.5], [22, -11.8]], false), 1.0, acc) + strk(sp([[8.4, -3.7], [10.5, -7.5], [14, -9.4], [17, -9.6]], false), 0.9, acc);
  const big = claw([10.8, -4.6], 14, 11, 5.0, c, null), small = claw([10.4, -2.0], -4, 9, 3.4, dk, null);
  s += sil([...small.parts, [tube([[5.4, -2.2], [8.2, -1.4], [10.6, -2.0]], 1.3, 1.6), dk]]);
  s += sil([[tube([[6, -2.8], [8.6, -3.6], [11, -4.6]], 1.5, 2.0), c], ...big.parts]);
  s += clip(big.palm, dots([[12.5, -5.6], [13.8, -5.4], [14.6, -6.4], [12.6, -4.4], [15.4, -5.2], [16, -6.2]], 0.32, mix(c, '#ffffff', 0.25)));
  s += strk(pl([[8.3, -4.2], [8.9, -5.1]], false), 0.6) + eye(9.0, -5.2, 0.35);
  return s;
});

// Horseshoe crab, from above and a little behind: the helmet dome, the spiny hinged abdomen, the tail spike.
reg('horseshoe-crab', 'sea', 'Horseshoe crab', { len: 30 }, (o = {}) => {
  const c = o.color || '#8a6a44', sy = 0.5, Q = (x, y, k) => [x, -2.2 + y * sy, k ? 1 : 0];
  const dome = sp([Q(-1, -9.2, 1), Q(4, -8.6), Q(8, -6.2), Q(10, -2.5), Q(10.4, 0), Q(10, 2.5), Q(8, 6.2), Q(4, 8.6), Q(-1, 9.2, 1), Q(0.5, 4), Q(1, 0), Q(0.5, -4)]);
  const abd = sp([Q(0.8, -6.2, 1), Q(-3, -5.2), Q(-6.4, -2.6, 1), Q(-7, 0), Q(-6.4, 2.6, 1), Q(-3, 5.2), Q(0.8, 6.2, 1), Q(1.2, 0)]);
  const tel = tube([Q(-6, 0), Q(-13, 0.2), Q(-19.5, 0.6)], 1.0, 0.25, { sharp: true });
  let s = sil([[tel, mix(c, INK, 0.2)], [abd, mix(c, INK, 0.1)], [dome, c]]);
  s += clip(abd, [-1, -3, -5].map(x => strk(pl([Q(x, -4), Q(x, 4)], false), 0.4, INK, 0.4)).join(''));
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const p = Q(0.2 - i * 1.15, k * (6.1 - i * 0.62)); s += shp(pl([add2(p, [0.35, 0]), add2(p, [-0.2, k * 1.1 * sy], 1), add2(p, [-0.5, 0])]), mix(c, INK, 0.1), 0.5); }
  s += clip(dome, fillp(sp([Q(-2, -10), Q(4, -9.3), Q(9, -6), Q(10.8, 0), Q(9, 6), Q(4, 9.3), Q(-2, 10), Q(2, 5), Q(3.5, 0), Q(2, -5)]), mix(c, '#ffffff', 0.08))
    + strk(sp([Q(9.6, 0), Q(6, -2.4), Q(1.2, -2.6)], false), 0.5, INK, 0.5) + strk(sp([Q(9.6, 0), Q(6, 2.4), Q(1.2, 2.6)], false), 0.5, INK, 0.5) + strk(sp([Q(8, -5), Q(4, -6.8), Q(0.6, -6.4)], false), 0.5, INK, 0.5));
  s += eye(...Q(5, -5.2).slice(0, 2), 0.38) + eye(...Q(5, 5.2).slice(0, 2), 0.38);
  return s;
});

// Eastern oyster: a rough, ruffled, closed shell lying on its flat side.
reg('oyster', 'sea', 'Eastern oyster', { len: 6 }, (o = {}) => {
  const c = o.color || '#a89a86';
  const top = []; for (let i = 0; i <= 14; i++) { const t = i / 14, x = -6 + t * 12.6, y = -0.9 - Math.sin(Math.pow(t, 0.8) * Math.PI) * 3.0 - (i % 2 ? 0.35 : 0); top.push([x, y]); }
  const sh = sp([[-6, -0.8, 1], ...top.slice(1, 14), [6.6, -0.9, 1], [5.6, -0.2], [2, 0], [-3, 0], [-5.6, -0.2]]);
  let s = sil([[sh, c]]);
  let inner = '';
  for (let k = 1; k < 5; k++) { const f = 1 - k * 0.2; inner += fillp(sp([[-6, 0.5], ...top.map(([x, y]) => [x * (0.6 + f * 0.4) + 0.4 * (1 - f), -0.9 + (y + 0.9) * f]), [6.6, 0.5]]), mix(c, k % 2 ? '#6a6058' : '#e8e0d0', 0.3)); }
  inner += fillp(sp([[-6, 0.6], [-6, -0.9], [0, -1.3], [6.6, -0.9], [6.6, 0.6]]), mix(c, '#4a4440', 0.25));
  s += clip(sh, inner) + strk(sp([[-5.8, -0.8], [-3, -1.15], [-0.5, -0.95], [2, -1.35], [4.5, -0.85], [6.4, -0.95]], false), 0.7);
  return s;
});
// Quahog (hard clam): a rounded shell with growth rings and a purple margin.
reg('clam', 'sea', 'Quahog clam', { len: 5 }, (o = {}) => {
  const c = o.color || '#cfc6b4';
  const sh = sp([[-4.6, -1.0], [-3.6, -3.4], [-1.4, -4.6], [0.4, -5.0, 1], [2.4, -4.2], [4.4, -2.4], [4.8, -0.8], [3.6, -0.05], [0, 0.1], [-3.4, 0]]);
  let s = sil([[sh, c]]);
  let inner = fillp(sp([[-5, 0.5], [-4.5, -0.9], [0, -0.7], [4.9, -1.0], [5, 0.5]]), '#8a6a92');
  for (let i = 1; i < 5; i++) { const k = 1 - i * 0.18; inner += strk(sp([[-4.6 * k + 0.2, -0.9 * k], [-3.6 * k, -3.4 * k], [0.4, -5.0 * k], [4.4 * k, -2.4 * k], [4.8 * k, -0.8 * k]], false), 0.4, INK, 0.45); }
  s += clip(sh, inner) + strk(pl([[-4.2, -0.6], [4.6, -0.6]], false), 0.6);
  return s;
});
// Sea star (Forbes' sea star), lying flat, seen from above at an angle.
reg('sea-star', 'sea', 'Sea star', { len: 12 }, (o = {}) => {
  const c = o.color || '#d9783a', sy = 0.55, pts = [];
  for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * D2R, r = i % 2 ? 1.9 : 6; pts.push([Math.cos(a) * r + (i % 2 ? 0 : Math.sin(a) * 0.6), -3.4 + Math.sin(a) * r * sy, i % 2 ? 0 : 1]); }
  const body = sp(pts, true, 0.9);
  let s = sil([[body, c]]);
  let inner = fillp(sp(pts.map(([x, y, k]) => [x * 1.05, y + 0.7, k])), mix(c, '#7a2a1a', 0.35));
  inner += fillp(sp(pts.map(([x, y]) => [x * 0.92, -3.4 + (y + 3.4) * 0.92 - 0.25])), c);
  for (let i = 0; i < 10; i += 2) { const a = (-90 + i * 36) * D2R; for (let r = 1; r < 5.5; r += 1.1) inner += dots([[Math.cos(a) * r, -3.6 + Math.sin(a) * r * sy]], 0.28, '#f1d9b0'); }
  s += clip(body, inner) + circle(0, -3.6, 0.45, '#f1d9b0', { sw: 0.4 });
  return s;
});
// Lined seahorse, upright on its curled tail.
reg('seahorse', 'sea', 'Seahorse', { h: 9 }, (o = {}) => {
  const c = o.color || '#d9a43a';
  const spine = [[1.6, -2.6], [2.6, -1.2], [1.6, -0.2], [0.4, -0.8], [0.6, -2.4], [1.4, -4.4], [2.2, -7], [2.4, -9.5], [1.8, -12], [1.0, -13.6]];
  const wf = t => t < 0.35 ? 0.4 + t * 3.2 : t < 0.75 ? 1.5 + (t - 0.35) * 5.5 : 3.7 - (t - 0.75) * 9;
  const body = tube(spine, 0, 0, { wf, capEnd: 0.5, capStart: 0.6 });
  const belly = sp([[2.2, -4.8], [4.2, -6.4], [4.4, -9], [3.4, -10.6], [2, -9]]);
  const head = sp([[0.0, -13.4], [1.0, -15.2], [2.6, -15.4], [3.6, -14.4], [6.6, -13.9], [6.8, -13.1, 1], [3.8, -12.8], [2.4, -11.6], [0.6, -11.8]]);
  const coronet = sp([[1.0, -15.0], [1.0, -16.4, 1], [1.7, -15.6], [2.3, -16.6, 1], [2.6, -15.3]]);
  const fin = sp([[1.0, -8.4], [-1.2, -9.4], [-1.4, -7.6], [1.0, -7.0]]);
  let s = shp(fin, mix(c, '#ffffff', 0.35), IW) + sil([[body, c], [belly, c], [coronet, c], [head, c]]);
  let inner = '';
  for (let t = 0.12; t < 0.95; t += 0.07) { const p = sample(spine, 5)[Math.round(t * (spine.length - 1) * 5)]; inner += strk(pl([[p[0] - 2, p[1] - 0.2], [p[0] + 2.6, p[1] + 0.5]], false), 0.45, INK, 0.5); }
  inner += dots([[3.2, -7.6], [3.6, -9.2], [2.6, -8.6], [2.8, -6.4]], 0.3, '#f6f3ea');
  s += clip([body, belly], inner);
  s += strk(sp([[3.4, -13.4], [3.9, -12.8], [3.5, -12.2]], false), 0.5, INK, 0.6) + eye(2.6, -14.1, 0.55, { iris: '#e9d9a0' });
  return s;
});
// Common octopus, sitting: mantle up, eyes, arms curling out on the ground with suckers.
reg('octopus', 'sea', 'Octopus', { len: 40 }, (o = {}) => {
  const c = o.color || '#b8563a', dk = mix(c, INK, 0.25), lt = mix(c, '#f6e0c8', 0.55);
  const arm = (pts, w, col) => [tube(pts, w, 0.25, { capEnd: 0.5 }), col];
  const back = [arm([[-1, -4], [-6, -4.5], [-11, -3], [-14, -4.5], [-13.5, -6]], 2.2, dk), arm([[1.5, -4], [7, -4.6], [12, -3.4], [15.5, -5], [15, -6.6]], 2.2, dk), arm([[0, -4], [-3, -6], [-7.5, -7.5], [-9.5, -9.5], [-8, -10.5]], 1.8, dk)];
  const front = [arm([[-2, -3], [-7, -1.5], [-12, -0.6], [-17, -1.2], [-18.5, -2.8], [-17, -3.4]], 2.6, c), arm([[2, -3], [7, -1.2], [12, -0.6], [17, -1], [19.5, -2.6], [18, -3.6]], 2.6, c),
    arm([[-0.6, -2.5], [-3, -0.8], [-6, -0.6], [-8.5, -1.6], [-8, -3]], 2.2, c), arm([[0.8, -2.5], [3.5, -0.8], [6.5, -0.7], [8.4, -2], [7.6, -3.2]], 2.2, c)];
  const mantle = sp([[-3.2, -4], [-4.6, -8], [-4.2, -12.5], [-1.5, -15.4], [2.2, -15.2], [4.6, -12], [4.6, -8], [3.2, -4]]);
  const headD = sp([[-3.6, -2.6], [-4, -5.2], [0, -6.4], [4.2, -5.2], [3.6, -2.6], [0, -2]]);
  let s = sil(back) + sil(front);
  for (const [d] of front) s += '';
  // suckers along the visible undersides of the front arms
  s += dots([[-6, -0.9], [-9, -0.5], [-12, -0.35], [-15, -0.5], [6, -0.6], [9, -0.4], [12, -0.35], [15, -0.5], [-4, -0.5], [4, -0.45]], 0.38, lt);
  s += sil([[mantle, c], [headD, c]]);
  s += clip(mantle, dots([[-2, -10], [1.5, -12.5], [2.5, -9], [-1, -13], [0, -8]], 0.55, dk)) + strk(sp([[-3.4, -5.4], [0, -6.6], [3.6, -5.4]], false), 0.5, INK, 0.5);
  for (const k of [-1, 1]) s += fillp(ep(k * 2.2, -5.3, 1.2, 1.0), lt) + eye(k * 2.2 + 0.3, -5.3, 0.6, { iris: '#e9c96a', pupil: 0.5 });
  return s;
});
// Moon jellyfish: a translucent bell with four pink horseshoe gonads and a fringe of fine tentacles.
reg('moon-jellyfish', 'sea', 'Moon jellyfish', { len: 15 }, (o = {}) => {
  const c = o.color || '#dfe8ec';
  let s = '';
  for (let i = 0; i < 14; i++) { const x = -6.8 + i * 1.05; s += strk(sp([[x, -9.5], [x + 0.6, -6], [x - 0.3, -3.2], [x + 0.4, -0.5]], false), 0.45, '#9ab0bc', 0.8); }
  for (const x of [-1.6, 0, 1.6]) s += fillp(tube([[x, -10], [x + 0.8, -7], [x - 0.4, -4], [x + 0.6, -1.5]], 1.3, 0.6), '#e8c9d0', 0.85) + strk(tube([[x, -10], [x + 0.8, -7], [x - 0.4, -4], [x + 0.6, -1.5]], 1.3, 0.6), 0.5, INK, 0.5);
  const bell = sp([[-7.6, -9.4, 1], [-6.6, -12.6], [-3.6, -14.6], [0, -15.2], [3.6, -14.6], [6.6, -12.6], [7.6, -9.4, 1], [4, -10], [0, -10.2], [-4, -10]]);
  s += `<path d="${bell}" fill="${c}" opacity="0.88" stroke="${INK}" stroke-width="${sw(IW * 1.3)}" stroke-linejoin="round"/>`;
  for (const [x, y] of [[-3.4, -12.6], [-1.1, -13.4], [1.1, -13.4], [3.4, -12.6]]) s += strk(`M${f2(x - 0.9)} ${f2(y + 0.5)}A1 0.9 0 1 1 ${f2(x + 0.9)} ${f2(y + 0.5)}`, 0.8, '#d98aa8');
  s += strk(sp([[-6.4, -11.4], [-3, -10.9], [0, -10.8], [3, -10.9], [6.4, -11.4]], false), 0.4, INK, 0.4);
  return s;
});
// Purple sea urchin: a domed test bristling with spines.
reg('sea-urchin', 'sea', 'Sea urchin', { len: 5 }, (o = {}) => {
  const c = o.color || '#5a3a6a';
  let s = '';
  for (let i = 0; i < 26; i++) { const a = (-180 + i * 7.2) * D2R, b = [Math.cos(a) * 3, -2.0 + Math.sin(a) * 2.0], tip = [Math.cos(a) * 5.4, -2.0 + Math.sin(a) * 4.6]; if (tip[1] > -0.2) tip[1] = -0.2; s += strk(pl([b, tip], false), 0.75, INK) + strk(pl([b, tip], false), 0.4, mix(c, '#b89ac8', 0.4)); }
  const test = sp([[-3.2, -0.3], [-3.0, -2.4], [-1.6, -3.9], [0, -4.2], [1.6, -3.9], [3.0, -2.4], [3.2, -0.3], [0, 0]]);
  s += sil([[test, c]]) + clip(test, dots([[-1.5, -3], [0, -3.4], [1.5, -3], [-2.2, -1.6], [-0.7, -2], [0.8, -2], [2.2, -1.6]], 0.16, mix(c, '#d9c3e8', 0.5)));
  for (let i = 0; i < 9; i++) { const a = (-160 + i * 17.5) * D2R, b = [Math.cos(a) * 2.6, -1.8 + Math.sin(a) * 2.2], tip = [Math.cos(a) * 4.4, -1.8 + Math.sin(a) * 4]; s += strk(pl([b, tip], false), 0.75, INK) + strk(pl([b, tip], false), 0.4, mix(c, '#b89ac8', 0.4)); }
  return s;
});

// =========================================================================
// REPTILES AND AMPHIBIANS — a lizard drawer (centreline tube + sprawled legs), a turtle drawer,
// snakes (seen a little from above so the curves read), frogs and toads.
// =========================================================================
const wlist = arr => t => { for (let i = 1; i < arr.length; i++) if (t <= arr[i][0]) { const [t0, w0] = arr[i - 1], [t1, w1] = arr[i]; return w0 + (w1 - w0) * (t - t0) / (t1 - t0); } return arr[arr.length - 1][1]; };
// A sprawled reptile leg: hip -> knee (out and up) -> foot on the ground, with toes.
const rleg = (hip, fx, len, w, col, front, walk = 0, toes = 4) => {
  const foot = [fx + walk, 0], knee = [lerp(hip, foot, 0.5)[0] + (front ? 1 : -1) * len * 0.35, Math.min(hip[1], -len * 0.62)];
  const parts = [[tube([hip, knee, [foot[0], -w * 0.4]], w * 1.2, w * 0.8), col]];
  for (let i = 0; i < toes; i++) { const a = (front ? -20 : -35) + i * 22; parts.push([tube([[foot[0], -w * 0.4], add2([foot[0], -w * 0.4], [Math.cos(a * D2R) * w * 1.6, Math.min(0.15, Math.sin(a * D2R) * w * 0.6 + w * 0.35)])], w * 0.35, w * 0.25), col]); }
  return parts;
};
const LIZ = { yc: -3.2, xs: 4.2, sag: 0.4, tail: 12, nose: 9.8, wid: [[0, 0.3], [0.45, 1.8], [0.62, 3.2], [0.8, 3.8], [0.88, 2.6], [0.95, 2.4], [1, 1.2]], leg: 3.6, legW: 1.2, headR: [2.6, 1.5] };
function drawLizard(S, o = {}) {
  const C = S.col(o.color || S.main), walk = o.pose === 'walk';
  const yc = S.yc, xs = S.xs;
  const pts = [];
  const tl = S.tail;
  // tail tip -> hip -> mid -> shoulder -> neck -> nose
  const tc = S.tailCurve || [[-xs - tl, -0.5], [-xs - tl * 0.7, -0.6], [-xs - tl * 0.35, yc * 0.45]];
  pts.push(...tc, [-xs, yc], [0, yc + S.sag], [xs, yc], [xs + 2.4, yc - 0.5 - (S.neckUp || 0)], [S.nose, yc - 0.3 - (S.neckUp || 0)]);
  const body = tube(pts, 0, 0, { wf: wlist(S.wid), capEnd: 0.6, capStart: 0.4, per: 6 });
  const far = mix(C.body, INK, 0.3);
  const hipB = [-xs + 0.4, yc + 0.6], shB = [xs - 0.4, yc + 0.6];
  let s = '';
  if (S.under) s += S.under(C) || '';
  s += sil([...rleg(add2(hipB, [-0.6, -0.4]), -xs - 1.4, S.leg, S.legW, far, false, walk ? 1.4 : 0), ...rleg(add2(shB, [-0.6, -0.4]), xs - 1.6, S.leg, S.legW, far, true, walk ? -1.4 : 0)]);
  const parts = [[body, C.body]];
  if (S.silBack) parts.unshift(...S.silBack(C, pts));
  s += sil([...parts, ...rleg(hipB, -xs + 0.8, S.leg, S.legW, C.body, false, walk ? -1.4 : 0), ...rleg(shB, xs + 0.6, S.leg, S.legW, C.body, true, walk ? 1.4 : 0)]);
  let pat = '';
  if (C.belly) pat += fillp(tube(pts.map(([x, y]) => [x, y + 1.4]), 0, 0, { wf: t => wlist(S.wid)(t) * 0.55 }), C.belly);
  if (S.marks) pat += S.marks(C, pts) || '';
  s += clip(body, pat);
  // head: jaw line, nostril, eye
  const n = [S.nose, yc - 0.3 - (S.neckUp || 0)], hx = n[0] - S.headR[0] * 0.9;
  s += strk(sp([add2(n, [0.2, 0.35]), add2(n, [-S.headR[0] * 0.8, 0.45]), add2(n, [-S.headR[0] * 1.25, 0.1])], false), 0.6);
  s += dots([add2(n, [-0.15, -0.35])], 0.16, INK);
  if (S.over) s += S.over(C, pts, n) || '';
  s += eye(hx + S.headR[0] * 0.25, n[1] - S.headR[1] * 0.35, S.eyeR || 0.5, { iris: C.eye || '#d9b84a', pupil: S.pupil || 0.55 });
  return s;
}
function LZ(name, label, len, spec, family = 'reptile') {
  const S = { ...LIZ, ...spec };
  reg(name, family, label, { len }, o => drawLizard(S, o));
}

// Turtles: a dome shell, the head on its neck, stubby clawed legs (or flippers), a tail.
const TURT = { a: 10, h: 6, rear: 0.85, legC: null, neck: [[8, -3.2], [10.4, -3.8], [12, -3.8]], head: [1.8, 1.3], legLen: 2.6 };
function drawTurtle(S, o = {}) {
  const C = S.col(o.color || S.main), walk = o.pose === 'walk';
  const a = S.a, h = S.h, by = -1.6;
  const shell = sp([[-a, by, 1], [-a * 0.9, by - h * 0.5], [-a * 0.55, by - h * 0.92], [0, by - h], [a * 0.55, by - h * 0.92], [a * 0.92, by - h * 0.5], [a, by, 1], [a * 0.5, by + 0.4], [-a * 0.5, by + 0.4]]);
  const skin = C.skin, far = mix(skin, INK, 0.3);
  const leg = (x, col, f) => S.flipper
    ? [[sp([[x - 1.2, by - 0.6], [x + (f ? 4 : -3), by + 0.6], [x + (f ? 6.5 : -4.5), by + 1.6, 1], [x + (f ? 3 : -2), by + 1.8], [x, by + 0.8]]), col]]
    : [[tube([[x, by - 0.6], [x + (f ? 0.6 : -0.4) + (walk ? (f ? 1 : -1) : 0), -0.4]], S.legLen * 0.9, S.legLen * 0.8), col], [pl([[x - 0.8, -0.1], [x + 1.6, -0.1], [x + 1.4, 0], [x - 0.8, 0]]), col]];
  let s = sil([...leg(-a * 0.55, far, false), ...leg(a * 0.45, far, true)]);
  const neck = tube([[a * 0.5, by - 1.2], ...S.neck], S.head[1] * 1.7, S.head[1] * 1.5);
  const hp = S.neck[S.neck.length - 1];
  const headD = sp([add2(hp, [-S.head[0] * 0.6, -S.head[1]]), add2(hp, [S.head[0] * 0.6, -S.head[1] * 0.9]), add2(hp, [S.head[0] * 1.05, -S.head[1] * 0.1]), add2(hp, [S.head[0] * 0.8, S.head[1] * 0.75]), add2(hp, [-S.head[0] * 0.6, S.head[1] * 0.9])]);
  const tail = tube([[-a * 0.8, by - 0.8], [-a - (S.tail || 1.5), by + 0.2], [-a - (S.tail || 1.5) * 1.6, by + 1]], 1.4, 0.2, { sharp: true });
  s += sil([[tail, skin], [neck, skin], [headD, skin], ...leg(-a * 0.68, skin, false), ...leg(a * 0.62, skin, true)]);
  if (S.skinMarks) s += clip([neck, headD], S.skinMarks(C, hp));
  s += sil([[shell, C.shell]]);
  let pat = fillp(sp([[-a * 1.1, by + 1], [-a * 1.1, by - 0.9], [0, by - 1.3], [a * 1.1, by - 0.9], [a * 1.1, by + 1]]), C.rim || mix(C.shell, INK, 0.2));
  if (!S.noScutes) {
    for (const x of [-0.5, -0.17, 0.17, 0.5]) pat += strk(sp([[x * a, by - h * 1.1], [x * a * 1.1, by - h * 0.55], [x * a * 1.15, by - 1.0]], false), 0.6);
    pat += strk(sp([[-a, by - h * 0.45], [-a * 0.5, by - h * 0.62], [0, by - h * 0.66], [a * 0.5, by - h * 0.62], [a, by - h * 0.45]], false), 0.6);
  }
  if (S.shellMarks) pat += S.shellMarks(C, a, h, by) || '';
  s += clip(shell, pat) + strk(sp([[-a * 0.98, by - 0.8], [0, by - 1.25], [a * 0.98, by - 0.8]], false), 0.6);
  if (S.over) s += S.over(C, hp) || '';
  s += strk(sp([add2(hp, [S.head[0] * 1.0, S.head[1] * 0.1]), add2(hp, [S.head[0] * 0.2, S.head[1] * 0.35]), add2(hp, [-S.head[0] * 0.2, S.head[1] * 0.2])], false), 0.6);
  s += eye(hp[0] + S.head[0] * 0.2, hp[1] - S.head[1] * 0.3, S.eyeR || 0.42, { iris: C.eye, pupil: 0.6 });
  return s;
}
function TT(name, label, len, spec) { const S = { ...TURT, ...spec }; reg(name, 'reptile', label, { len }, o => drawTurtle(S, o)); }

TT('red-eared-slider', 'Red-eared slider', 15, {
  main: '#5a7a3a', a: 9, h: 4.6,
  col: m => ({ shell: m, skin: '#5f7a3e', rim: '#c9b84a' }),
  shellMarks: (C, a, h, by) => [-0.6, -0.3, 0, 0.3, 0.6].map(x => strk(sp([[x * a - 0.8, by - h * 0.85], [x * a, by - h * 0.5], [x * a + 0.6, by - 1.4]], false), 0.5, '#c9b84a', 0.8)).join(''),
  skinMarks: (C, hp) => fillp(tube([add2(hp, [-0.6, -0.1]), add2(hp, [-3.6, 0.3])], 0.9, 0.7), '#c8302a') + [0.6, 1.2].map(dy => strk(pl([add2(hp, [1.2, dy]), add2(hp, [-5, dy + 0.4])], false), 0.4, '#e2d26a')).join(''),
});
TT('snapping-turtle', 'Snapping turtle', 30, {
  main: '#5a5040', a: 10, h: 5.2, tail: 6, neck: [[8, -2.6], [10.2, -2.8], [11.8, -2.6]], head: [2.6, 1.9], eyeR: 0.45,
  col: m => ({ shell: m, skin: '#6a6450', rim: mix(m, '#2a2620', 0.3) }),
  shellMarks: (C, a, h, by) => [-0.5, -0.17, 0.17, 0.5].map(x => strk(sp([[x * a - 0.8, by - h * 0.95], [x * a, by - h * 1.08], [x * a + 0.8, by - h * 0.95]], false), 0.5, INK, 0.6)).join(''),
  over: (C, hp) => shp(sp([add2(hp, [2.2, -1.2]), add2(hp, [3.2, -0.4]), [...add2(hp, [2.9, 0.6]), 1], add2(hp, [2.2, 0.0])]), '#5a5444', 0.7)
    + [-11, -12.5, -14, -15.5].map((x, i) => shp(pl([[x, -2.6 + i * 0.25], [x - 0.5, -3.6 + i * 0.25, 1], [x - 1, -2.4 + i * 0.25]]), '#6a6450', 0.5)).join('')
    + [-9.2, -6, -2, 2, 6, 9.2].map(x => shp(pl([[x - 0.8, -1.8], [x + 0.1, -1.2 + 0.4, 1], [x + 0.8, -1.8]]), mix('#5a5040', '#2a2620', 0.3), 0.5)).join(''),
});
TT('box-turtle', 'Eastern box turtle', 9, {
  main: '#5a3e22', a: 8, h: 6.6, neck: [[7, -2.6], [8.6, -2.8], [9.6, -2.6]], head: [1.6, 1.2],
  col: m => ({ shell: m, skin: '#7a5a3a', rim: mix(m, '#2a2620', 0.3), eye: '#c8402a' }),
  shellMarks: (C, a, h, by) => [[-0.6, -0.6], [-0.3, -0.85], [0, -0.75], [0.3, -0.85], [0.6, -0.6], [-0.15, -0.45], [0.2, -0.4], [-0.45, -0.35], [0.5, -0.3]].map(([x, y]) => fillp(ep(x * a, by + y * h, 0.7, 0.45, 20), '#e8a83a')).join(''),
  skinMarks: (C, hp) => dots([add2(hp, [-0.6, -0.3]), add2(hp, [-1.6, 0.4]), add2(hp, [0.5, -0.6])], 0.35, '#e8a83a'),
});
TT('sea-turtle', 'Green sea turtle', 60, {
  main: '#6a5a3a', a: 10, h: 4.2, flipper: true, neck: [[8.6, -3.4], [10.6, -4.0], [12.2, -4.2]], head: [2.0, 1.5], tail: 0.6,
  col: m => ({ shell: m, skin: '#8a7a5a', rim: mix(m, '#2a2620', 0.3) }),
  shellMarks: (C, a, h, by) => [[-0.55, -0.55], [-0.2, -0.75], [0.2, -0.75], [0.55, -0.55], [0, -0.4]].map(([x, y]) => fillp(ep(x * a, by + y * h, 1.6, 0.9, 0), mix(C.shell, '#c9a86a', 0.35))).join(''),
  skinMarks: (C, hp) => [[-0.4, -0.5], [0.5, -0.6], [-1.4, 0.2], [0.2, 0.3], [-2.4, -0.5]].map(([x, y]) => strk(ep(hp[0] + x, hp[1] + y, 0.5, 0.35), 0.45, INK, 0.6)).join(''),
});

LZ('bearded-dragon', 'Bearded dragon', 30, {
  main: '#c9a06a', yc: -3.4, xs: 4.4, tail: 11, nose: 10.6, neckUp: 0.6, wid: [[0, 0.3], [0.4, 1.6], [0.56, 3.6], [0.75, 4.6], [0.86, 3.4], [0.93, 3.0], [1, 1.6]], leg: 3.8, legW: 1.3, headR: [2.8, 1.8],
  col: m => ({ body: m, belly: mix(m, '#f1e6c8', 0.5), eye: '#a8763e' }),
  marks: (C, pts) => [-3, -1, 1, 3].map(x => fillp(ep(x, -5.2, 0.9, 0.6), mix(C.body, '#7a5a3a', 0.35))).join(''),
  over: (C, pts, n) => shp(sp([add2(n, [-1.6, 0.6]), add2(n, [-2.6, 1.7]), add2(n, [-4.2, 1.5]), add2(n, [-4.6, 0.2])]), mix(C.body, '#3a2a1a', 0.5), 0.5) + [0, 1, 2, 3].map(i => shp(pl([add2(n, [-4.4 + i * 0.75, 1.4 + (i ? 0.2 : 0)]), add2(n, [-4.9 + i * 0.75, 2.3, 1]), add2(n, [-3.9 + i * 0.75, 1.5])]), mix(C.body, '#3a2a1a', 0.4), 0.45)).join('')
    + [-4, -2.6, -1.2, 0.2, 1.6, 3].map(x => shp(pl([[x - 0.4, -5.6 - (x > 0 ? 0 : 0)], [x, -6.4, 1], [x + 0.4, -5.6]]), C.body, 0.45)).join(''),
});
LZ('green-iguana', 'Green iguana', 90, {
  main: '#6aa04a', yc: -2.6, xs: 3, tail: 22, nose: 7.8, neckUp: 0.6, wid: [[0, 0.2], [0.55, 1.2], [0.68, 2.4], [0.8, 3.0], [0.88, 2.4], [0.94, 2.4], [1, 1.2]], leg: 3.0, legW: 0.9, headR: [2.2, 1.5],
  tailCurve: [[-25, -0.4], [-17, -0.6], [-8, -1.2]],
  col: m => ({ body: m, belly: mix(m, '#e8e0a0', 0.4), eye: '#c9a03a' }),
  marks: (C, pts) => [-22, -19, -16, -13, -10, -7].map(x => fillp(pl([[x, -3], [x + 1.2, -3], [x + 1.2, 0], [x, 0]]), mix(C.body, '#3a3a2a', 0.45))).join(''),
  silBack: (C) => [[sp([[6.4, -2.2], [5.6, -0.8], [4.6, -0.4, 1], [3.8, -1.8]]), mix(C.body, '#a8c070', 0.3)]],
  over: (C, pts, n) => [-4.4, -3.4, -2.4, -1.4, -0.4, 0.6, 1.6, 2.6, 3.6, 4.6].map(x => shp(pl([[x - 0.3, -4.0 - (x > 3 ? 0.4 : 0)], [x, -5.0 - (x > 3 ? 0.4 : 0), 1], [x + 0.3, -4.0 - (x > 3 ? 0.4 : 0)]]), mix(C.body, '#3a5a2a', 0.2), 0.45)).join('')
    + fillp(ep(5.6, -1.6, 0.6, 0.6), '#d9d4b0'),
});
LZ('leopard-gecko', 'Leopard gecko', 13, {
  main: '#ecc45a', yc: -2.6, xs: 3.4, tail: 7, nose: 8.6, wid: [[0, 0.5], [0.15, 2.4], [0.38, 2.8], [0.48, 2.0], [0.6, 3.0], [0.8, 3.4], [0.88, 2.6], [0.95, 2.6], [1, 1.4]], leg: 2.8, legW: 1.0, headR: [2.6, 1.6], eyeR: 0.65, pupil: 0.3,
  col: m => ({ body: m, belly: '#f3ead0', eye: '#9a9a8a' }),
  marks: (C, pts) => dots([[-8, -2.4], [-6.5, -1.6], [-5, -2.6], [-3, -3.6], [-1.5, -3.2], [0.5, -3.8], [2, -3.2], [3.6, -3.6], [5.4, -3.2], [7, -3.0], [-9.4, -1.6], [-2.2, -4.2], [1.2, -4.4]], 0.4, '#3a3226')
    + [-10.5, -8.5, -6.2].map(x => fillp(pl([[x, -4], [x + 0.6, -4], [x + 0.6, 0], [x, 0]]), '#f6f3ea')).join(''),
});
LZ('red-backed-salamander', 'Red-backed salamander', 5, {
  main: '#5a5a5a', yc: -1.4, xs: 3.2, tail: 8, nose: 6.4, sag: 0.1, wid: [[0, 0.2], [0.45, 1.3], [0.6, 1.8], [0.85, 1.9], [0.92, 1.6], [0.97, 1.6], [1, 0.9]], leg: 1.4, legW: 0.55, headR: [1.6, 0.9], eyeR: 0.42,
  tailCurve: [[-11.5, -0.4], [-9, -0.6], [-5.5, -1.2]],
  col: m => ({ body: m, belly: '#c9c4b8', eye: '#2a2622' }),
  marks: (C, pts) => fillp(tube(pts.slice(1, -1).map(([x, y]) => [x, y - 0.55]), 0, 0, { wf: t => 0.9 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.9) + 0.1 }), '#c0482a') + dots([[-2, -0.7], [1, -0.8], [3, -0.7], [-5, -0.8]], 0.18, '#e9e4d8'),
}, 'amphibian');

// Snakes: the body lies in S-curves on the ground, seen from a little above (y squashed).
function drawSnake(S, o = {}) {
  const C = S.col(o.color || S.main), sq = 0.42, W = S.w;
  const raw = S.path.map(([x, z]) => [x, -W * 0.5 - z * sq]);
  const wf = t => W * (t < 0.04 ? 0.6 + t * 10 : t > 0.6 ? 1 - Math.pow((t - 0.6) / 0.4, 1.4) * 0.92 : 1);
  const pts = raw.slice().reverse(); // tail first, head last
  const body = tube(pts, 0, 0, { wf: t => wf(1 - t), capEnd: 0.9, capStart: 0.3, per: 7 });
  const headP = raw[0], hd = sp([add2(headP, [-W * 0.7, -W * 0.55]), add2(headP, [W * 0.6, -W * 0.65]), add2(headP, [W * 1.25, -W * 0.2]), add2(headP, [W * 1.1, W * 0.35]), add2(headP, [-W * 0.7, W * 0.5])]);
  let s = sil([[body, C.body], [hd, C.head || C.body]]);
  let pat = '';
  if (C.belly) pat += fillp(tube(pts.map(([x, y]) => [x, y + W * 0.55]), 0, 0, { wf: t => wf(1 - t) * 0.5 }), C.belly);
  if (S.marks) pat += S.marks(C, pts, W, wf) || '';
  s += clip([body, hd], pat);
  s += strk(sp([add2(headP, [W * 1.15, W * 0.12]), add2(headP, [W * 0.3, W * 0.22]), add2(headP, [-W * 0.2, W * 0.12])], false), 0.55);
  s += eye(headP[0] + W * 0.35, headP[1] - W * 0.2, W * 0.2, { iris: C.eye, pupil: 0.6 });
  if (o.pose !== 'still') s += strk(sp([add2(headP, [W * 1.2, W * 0.15]), add2(headP, [W * 2.0, W * 0.2]), add2(headP, [W * 2.4, -W * 0.05])], false), 0.5, '#c8302a') + strk(pl([add2(headP, [W * 2.0, W * 0.2]), add2(headP, [W * 2.4, W * 0.45])], false), 0.5, '#c8302a');
  return s;
}
const SN_PATH = [[12, 2], [8, 3.6], [4, 2], [0, -1.6], [-4, -3.2], [-8, -1.2], [-11, 2.2], [-14.5, 3.4], [-18, 1.2], [-20, -1]];
reg('garter-snake', 'reptile', 'Garter snake', { len: 40 }, o => drawSnake({ main: '#3a4a32', w: 1.3, path: SN_PATH, col: m => ({ body: m, belly: '#c9c48a', eye: '#3a3226' }),
  marks: (C, pts, W, wf) => fillp(tube(pts.map(([x, y]) => [x, y - W * 0.02]), 0, 0, { wf: t => wf(1 - t) * 0.22 }), '#e3d25a') + fillp(tube(pts.map(([x, y]) => [x, y + W * 0.34]), 0, 0, { wf: t => wf(1 - t) * 0.14 }), '#c9c48a') }, o));
reg('ball-python', 'reptile', 'Ball python', { len: 70 }, o => drawSnake({ main: '#5a3e26', w: 2.6, path: SN_PATH.map(([x, z]) => [x * 1.1, z * 1.3]), col: m => ({ body: m, head: m, belly: '#e8dcc0', eye: '#2a2622' }),
  marks: (C, pts, W) => { let s = ''; const ss = sample(pts, 7); for (let i = 3; i < ss.length - 4; i += 4) { const p = ss[i]; s += fillp(ep(p[0], p[1] - W * 0.12, W * 0.7, W * 0.32, 0), '#c9a26a') + fillp(ep(p[0] + 0.1, p[1] - W * 0.12, W * 0.28, W * 0.14), '#5a3e26'); } return s; } }, o));

// Frogs and toads, sitting: sloped body, eye bulge, tympanum, folded hind leg, straight front leg.
function drawFrog(S, o = {}) {
  const C = S.col(o.color || S.main);
  const body = sp([[-5.6, -1.2], [-5.4, -3.8], [-3.2, -6.2], [0.6, -7.6], [3.4, -7.4], [5.6, -6.2], [6.8, -5.0], [6.4, -4.3], [4.2, -3.8], [3.4, -2.2], [0, -0.6], [-3.6, -0.3]]);
  const bulge = ep(2.8, -7.6, 1.5, 1.2);
  const far = mix(C.body, INK, 0.3);
  const thigh = ep(-3.0, -2.4, 3.6, 2.0, 25), shin = tube([[-5.8, -2.2], [-1.6, -1.0], [1.0, -0.4]], 1.6, 1.3);
  const foot = sp([[0.6, -0.9], [3.6, -0.6], [4.6, 0, 1], [3, 0.0], [0.6, 0]]);
  const arm = tube([[2.6, -3.4], [3.8, -1.6], [4.0, -0.2]], 1.1, 0.9), hand = sp([[3.2, -0.5], [5.4, -0.3], [5.4, 0, 1], [3.2, 0]]);
  let s = sil([[tube([[2.2, -3.4], [2.9, -0.2]], 1.0, 0.8), far], [pl([[2.3, -0.5], [4.2, -0.2], [4.2, 0], [2.3, 0]]), far]]);
  s += sil([[body, C.body], [bulge, C.body]]);
  let pat = fillp(sp([[-4, 0.5], [-3.5, -1.4], [0, -2], [3.6, -3.2], [6.6, -4.6], [7, 0.5]]), C.belly);
  if (S.marks) pat += S.marks(C) || '';
  s += clip([body], pat);
  s += sil([[shin, C.body], [foot, C.body], [thigh, C.body]], IW * 1.3);
  s += clip([thigh, shin], (S.legMarks ? S.legMarks(C) : '') + fillp(sp([[-6, -1.0], [0, -0.6], [1, 0.4], [-6, 0.4]]), mix(C.belly, C.body, 0.3)));
  s += sil([[arm, C.body], [hand, C.body]], IW * 1.3);
  s += strk(sp([[6.6, -4.7], [4.6, -4.4], [3.0, -4.9]], false), 0.6);
  if (S.tymp) s += circle(0.9, -5.4, S.tymp, mix(C.body, '#3a3226', 0.25), { sw: 0.5 }) + circle(0.9, -5.4, S.tymp * 0.4, mix(C.body, '#3a3226', 0.4), { sw: 0 });
  if (S.over) s += S.over(C) || '';
  s += eye(3.0, -7.7, 0.95, { iris: C.eye, pupil: 0.5 });
  return s;
}
reg('bullfrog', 'amphibian', 'American bullfrog', { len: 9 }, o => drawFrog({ main: '#6a8a3a', tymp: 1.3, legMarks: C => [-4.4, -3, -1.6].map(x => fillp(tube([[x, -4.2], [x + 0.6, -0.6]], 0.6, 0.5), mix(C.body, '#2a3a1a', 0.35))).join(''), col: m => ({ body: m, belly: '#e3dcaa', eye: '#c9a03a' }),
  marks: C => dots([[-2.6, -4.6], [-0.6, -6.2], [-4, -2.6], [-2, -2], [1.6, -1.2], [-4.2, -3.6]], 0.45, mix(C.body, '#2a3a1a', 0.4)) + fillp(sp([[3, -6.2], [5.4, -6.1], [6.6, -5.1], [4, -5]]), mix(C.body, '#a8c060', 0.4)) }, o));
reg('american-toad', 'amphibian', 'American toad', { len: 5 }, o => drawFrog({ main: '#8a6a44', tymp: 0, legMarks: C => dots([[-4.6, -2.6], [-3, -3.2], [-2, -1.6], [-0.4, -0.9], [-5.2, -1.6]], 0.42, '#5a3e26'), col: m => ({ body: m, belly: '#d9c8a0', eye: '#c9a03a' }),
  marks: C => dots([[-2.6, -4.6], [-0.6, -6.2], [-4, -2.6], [-2, -2], [1.6, -1.2], [-4.2, -3.6], [-1.6, -5.4], [0.4, -4], [-3.2, -1.2], [-0.4, -1.8]], 0.5, '#5a3e26') + dots([[-2.4, -4.8], [-0.4, -6.4], [-4, -2.8], [-1.4, -5.6], [0.6, -4.2]], 0.22, '#c8703a'),
  over: C => fillp(ep(0.4, -5.8, 1.6, 0.75, 20), mix(C.body, '#c9a06a', 0.35)) + strk(ep(0.4, -5.8, 1.6, 0.75, 20), 0.5) }, o));

// =========================================================================
// INSECTS AND OTHER SMALL THINGS — one bug drawer. Canonical body is about 20 long, head to the
// right, feet on y=0; each bug is scaled so its body (not antennae or legs) has its true length.
// Parts: legs (near and far, jointed, optional spines), body segments, folded or raised wings,
// antennae (thread | elbow | club | feather | bristle), eyes (simple or compound).
// =========================================================================
const fuzz = (cx, cy, rx, ry, n = 22, amp = 0.12, rot = 0) => { const pts = []; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, k = i % 2 ? 1 + amp : 1; pts.push(add2([cx, cy], rotv([rx * k * Math.cos(t), ry * k * Math.sin(t)], rot))); } return sp(pts); };
const clear = (d, w = IW * 0.8) => `<path d="${d}" fill="#eef4f6" fill-opacity="0.72" stroke="${INK}" stroke-width="${sw(w)}" stroke-linejoin="round"/>`;
function antenna(a, col) {
  const w = a.w ?? 0.55, d = sp(a.pts, false);
  let s = strk(d, w + 0.9, INK) + strk(d, w, col);
  const e = a.pts[a.pts.length - 1], p = a.pts[a.pts.length - 2];
  if (a.t === 'club') s += shp(ep(e[0], e[1], a.r || 0.9, (a.r || 0.9) * 0.6, -Math.atan2(e[1] - p[1], e[0] - p[0]) / D2R), col, 0.6);
  if (a.t === 'feather') { const c = sample(a.pts, 4); for (let i = 1; i < c.length - 1; i++) { const q = c[i], n = c[i + 1], dx = n[0] - q[0], dy = n[1] - q[1], l = Math.hypot(dx, dy) || 1, f = (a.r || 1.2) * Math.sin(i / c.length * Math.PI); s += strk(pl([add2(q, [dy / l * f - dx / l * f * 0.6, -dx / l * f - dy / l * f * 0.6]), q, add2(q, [-dy / l * f - dx / l * f * 0.6, dx / l * f - dy / l * f * 0.6])], false), 0.4); } }
  return s;
}
function drawBug(S, o = {}) {
  const C = S.col(o.color || S.main);
  const fly = o.pose === 'fly' && S.fly, walk = o.pose === 'walk';
  const lift = fly ? (S.lift ?? 5) : 0, U = p => (p[2] ? [p[0], p[1] - lift, 1] : [p[0], p[1] - lift]);
  const legC = C.leg || C.body, lw = S.lw ?? 0.55;
  const legParts = (far) => (S.legs || []).flatMap(([hx, hy, fx, ku, lo = {}], i) => {
    const dx = far ? (lo.fdx ?? S.fdx ?? 0.9) : 0, col = far ? mix(legC, INK, 0.35) : legC, w = lo.w ?? lw;
    const hip = U([hx + dx * 0.4, hy]);
    let foot = [fx + dx + (walk ? ((i + (far ? 1 : 0)) % 2 ? 1 : -1) * (S.stride ?? 1.2) : 0), -w * 0.3];
    if (fly) foot = [hip[0] + (fx - hx) * 0.45, hip[1] + Math.max(2, ku * 0.9)];
    const knee = lo.knee ? U(lo.knee) : [(hip[0] + foot[0]) / 2 + (lo.kx || 0), Math.min(hip[1], foot[1]) - (fly ? ku * 0.2 : ku)];
    const tend = [foot[0] + (lo.tars ?? (fx >= hx ? 1 : -1)) * w * 2.6, fly ? foot[1] + 0.6 : 0];
    const parts = [[tube([hip, knee], (lo.thick || 1.3) * w * 1.3, w * 1.05), col], [tube([knee, foot], w, w * 0.75), col]];
    if (!lo.noTars) parts.push([tube([foot, tend], w * 0.6, w * 0.4), col]);
    return parts;
  });
  const spines = far => S.spines ? (S.legs || []).map(([hx, hy, fx, ku]) => { if (far) return ''; const hip = U([hx, hy]); const foot = [fx, 0]; const knee = [(hip[0] + foot[0]) / 2, Math.min(hip[1], 0) - ku]; let t = ''; for (let j = 1; j < 4; j++) { const q = lerp(knee, foot, j / 4); t += strk(pl([q, add2(q, [0.7, -0.4])], false), 0.4); } return t; }).join('') : '';
  let s = '';
  if (S.wingsBack) s += S.wingsBack(C, U, fly) || '';
  s += sil(legParts(true), IW * 1.2);
  const segs = S.segs(C, U);
  for (const layer of segs) s += sil(layer.parts, layer.ow ?? IW * 1.4) + (layer.marks ? clip(layer.parts.map(p => p[0]), layer.marks) : '');
  if (S.wingsMid) s += S.wingsMid(C, U, fly) || '';
  s += sil(legParts(false), IW * 1.2) + spines(false);
  if (S.wingsFront) s += S.wingsFront(C, U, fly) || '';
  if (S.over) s += S.over(C, U, fly) || '';
  for (const a of S.ants ? S.ants(C, U) : []) s += antenna(a, a.c || C.ant || INK);
  if (S.eye) { const [x, y, r, kind] = S.eye; const p = U([x, y]); s += kind === 'compound' ? shp(ep(p[0], p[1], r, r * 1.1, 0), C.eye || '#2a2622', 0.6) + circle(p[0] + r * 0.3, p[1] - r * 0.4, r * 0.28, '#fff', { sw: 0 }) : eye(p[0], p[1], r); }
  return s;
}
function BUG(name, label, blen, spec, family = 'insect') {
  const S = { ...spec };
  reg(name, family, label, { k: blen / S.blen }, o => drawBug(S, o), S.fly ? { fly: true } : {});
}
const E = (cx, cy, rx, ry, rot = 0) => ep(cx, cy, rx, ry, rot);
const bands = (xs, w, y0, y1, col) => xs.map(x => fillp(pl([[x, y0], [x + w, y0], [x + w * 0.6, y1], [x - w * 0.4, y1]]), col)).join('');

// --- cockroaches ---
const roach = (main, pron, rim, extra = () => '') => ({
  main, blen: 23, spines: true, lw: 0.55, stride: 1.4,
  legs: [[7, -1.6, 11.5, 2.2, { tars: 1 }], [4.4, -1.6, 2.6, 2.8], [2, -1.6, -8.5, 3.4, { tars: -1 }]],
  col: m => ({ body: m, leg: mix(m, '#c8925a', 0.35), ant: mix(m, '#3a1a0a', 0.3) }),
  segs: (C, U) => [
    { parts: [[sp([[-12, -1.6], [-6, -1.2], [2, -1.2], [5, -1.8], [-4, -2.6]].map(U)), mix(C.body, INK, 0.3)]] },
    { parts: [[sp([[-12.6, -2.4, 1], [-9, -4.2], [-2, -5.0], [4, -4.8], [6, -3.2], [3, -1.6], [-6, -1.4]].map(U)), C.body]],
      marks: strk(sp([[5.6, -4.6], [-2, -3.6], [-12.4, -2.4]].map(U), false), 0.5, INK, 0.6) + strk(sp([[-1, -4.9], [-4, -3.8], [-9, -3.0]].map(U), false), 0.4, '#ffffff', 0.25) },
    { parts: [[E(...U([10.4, -1.8]), 1.4, 1.2, -30), mix(C.body, INK, 0.2)]] },
    { parts: [[sp([[4.6, -4.4], [7, -5.4], [9.6, -4.6], [10.6, -2.8], [8.6, -1.6], [5, -2.0]].map(U)), pron]], marks: fillp(sp([[5.6, -3.8], [7.3, -4.7], [9, -3.9], [8.4, -2.6], [6, -2.6]].map(U)), rim) + extra(U) },
  ],
  over: (C, U) => strk(pl([U([-12.4, -2.4]), U([-14.2, -1.8])], false), 0.6) + strk(pl([U([-12.4, -2.0]), U([-14, -0.9])], false), 0.6),
  ants: (C, U) => [{ pts: [[11.2, -2.4], [14, -5.6], [19, -7.6], [26, -7.2]].map(U), w: 0.4 }, { pts: [[11, -2.6], [13, -6.6], [17, -10], [23, -11.2]].map(U), w: 0.4 }],
  eye: [10.4, -2.3, 0.45, 'compound'],
});
BUG('cockroach', 'American cockroach', 2.5, roach('#7a3a1e', '#d9b070', '#6a2e16'));
// the German cockroach: paler, with two dark stripes down its pronotum
BUG('german-cockroach', 'German cockroach', 0.9, roach('#b8864a', '#d9c08a', '#d9c08a', U => [-0.7, 0.7].map(d => fillp(tube([[7.4 + d, -5.2], [7.2 + d * 1.2, -2.0]].map(U), 0.9, 0.7), '#3a2a1e')).join('')));

// --- ant ---
BUG('ant', 'Ant', 0.45, {
  main: '#2a2224', blen: 20, lw: 0.55, stride: 1.4,
  legs: [[3.6, -3.0, 8.6, 2.2, { tars: 1 }], [2.2, -3.0, 2.2, 2.8], [0.8, -3.0, -5.6, 3.2, { tars: -1 }]],
  col: m => ({ body: m, leg: mix(m, '#5a4a40', 0.3), ant: m }),
  segs: (C, U) => [{ parts: [[E(...U([-6, -4.0]), 4.2, 3.2, 8), C.body], [E(...U([-1.6, -3.8]), 0.9, 1.3), C.body], [E(...U([2.2, -4.0]), 3.0, 1.4, 12), C.body], [E(...U([7.4, -4.8]), 2.4, 2.1, -10), C.body]],
    marks: [-7.5, -5.5].map(x => strk(sp([[x, -7], [x - 0.3, -4], [x, -1]].map(U), false), 0.4, '#ffffff', 0.25)).join('') + fillp(E(...U([-6.6, -6]), 1.6, 0.6, 10), '#ffffff', 0.18) }],
  over: (C, U) => strk(sp([[9.4, -3.8], [10.6, -3.2], [10.2, -2.6]].map(U), false), 0.6),
  ants: (C, U) => [{ pts: [[8.4, -6.4], [9.0, -8.4], [9.6, -10.4], [11, -9.8], [12.6, -9.0]].map(U), w: 0.45 }],
  eye: [8.2, -5.0, 0.5, 'compound'],
});

// --- bees and wasps ---
const beeWings = (vein = '#5a5a5a') => ({
  wingsBack: (C, U, fly) => clear(sp((fly ? [[1, -6], [-2, -14], [-6, -15], [-6.5, -12], [-1, -6]] : [[1.4, -6.2], [-4, -8.8], [-10, -9.2], [-10.8, -7.6], [-2, -6]]).map(U))),
  wingsFront: (C, U, fly) => { const d = sp((fly ? [[2, -6], [0, -15], [-4.5, -17], [-5.5, -14], [-0.5, -6]] : [[2, -6], [-3, -9.6], [-11, -10.6], [-12.2, -8.4], [-3, -6.4]]).map(U)); return clear(d) + clip(d, strk(sp((fly ? [[1, -7], [-1.6, -12], [-3, -15]] : [[1, -7], [-4, -8.6], [-10, -9.2]]).map(U), false), 0.4, vein, 0.6)); },
});
BUG('honeybee', 'Honeybee', 0.8, {
  main: '#d9a03a', blen: 20, lw: 0.55, fly: true, lift: 6, ...beeWings(),
  legs: [[4.4, -3.2, 8.4, 2.4, { tars: 1 }], [2.6, -3.2, 2.2, 3.0], [0.8, -3.2, -5, 3.6, { tars: -1, thick: 1.6 }]],
  col: m => ({ body: m, leg: '#3a2a20', ant: '#2a2220' }),
  segs: (C, U) => [
    { parts: [[sp([[-11, -3.6, 1], [-9, -6.8], [-4, -7.8], [0.6, -6.6], [1, -3.4], [-4, -1.6], [-9, -2.2]].map(U)), C.body]], marks: bands([-8.4, -5.4, -2.6], 1.3, -9, -1, '#2f2622') },
    { parts: [[fuzz(...U([3.4, -5.2]), 3.0, 2.6, 22, 0.1), '#8a6a3a']] },
    { parts: [[E(...U([7.6, -5.0]), 1.8, 2.2, -15), '#2f2622']] },
  ],
  over: (C, U, fly) => fly ? '' : fillp(E(...U([-1.6, -1.4]), 1.0, 0.8), '#efc63a') + strk(pl([U([-11, -3.6]), U([-12.4, -3.4])], false), 0.6),
  ants: (C, U) => [{ pts: [[8.4, -6.6], [9.4, -9], [11.4, -9.6]].map(U), w: 0.5 }],
  eye: [7.6, -5.6, 1.0, 'compound'],
});
BUG('bumblebee', 'Bumblebee', 1.3, {
  main: '#efc63a', blen: 20, lw: 0.6, fly: true, lift: 6, ...beeWings(),
  legs: [[4.6, -3.4, 8.6, 2.4, { tars: 1 }], [2.6, -3.4, 2.2, 3.0], [0.6, -3.4, -5, 3.6, { tars: -1, thick: 1.6 }]],
  col: m => ({ body: m, leg: '#26221f', ant: '#26221f' }),
  segs: (C, U) => [
    { parts: [[fuzz(...U([-4.6, -5.0]), 6.6, 4.4, 44, 0.035), '#26221f']], marks: fillp(pl([[-6, -12], [-2.6, -12], [-2.6, 2], [-6, 2]].map(U)), C.body) + fillp(pl([[-14, -12], [-9.6, -12], [-9.6, 2], [-14, 2]].map(U)), '#f3efe4') },
    { parts: [[fuzz(...U([3.6, -5.6]), 3.6, 3.4, 34, 0.045), C.body]], marks: fillp(pl([[1.6, -12], [4.6, -12], [4.6, 2], [1.6, 2]].map(U)), '#26221f') },
    { parts: [[E(...U([7.8, -5.0]), 1.8, 2.2, -15), '#26221f']] },
  ],
  ants: (C, U) => [{ pts: [[8.6, -6.6], [9.4, -9], [11.4, -9.6]].map(U), w: 0.5 }],
  eye: [7.9, -5.6, 0.9, 'compound'],
});
BUG('yellowjacket', 'Yellowjacket', 0.8, {
  main: '#efc020', blen: 20, lw: 0.5, fly: true, lift: 6,
  wingsBack: (C, U, fly) => clear(sp((fly ? [[2, -6], [-1, -14], [-5, -15], [-5.5, -12], [0, -6]] : [[2.4, -6.2], [-4, -7.6], [-11, -7.4], [-11.6, -6.6], [-2, -5.8]]).map(U))),
  wingsFront: (C, U, fly) => { const d = sp((fly ? [[2.6, -6], [1, -15], [-3.5, -17], [-4.5, -14], [0.5, -6]] : [[2.6, -6], [-3, -8.2], [-12, -8.4], [-12.6, -7.2], [-3, -6.4]]).map(U)); return `<path d="${d}" fill="#c9b88a" fill-opacity="0.55" stroke="${INK}" stroke-width="${sw(IW * 0.8)}"/>`; },
  legs: [[4.6, -3.0, 8.2, 2.2, { tars: 1 }], [3, -3.0, 2.6, 2.8], [1.4, -3.0, -4.4, 3.4, { tars: -1 }]],
  col: m => ({ body: m, leg: m, ant: '#26221f' }),
  segs: (C, U) => [
    { parts: [[sp([[-11.6, -3.4, 1], [-9, -6], [-4.5, -6.8], [-0.6, -5.4], [-0.6, -3.6], [-4.5, -2.0], [-9, -2.4]].map(U)), C.body]], marks: bands([-9.6, -6.8, -3.8], 1.4, -8, -1, '#26221f') + dots([[-8, -4.8], [-5.2, -5.2], [-2.4, -4.8]].map(U), 0.45, '#26221f') },
    { parts: [[E(...U([0.2, -4.4]), 0.9, 0.7), '#26221f'], [E(...U([3.4, -5.0]), 2.8, 2.0, 5), '#26221f']], marks: fillp(E(...U([3.6, -6.6]), 1.6, 0.5), C.body) },
    { parts: [[E(...U([7.4, -4.8]), 1.7, 2.0, -15), C.body]], marks: fillp(E(...U([7.2, -6.2]), 1.4, 0.8), '#26221f') },
  ],
  over: (C, U) => strk(pl([U([-11.6, -3.4]), U([-12.8, -3.2])], false), 0.6),
  ants: (C, U) => [{ pts: [[8.0, -6.4], [8.8, -9], [10.8, -9.8]].map(U), w: 0.5 }],
  eye: [7.6, -5.4, 0.95, 'compound'],
});

// --- butterflies and moth: near wings raised in a V (upper surface shown), far wings behind ---
const bfly = (spec) => ({
  blen: 20, lw: 0.45, fly: true, lift: 8,
  legs: [[3.6, -3.4, 7, 2.6, { tars: 1 }], [2.2, -3.4, 2.4, 3.2], [0.8, -3.4, -3.4, 3.4, { tars: -1 }]],
  segs: (C, U) => [{ parts: [[E(...U([-4.6, -4.0]), 6.2, 1.4, 4), C.body], [E(...U([2.4, -4.4]), 2.6, 1.7), C.body], [E(...U([5.8, -4.6]), 1.5, 1.5), C.body]], marks: spec.bodyMarks ? spec.bodyMarks(U) : '' }],
  wingsBack: (C, U, fly) => { const R = U([1.6, -5.4]); return spec.wing(R, fly ? 62 : 26, true, C); },
  wingsMid: (C, U, fly) => { const R = U([1.8, -5.6]); return spec.wing(R, fly ? 8 : 14, false, C); },
  ants: (C, U) => [{ pts: [[6.4, -5.8], [8, -10], [10, -14]].map(U), t: spec.ant || 'club', w: 0.35, r: spec.antR || 0.9 }, { pts: [[6.2, -5.8], [7, -10.4], [8.2, -14.6]].map(U), t: spec.ant || 'club', w: 0.35, r: spec.antR || 0.9 }],
  eye: [6.2, -4.7, 0.75, 'compound'], ...spec,
});
// wing frame: root R, lean (deg back from vertical); fore wing on top of hind wing
const bwing = (R, lean, far, fore, hind, paint) => {
  const Uv = [-Math.sin(lean * D2R), -Math.cos(lean * D2R)], Vv = [Math.cos(lean * D2R), -Math.sin(lean * D2R)];
  const W = (u, v, c) => { const p = add2(add2(R, Uv, u), Vv, v); return c ? [p[0], p[1], 1] : p; };
  const hd = sp(hind.map(([u, v, c]) => W(u, v, c))), fd = sp(fore.map(([u, v, c]) => W(u, v, c)));
  const dk = far ? 0.3 : 0;
  return sil([[hd, mix(paint.base, INK, dk)]], IW * 1.2) + clip(hd, paint.hind(W, dk)) + strk(hd, IW * 1.2) + sil([[fd, mix(paint.base, INK, dk)]], IW * 1.2) + clip(fd, paint.fore(W, dk)) + strk(fd, IW * 1.2);
};
const FORE = [[0, 0], [9, 3.2], [16, 5.4], [17.2, 3, 1], [16, -1], [12, -4.4], [6, -5.6], [0, -2.2]];
const HIND = [[0, -1], [5, -4.6], [10, -7.2], [12.6, -5.4], [11.6, -1.4], [7, 1.4], [0, 0.6]];
const monarchPaint = {
  base: '#e8822a',
  fore: (W, dk) => { const k = mix('#22201e', INK, dk); let s = ''; for (const [u0, v0, u1, v1] of [[1, -0.5, 15, -1.4], [2, -1.5, 13, -3.4], [3, -2.2, 9, -4.8], [1, 0.8, 15.5, 3.4], [5, -0.6, 16, 1]]) s += strk(sp([W(u0, v0), W((u0 + u1) / 2, (v0 + v1) / 2 + 0.3), W(u1, v1)], false), 0.9, k);
    s += strk(sp([W(0, 0), W(9, 3.2), W(16, 5.4), W(17.2, 3), W(16, -1), W(12, -4.4), W(6, -5.6)], false), 3.2, k) + fillp(sp([W(11.5, 2.6), W(17.6, 5.8), W(18, 2.2), W(16.5, -0.8), W(13, 1.2)]), k);
    s += dots([W(15.8, 4.6), W(16.8, 2.8), W(16.4, 0.6), W(14, -2.6), W(11, -4.6), W(14.6, 3.2), W(15, 1.4)], 0.42, '#f6f3ea') + dots([W(13.6, 2.6), W(14, 0.6)], 0.55, '#f3c46a'); return s; },
  hind: (W, dk) => { const k = mix('#22201e', INK, dk); let s = ''; for (const [u1, v1] of [[10, -6.6], [11.8, -4], [11.4, -1.4], [8, 0.8]]) s += strk(sp([W(1, -0.4), W(u1 * 0.55, v1 * 0.55 - 0.2), W(u1, v1)], false), 0.9, k); s += strk(sp([W(5, -4.6), W(10, -7.2), W(12.6, -5.4), W(11.6, -1.4), W(7, 1.4)], false), 2.6, k) + dots([W(10.2, -6.4), W(11.8, -4.6), W(11.4, -2.2), W(9, 0)], 0.4, '#f6f3ea'); return s; },
};
BUG('monarch-butterfly', 'Monarch butterfly', 2.6, bfly({
  main: '#26221f', col: m => ({ body: m, leg: m, ant: m }), bodyMarks: U => dots([[-3, -4.4], [0, -4.6], [3, -5.0], [5.6, -5.4]].map(U), 0.35, '#f6f3ea'),
  wing: (R, lean, far) => bwing(R, lean, far, FORE, HIND, monarchPaint),
}));
const whitePaint = { base: '#f3f0e4', fore: (W, dk) => fillp(sp([W(12, 5), W(18, 6), W(18, 1.5), W(15, 2.2)]), mix('#4a4644', INK, dk)) + dots([W(10, 0.6)], 0.9, mix('#3a3634', INK, dk)) + fillp(sp([W(0, -1), W(4, 1.6), W(4, -2.6)]), mix('#c9c4a8', INK, dk)), hind: (W, dk) => fillp(sp([W(0, -0.6), W(4, -3), W(3, 0.6)]), mix('#e3dfc0', INK, dk)) };
BUG('cabbage-white-butterfly', 'Cabbage white', 1.0, bfly({
  main: '#3a3634', col: m => ({ body: m, leg: m, ant: m }),
  wing: (R, lean, far) => bwing(R, lean, far, FORE.map(([u, v, c]) => [u * 0.92, v * 1.05, c]), HIND, whitePaint),
}));
// moth: at rest the wings fold flat into a delta over the body; feathery antennae
BUG('moth', 'Moth', 1.5, {
  main: '#a8957a', blen: 20, lw: 0.5, fly: true, lift: 7,
  legs: [[4, -2.4, 7.4, 2.2, { tars: 1 }], [2.6, -2.4, 2.6, 2.6], [1.2, -2.4, -2.6, 2.8, { tars: -1 }]],
  col: m => ({ body: mix(m, '#6a5a48', 0.3), leg: '#5a4a3a', ant: '#5a4a3a' }),
  segs: (C, U) => [{ parts: [[fuzz(...U([3, -4.0]), 3.0, 2.4, 20, 0.12), C.body], [E(...U([6.4, -3.8]), 1.6, 1.6), C.body]] }],
  wingsFront: (C, U, fly) => { const m = '#a8957a'; const d = sp((fly ? [[2.6, -5.4], [-2, -14], [-9, -17, 1], [-10, -12], [-3, -6]] : [[4.6, -5.6], [0, -6.8], [-10, -6.6, 1], [-12, -3.6, 1], [-6, -2.0], [2, -2.6]]).map(U));
    return sil([[d, m]], IW * 1.2) + clip(d, (fly ? '' : strk(sp([[3, -5], [-4, -4.6], [-9, -3.8]].map(U), false), 0.9, '#6a5a48') + strk(sp([[1, -6.2], [-3, -5.6], [-6, -6.2]].map(U), false), 0.7, '#6a5a48') + dots([[-1, -4.8]].map(U), 0.6, '#5a4a3a') + fillp(sp([[-10, -6.4], [-12, -3.6], [-8, -3.2], [-7, -5.6]].map(U)), '#8a7860'))) + strk(d, IW * 1.2); },
  ants: (C, U) => [{ pts: [[6.6, -5.2], [8, -8], [10.4, -10.4]].map(U), t: 'feather', w: 0.35, r: 1.1 }],
  eye: [7.0, -3.8, 0.65, 'compound'],
});
BUG('firefly', 'Firefly', 0.8, {
  main: '#2a2a2e', blen: 20, lw: 0.5, fly: true, lift: 6,
  legs: [[4.2, -2.2, 8, 2.0, { tars: 1 }], [2.6, -2.2, 2.4, 2.4], [1, -2.2, -3.6, 2.8, { tars: -1 }]],
  col: m => ({ body: m, leg: '#3a3634', ant: '#2a2622' }),
  wingsBack: (C, U, fly) => fly ? clear(sp([[1, -5], [-3, -13], [-8, -13], [-6, -6]].map(U))) : '',
  segs: (C, U, fly) => [
    { parts: [[sp([[-10.4, -2.2], [-9, -1.0], [-2, -1.0], [2, -2.0], [-5, -3]].map(U)), '#e8e09a']], marks: fillp(pl([[-11, -4], [-6.4, -4], [-6.4, 0], [-11, 0]].map(U)), '#d9ec6a') },
    { parts: [[sp([[-10, -2.6, 1], [-7, -4.6], [0, -5.2], [3.4, -4.6], [3.2, -2.4], [-2, -1.8], [-8, -1.8]].map(U)), C.body]], marks: strk(sp([[-10, -2.4], [-6, -2.2], [3, -2.4]].map(U), false), 1.4, '#d9c48a') + strk(pl([[3.2, -5.0], [-9.8, -2.7]].map(U), false), 0.5, '#5a5a5e') },
    { parts: [[sp([[3, -4.8], [5.6, -5.6], [7.8, -4.6], [7.6, -2.6], [3.2, -2.4]].map(U)), '#e89a8a']], marks: fillp(E(...U([5.4, -4.4]), 1.0, 0.7), '#2a2a2e') + fillp(sp([[6.6, -5.2], [8, -4.6], [7.8, -3.4], [6.4, -3.6]].map(U)), '#e8d26a') },
  ],
  over: (C, U) => circle(...U([-9.4, -1.8]).slice(0, 2), 2.2, '#f6f0a0', { sw: 0, op: 0.35 }),
  ants: (C, U) => [{ pts: [[7.6, -3.6], [9.4, -6], [12, -7.2]].map(U), w: 0.4 }],
  eye: [8.0, -3.0, 0.55, 'compound'],
});
BUG('mosquito', 'Mosquito', 0.45, {
  main: '#4a4440', blen: 20, lw: 0.28, fly: true, lift: 8, stride: 1,
  legs: [[3.4, -6.0, 10, 4.4, { tars: 1, w: 0.28 }], [2.4, -6.0, 2.4, 4.6, { w: 0.28 }], [1.4, -6.0, -10, 3.6, { tars: -1, w: 0.28, knee: [-4, -12] }]],
  col: m => ({ body: m, leg: '#3a3430', ant: '#3a3430' }),
  wingsBack: (C, U, fly) => clear(sp((fly ? [[1.6, -7.6], [-0.6, -15], [-3.4, -16], [-2.6, -12], [0.4, -7.4]] : [[2, -7.8], [-5, -9.6], [-10, -9.6], [-10, -8.6], [-2, -7.4]]).map(U)), IW * 0.6),
  segs: (C, U) => [
    { parts: [[sp([[-11, -5.6], [-8, -7.4], [-2, -7.6], [0.6, -6.6], [-2, -5.8], [-8, -5.2]].map(U)), C.body]], marks: bands([-9, -7, -5, -3], 0.6, -8, -5, '#e8e0d0') },
    { parts: [[E(...U([2.2, -7.2]), 2.0, 1.6, 10), mix(C.body, '#8a7a6a', 0.3)], [E(...U([4.8, -7.0]), 1.2, 1.2), C.body]] },
  ],
  over: (C, U) => strk(sp([[5.8, -6.8], [9, -5.8], [11.6, -4.6]].map(U), false), 0.5),
  ants: (C, U) => [{ pts: [[5.6, -7.8], [7.4, -9.6], [9, -10.6]].map(U), t: 'feather', w: 0.3, r: 0.6 }],
  eye: [5.0, -7.2, 0.7, 'compound'],
});
BUG('house-fly', 'House fly', 0.45, {
  main: '#5a5a58', blen: 20, lw: 0.5, fly: true, lift: 6,
  legs: [[3.6, -3.6, 8.4, 2.4, { tars: 1 }], [2, -3.6, 2.2, 3.0], [0.4, -3.6, -4.6, 3.2, { tars: -1 }]],
  col: m => ({ body: m, leg: '#2a2622', ant: '#2a2622', eye: '#9a2a22' }),
  wingsBack: (C, U, fly) => clear(sp((fly ? [[1, -7], [-3, -15], [-7, -15], [-5.6, -9]] : [[1.4, -7], [-6, -9.6], [-11.6, -9.4], [-11, -7.6], [-2, -6.6]]).map(U))),
  segs: (C, U) => [
    { parts: [[sp([[-8.6, -4.6], [-7, -7.2], [-2, -7.6], [0.6, -5.6], [-3, -3.0], [-7, -3.0]].map(U)), mix(C.body, '#8a7a5a', 0.3)]], marks: fillp(E(...U([-4, -4.2]), 3, 0.8), '#c9b88a', 0.6) },
    { parts: [[fuzz(...U([2.4, -5.8]), 3.0, 2.8, 18, 0.07), C.body]], marks: [-6.6, -5.4].map(y => strk(pl([U([0.2, y]), U([4.6, y + 0.2])], false), 0.6, '#2a2622')).join('') },
    { parts: [[E(...U([6.4, -5.2]), 1.8, 2.4), '#5a5a58']] },
  ],
  wingsFront: (C, U, fly) => { const d = sp((fly ? [[1.6, -7], [0, -16], [-4, -17.6], [-3.6, -12]] : [[1.8, -7], [-5, -10.4], [-12, -10.6], [-12, -8.6], [-2, -7]]).map(U)); return clear(d) + clip(d, strk(sp((fly ? [[1, -8], [-1, -13]] : [[1, -8], [-5, -9.4], [-10, -9.6]]).map(U), false), 0.4, '#5a5a5a', 0.6)); },
  over: (C, U) => strk(pl([U([6.8, -3.4]), U([7.2, -1.4])], false), 0.7),
  ants: (C, U) => [{ pts: [[7.6, -6.4], [8.4, -7.4]].map(U), w: 0.5 }],
  eye: [6.6, -5.6, 1.6, 'compound'],
});
BUG('ladybug', 'Ladybug', 0.45, {
  main: '#d0342a', blen: 20, lw: 0.55, fly: true, lift: 6,
  legs: [[4, -1.6, 8.4, 1.6, { tars: 1 }], [1, -1.6, 1.2, 2.0], [-2, -1.6, -6, 2.2, { tars: -1 }]],
  col: m => ({ body: m, leg: '#1f1d1c', ant: '#1f1d1c' }),
  wingsBack: (C, U, fly) => fly ? clear(sp([[0, -9], [-6, -16], [-11, -15], [-6, -9]].map(U))) : '',
  segs: (C, U, fly) => [
    { parts: [[E(...U([8.6, -3.2]), 1.8, 1.9), '#1f1d1c']] },
    { parts: [[sp([[5, -6.4], [8, -5.6], [9.2, -3.6], [8.2, -1.6], [5, -1.6]].map(U)), '#1f1d1c']], marks: fillp(E(...U([7.6, -4.6]), 1.1, 1.0), '#f3efe4') },
    { parts: [[sp([[-9.6, -1.6, 1], [-8.6, -5.8], [-4, -9.0], [1, -9.4], [5, -7.6], [6.4, -4.4], [6, -1.6, 1]].map(U)), C.body]],
      marks: dots([[-5.6, -5.2], [-1.6, -7.2], [2.4, -5.0], [-1.4, -3.4], [3.6, -7.8], [-6.4, -2.6]].map(U), 1.3, '#1f1d1c') + strk(sp([[5.6, -7.2], [-1, -7], [-9, -2.2]].map(U), false), 0.5) + fillp(E(...U([-1, -7.8]), 2.6, 0.7, 12), '#ffffff', 0.3) },
  ],
  ants: (C, U) => [{ pts: [[9.6, -4.2], [10.8, -5.4], [11.6, -5.6]].map(U), t: 'club', r: 0.45, w: 0.35 }],
  eye: [9.0, -3.8, 0.55, 'compound'],
});
BUG('dragonfly', 'Dragonfly', 4.5, {
  main: '#2f7fa8', blen: 26, lw: 0.4, fly: true, lift: 5, stride: 0.6,
  legs: [[6.4, -3.4, 9.2, 1.4, { tars: 1 }], [5.4, -3.4, 5.6, 1.8], [4.4, -3.4, 2.4, 2.0, { tars: -1 }]],
  col: m => ({ body: m, leg: '#26221f', eye: mix(m, '#1f3a4a', 0.3) }),
  wingsBack: (C, U, fly) => clear(sp((fly ? [[5.6, -5.6], [2, -16], [-2, -19], [-1, -14], [4.4, -5.6]] : [[5.4, -5.6], [-2, -9.4], [-9, -11], [-9, -9.6], [3, -5.4]]).map(U))) + clear(sp((fly ? [[6.6, -5.6], [7, -16], [4.6, -19.6], [3.6, -14], [5.6, -5.6]] : [[6.4, -5.6], [12, -9.6], [18, -11.4], [18, -10], [7.4, -5.6]]).map(U))),
  segs: (C, U) => [
    { parts: [[tube([[4, -4.6], [-4, -4.2], [-14, -3.8], [-19.6, -3.6]].map(U), 1.7, 1.0, { capEnd: 0.4 }), C.body]], marks: [-1, -3.6, -6.2, -8.8, -11.4, -14, -16.6].map(x => fillp(pl([[x, -6], [x + 0.6, -6], [x + 0.6, -2], [x, -2]].map(U)), '#1f2a32')).join('') },
    { parts: [[E(...U([6, -4.8]), 2.4, 2.0, 15), mix(C.body, '#5a9a5a', 0.4)], [E(...U([8.8, -5.6]), 1.8, 2.1), C.eye]] },
  ],
  wingsFront: (C, U, fly) => { const a = sp((fly ? [[6, -5.6], [4, -17], [0.6, -19.4], [1, -13], [5, -5.6]] : [[6, -5.4], [-1, -8.2], [-10.4, -9], [-10.6, -7.6], [3, -5]]).map(U)), b = sp((fly ? [[6.8, -5.6], [9.6, -16.6], [7.6, -19.6], [6, -13], [6.2, -5.6]] : [[6.8, -5.4], [12.6, -7.4], [19.6, -8.2], [19.4, -6.8], [8, -5]]).map(U)); return clear(a) + clear(b) + (fly ? '' : strk(pl([U([4, -6.4]), U([-9.4, -8.4])], false), 0.35, '#5a5a5a', 0.6) + strk(pl([U([8, -6.2]), U([19, -7.6])], false), 0.35, '#5a5a5a', 0.6) + fillp(E(...U([-9, -8.4]), 0.8, 0.3, 8), '#3a3430') + fillp(E(...U([18.2, -7.8]), 0.8, 0.3, -8), '#3a3430')); },
  eye: [9.2, -6.2, 0.4, 'simple'],
});
// house spider: two body parts, eight legs arching high
BUG('spider', 'House spider', 0.7, {
  main: '#7a5a3a', blen: 20, lw: 0.6, stride: 1,
  legs: [[3.6, -5, 14, 0, { tars: 1, knee: [8, -12.4] }], [2.8, -5, 9, 0, { tars: 1, knee: [4.4, -13.4] }], [1.8, -5, -4, 0, { tars: -1, knee: [-1, -13.2] }], [0.8, -5, -12, 0, { tars: -1, knee: [-6, -11.6] }]], fdx: 1.6,
  col: m => ({ body: m, leg: mix(m, '#c9a06a', 0.25) }),
  segs: (C, U) => [
    { parts: [[E(...U([-5.4, -6.4]), 6.2, 4.8, 8), C.body]], marks: [-8, -5.4, -2.8].map((x, i) => fillp(sp([[x - 0.8, -9.4 + i * 0.2], [x + 0.8, -9.4 + i * 0.2], [x, -7.6 + i * 0.2]].map(U)), mix(C.body, '#2a1e14', 0.5))).join('') + fillp(E(...U([-5, -9.6]), 3, 0.9, 8), mix(C.body, '#e8c890', 0.35)) },
    { parts: [[E(...U([3.4, -5.6]), 3.6, 2.6, -8), mix(C.body, '#4a3422', 0.2)]], marks: fillp(E(...U([3.4, -7.0]), 2.4, 0.6, -8), mix(C.body, '#e8c890', 0.3)) },
  ],
  over: (C, U) => shp(sp([[6.4, -5.2], [7.6, -4.6], [7.2, -3.4], [6.2, -4.0]].map(U)), mix(C.body, '#2a1e14', 0.4), 0.5),
  eye: [6.4, -6.6, 0.5, 'simple'],
});
// periodical cicada: black body, red eyes, clear wings with orange veins
BUG('cicada', 'Periodical cicada', 2.5, {
  main: '#26221f', blen: 26, lw: 0.6, fly: true, lift: 6,
  legs: [[5, -2.6, 8.4, 2.0, { tars: 1 }], [3.4, -2.6, 3.4, 2.4], [1.8, -2.6, -2.6, 2.6, { tars: -1 }]],
  col: m => ({ body: m, leg: '#c8703a', eye: '#c8302a' }),
  segs: (C, U) => [
    { parts: [[sp([[-8.6, -3.4], [-7, -6], [-1, -6.6], [2, -5], [0, -2.4], [-6, -2.2]].map(U)), C.body]], marks: bands([-6, -4, -2], 0.4, -8, -2, '#c8703a') },
    { parts: [[E(...U([4, -5.0]), 3.8, 2.8, 4), C.body]], marks: strk(sp([[1.6, -6.4], [4, -7.2], [6.6, -6.4]].map(U), false), 0.7, '#c8703a') },
    { parts: [[E(...U([8, -4.4]), 1.6, 2.0), C.body]] },
  ],
  wingsFront: (C, U, fly) => { const d = sp((fly ? [[3, -6.6], [0, -17], [-5, -21, 1], [-7, -16], [-1, -6.4]] : [[4, -6.8], [-6, -8.6], [-15, -6.6, 1], [-14, -4.6], [-4, -4.0], [3, -4.8]]).map(U)); return clear(d, IW) + clip(d, [0, 1, 2, 3].map(i => strk(sp((fly ? [[2, -7], [-1 - i, -12 - i * 0.6], [-3 - i * 1.4, -17 - i * 0.4]] : [[3, -6], [-4, -7.2 + i * 0.8], [-12 - i * 0.6, -6.8 + i * 0.5]]).map(U), false), 0.5, '#d9803a', 0.9)).join('')) + strk(d, IW, '#c8703a'); },
  ants: (C, U) => [{ pts: [[9.4, -4.4], [10.4, -5.4]].map(U), w: 0.4 }],
  eye: [8.6, -5.6, 1.0, 'compound'],
});
// field cricket: black, long antennae, big hind legs, cerci
BUG('cricket', 'Field cricket', 1.4, {
  main: '#2a2420', blen: 20, lw: 0.55, spines: true, stride: 1,
  legs: [[5, -2.6, 9, 2.0, { tars: 1 }], [3, -2.6, 3, 2.6], [0, -3.0, -9, 0, { tars: -1, knee: [-6, -7.6], thick: 2.2 }]],
  col: m => ({ body: m, leg: mix(m, '#5a4030', 0.4), ant: '#3a3028' }),
  segs: (C, U) => [
    { parts: [[sp([[-9, -2.4], [-8, -5.2], [-2, -6.2], [3, -5.6], [3, -2.4], [-4, -1.4]].map(U)), C.body]], marks: strk(sp([[2.4, -5.8], [-3, -5.2], [-8.6, -3.6]].map(U), false), 0.5, '#7a6a5a', 0.7) + [-6, -3.4, -0.6].map(x => strk(sp([[x, -5.8], [x - 1, -4], [x - 0.6, -2.6]].map(U), false), 0.4, '#7a6a5a', 0.5)).join('') },
    { parts: [[sp([[2.6, -5.6], [5.4, -6.2], [7.4, -5.4], [7, -2.6], [3, -2.4]].map(U)), C.body]] },
    { parts: [[E(...U([8.6, -4.0]), 2.4, 2.6), C.body]] },
  ],
  over: (C, U) => strk(pl([U([-8.8, -3.0]), U([-12.6, -4.6])], false), 0.6) + strk(pl([U([-8.8, -2.6]), U([-12.4, -2.6])], false), 0.6),
  ants: (C, U) => [{ pts: [[10, -5.6], [13, -8], [18, -7], [24, -4]].map(U), w: 0.35 }, { pts: [[10, -5.8], [12, -9.4], [16, -11], [22, -10]].map(U), w: 0.35 }],
  eye: [9.2, -5.0, 0.6, 'compound'],
});
// grasshopper: green, short antennae, long hind legs with the big jumping thigh
BUG('grasshopper', 'Grasshopper', 3, {
  main: '#7aa04a', blen: 22, lw: 0.55, spines: false, stride: 1,
  legs: [[6.4, -3.4, 10.4, 2.0, { tars: 1 }], [4.4, -3.4, 4.4, 2.6], [1.2, -3.8, -8, 0, { tars: -1, knee: [-7.6, -9.6], thick: 2.6 }]],
  col: m => ({ body: m, leg: mix(m, '#a8b85a', 0.3), ant: mix(m, '#5a6a2a', 0.4) }),
  segs: (C, U) => [
    { parts: [[sp([[-12, -3.4, 1], [-10, -4.8], [-2, -5.8], [3, -4.8], [3, -2.4], [-5, -2.2], [-10, -2.6]].map(U)), C.body]], marks: [-9, -7, -5, -3, -1].map(x => strk(pl([U([x, -5.4]), U([x - 0.4, -2.2])], false), 0.45, INK, 0.45)).join('') + fillp(sp([[-12, -2], [-2, -2.6], [3, -2], [3, 0], [-12, 0]].map(U)), mix(C.body, '#e8e09a', 0.5)) },
    { parts: [[sp([[2.6, -5.6], [5, -6.8], [8.4, -6.6], [9, -4], [8, -2.6], [3, -2.6]].map(U)), C.body]] },
    { parts: [[sp([[8, -6.8], [10.6, -7.4], [12, -4.4], [11, -2.2], [8.6, -2.8]].map(U)), C.body]] },
  ],
  wingsMid: (C, U) => { const d = sp([[5.6, -6.2], [-4, -6.6], [-13, -5.0, 1], [-12, -3.8], [-2, -4.4], [5, -5]].map(U)); return shp(d, mix(C.body, '#8a7a4a', 0.4), IW) + strk(pl([U([4, -5.6]), U([-11, -4.6])], false), 0.4, INK, 0.5); },
  over: (C, U) => strk(sp([[11.6, -3.4], [12.2, -2.6]].map(U), false), 0.6),
  ants: (C, U) => [{ pts: [[11.2, -6.8], [13, -9], [15.6, -10.6]].map(U), w: 0.45 }],
  eye: [10.4, -5.8, 0.95, 'compound'],
});
// praying mantis: raised thorax, triangular head, folded raptorial forelegs
BUG('praying-mantis', 'Praying mantis', 5, {
  main: '#8ab04a', blen: 24, lw: 0.5, stride: 1,
  legs: [[1.4, -4.0, 3.4, 3.4, { tars: 1 }], [0.2, -4.0, -6, 3.8, { tars: -1 }]],
  col: m => ({ body: m, leg: m, ant: mix(m, '#5a6a2a', 0.3) }),
  segs: (C, U) => [
    { parts: [[sp([[-13, -4.6, 1], [-11, -6.6], [-4, -7.2], [1, -6.2], [1, -3.4], [-6, -3.0], [-11, -3.4]].map(U)), C.body]], marks: [-10, -7.6, -5.2, -2.8].map(x => strk(pl([U([x, -6.6]), U([x - 0.4, -3.2])], false), 0.4, INK, 0.4)).join('') },
    { parts: [[tube([[0, -5], [4, -8.6], [7.6, -12.4]].map(U), 1.6, 1.3), C.body]] },
    { parts: [[sp([[7, -13.4], [9.4, -14.2], [11, -13.6], [10.2, -11.4], [8, -11.4]].map(U)), C.body]] },
  ],
  wingsMid: (C, U) => { const d = sp([[1.4, -6.4], [-6, -7.4], [-13.6, -5.8, 1], [-11, -4.6], [0, -5.2]].map(U)); return shp(d, mix(C.body, '#c9d88a', 0.35), IW) + strk(pl([U([0.6, -6]), U([-12, -5.6])], false), 0.4, INK, 0.5); },
  over: (C, U) => sil([[tube([[6.2, -10.6], [8.2, -6.4], [9.4, -8.6]].map(U), 1.4, 1.0), C.body], [tube([[9.4, -8.6], [10.6, -11.6], [9.8, -12.4]].map(U), 0.7, 0.4), C.body]], IW * 1.2)
    + [0, 1, 2].map(i => strk(pl([U([7.2 + i * 0.4, -9.4 + i * 1.2]), U([6.6 + i * 0.4, -9.0 + i * 1.2])], false), 0.4)).join(''),
  ants: (C, U) => [{ pts: [[9.6, -14], [11, -18], [14, -20]].map(U), w: 0.35 }],
  eye: [9.2, -13.6, 0.75, 'compound'],
});
// garden snail: spiral shell on a long soft foot, two eye-stalks
reg('snail', 'insect', 'Garden snail', { len: 3 }, (o = {}) => {
  const c = o.color || '#a8743a', skin = '#b8a890';
  const foot = sp([[-8.4, 0, 1], [-6, -1.6], [2, -2.2], [6.4, -3.2], [8.6, -4.6], [9.6, -3.6], [9.4, -1.0], [8, 0]]);
  let s = strk(sp([[7.4, -3.6], [8, -7.2], [8.8, -9.4]], false), 1.7) + strk(sp([[7.4, -3.6], [8, -7.2], [8.8, -9.4]], false), 0.9, skin);
  s += sil([[foot, skin]]) + strk(sp([[9.4, -4.2], [10.6, -5.6], [11, -6.8]], false), 1.6) + strk(sp([[9.4, -4.2], [10.6, -5.6], [11, -6.8]], false), 0.8, skin);
  s += circle(8.8, -9.6, 0.55, '#2a2622', { sw: 0 }) + circle(11, -7, 0.5, '#2a2622', { sw: 0 });
  const shell = ep(-0.4, -6.8, 6.4, 5.8, 10);
  s += sil([[shell, c]]);
  let sp_ = ''; const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 4.2, r = 5.6 * Math.exp(-t * 0.17); pts.push([-0.4 + Math.cos(t + 2.6) * r * 1.0, -6.8 + Math.sin(t + 2.6) * r * 0.9]); }
  sp_ += strk(sp(pts, false), 0.9) + strk(sp(pts.map(([x, y]) => [x + 0.5, y + 0.35]), false), 1.6, mix(c, '#5a3a1a', 0.4), 0.6);
  s += clip(shell, sp_ + fillp(E(-2.6, -10.2, 2.2, 0.8, 20), '#ffffff', 0.25));
  return s;
});
// earthworm: a segmented pink tube in a lazy wave, with the saddle (clitellum)
reg('earthworm', 'insect', 'Earthworm', { len: 6 }, (o = {}) => {
  const c = o.color || '#d98a82';
  const pts = [[13, -2.6], [9, -4.6], [4, -2.0], [0, -0.9], [-4, -1.4], [-8, -3.6], [-12, -2.0], [-14, -0.9]];
  const body = tube(pts, 1.6, 1.2, { wf: t => 1.7 - t * 0.5, capEnd: 0.9, capStart: 0.9 });
  let inner = ''; const ss = sample(pts, 8);
  for (let i = 2; i < ss.length - 1; i += 2) { const p = ss[i], q = ss[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; inner += strk(pl([[p[0] - dy / l * 1, p[1] + dx / l * 1], [p[0] + dy / l * 1, p[1] - dx / l * 1]], false), 0.35, INK, 0.45); }
  inner += fillp(tube(pts.slice(1, 3), 2.2, 2.2), mix(c, '#a84a4a', 0.4));
  return sil([[body, c]]) + clip(body, inner + fillp(tube(pts.map(([x, y]) => [x, y - 0.4]), 0.5, 0.4), '#ffffff', 0.3));
});

export default REG;
