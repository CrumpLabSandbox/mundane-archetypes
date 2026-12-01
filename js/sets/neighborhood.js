// sets/neighborhood.js — residential central Brooklyn south of the park: Tudor-revival rows beside Victorian frame houses,
// brick two-families, churches and prewar apartment buildings; street trees, driveways, parked cars, school buses.
// Contract: dev/STUDIO.md §5; brief: dev/SETS.md. Every base draws no cast and returns { back, front, slots, crowd }.
//
// Houses are drawn once, in feet, in a local frame (u along the frontage to the right as seen from the street, v up,
// w out toward the street). A frame maps those feet onto the page: flatFrame() for the square-on sidewalk view (a slight
// oblique, so porches and stoops show their tops) and perspFrame() for the perspective views (down the block, the corner).
import { INK, P, rect, circle, ellipse, path, poly, line, text, shade, pat, mix, sky, precip, pool, capsule, scaled, g } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { animal, person, makeLook } from '../figure.js';

// ---- shared ----------------------------------------------------------------------
const after = c => c.dark || c.dim;
const has = n => !!PROPS[n];
const f1 = v => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GLASS = '#3d4656', WARM = '#f3e2a0', ROAD = '#6a6762', SNOW = '#eef2f2';
const CURTAIN = [P.cream, P.white, P.rose, mix(P.sky, P.white, 0.3), mix(P.sand, P.white, 0.3), P.pink];
const TUDOR_BRICK = ['#8e4a35', '#9b5a3c', '#7d4434', '#a5603f', '#874f3d'];
const STUCCO = ['#efe4c8', '#f2e9d3', '#e9dcbd', '#f4ecda'];
const TIMBER = ['#4a3326', '#3f2c22', '#553a29'];
const SLATE = ['#5b606b', '#675d66', '#56645f', '#6e5a4e', '#4f5560'];
const SIDING = ['#f3efe2', '#e6dcc2', '#cfd9cf', '#c9d6de', '#e9e0c9', '#d8d2c6', '#efe0b8'];
const VICT = ['#e6c977', '#a9b89a', '#b5c4cc', '#f1ead8', '#d8b4a4', '#c7a66b', '#8fa8a2', '#c9b8d0'];
const GRAND = ['#9aab86', '#efe2bf', '#d4a73f', '#8e3b33', '#6f8c7e', '#c9a45a', '#a85a3c'];
const BRICK2 = ['#a8553c', '#b8835a', '#c9a77a', '#8c4a3a', '#9a6a52', '#b06a4a'];
const APT_BRICK = ['#a65a42', '#b9876a', '#8f4f3c', '#c4a07a', '#9c6248'];
const DOORS = ['#2f4a3a', '#6d2f2a', '#2d3c58', '#5a3d2b', '#7a5234', '#3a3d44', '#8a2f2a'];
const CARS = [P.slate, P.navy, P.white, P.gray, P.brick, P.teal, '#3a3d44', P.sand, P.steel, P.plum, '#2b2d31', '#e9e6dc'];
const LEAVES = {
  fall: [['#e2b43c', 3], ['#d98b2b', 2], ['#b9692c', 1.6], ['#8b5a33', 1.3], ['#c8a43e', 1.4], ['#a3a552', 0.8], ['#6f8a4a', 0.45]],
  summer: [['#5c8a5a', 3], ['#6f9a58', 2], ['#4f7a4f', 2], ['#7ea35e', 1]],
  spring: [['#9cc06a', 3], ['#b5cf7a', 2], ['#7fae5e', 2], ['#e8c3cf', 0.35]],
  winter: [['#8b6a44', 1], ['#a07a4a', 1]],
};
const LITTER = [['#e2b43c', 3], ['#d98b2b', 1.6], ['#b9692c', 1.5], ['#8b5a33', 2], ['#c8a43e', 1.4], ['#6e4b2e', 1]];
const wpick = (r, list) => { let t = list.reduce((a, b) => a + b[1], 0) * r(); for (const [v, w] of list) if ((t -= w) <= 0) return v; return list[0][0]; };
const shine = (c, svg) => { c.hole(svg.replace(/fill="[^"]*"/g, 'fill="#000"').replace(/stroke="[^"]*"/g, 'stroke="#000"')); return svg; };
const sunny = c => !c.dark && (c.wx === 'clear' || c.wx === 'heat');

// Season, leaves left on the trees, and drifts on the ground.
function seasonOf(c) {
  const o = c.opts, season = o.season || 'fall';
  let leaves = o.leaves ?? { fall: 0.55, summer: 1, spring: 0.85, winter: 0 }[season] ?? 0.55;
  if (c.wx === 'snow' && season !== 'summer') leaves *= 0.4;
  const litter = o.leafLitter ?? (season === 'fall' ? clamp(0.35 + (1 - leaves) * 0.4, 0, 1) : season === 'winter' ? 0.08 : 0);
  const grass = c.wx === 'snow' ? SNOW : { fall: '#8f9c58', summer: '#76a05c', winter: '#9a9870', spring: '#86b06a' }[season] || '#8f9c58';
  return { season, leaves, litter, grass, snow: c.wx === 'snow', wet: c.wx === 'rain' };
}

// ---- projection -------------------------------------------------------------------
// A pinhole camera at (x, h, z) in feet, turned yaw radians from +Z; fx/fy focal lengths in px; (cx, cy) the horizon centre.
function makeCam(o) {
  const cs = Math.cos(o.yaw || 0), sn = Math.sin(o.yaw || 0);
  const cam = { ...o, fx: o.fx ?? o.f, fy: o.fy ?? o.f };
  cam.toC = (X, Y, Z) => { const dx = X - o.x, dz = Z - o.z; return [dx * cs - dz * sn, Y, dx * sn + dz * cs]; };
  cam.scr = q => [cam.cx + cam.fx * q[0] / q[2], cam.cy + cam.fy * (o.h - q[1]) / q[2]];
  cam.p = (X, Y, Z) => { const q = cam.toC(X, Y, Z); return q[2] < NEAR ? null : cam.scr(q).map(f1); };
  cam.depth = (X, Z) => cam.toC(X, 0, Z)[2];
  cam.k = (X, Z) => cam.fy / Math.max(NEAR, cam.depth(X, Z));
  return cam;
}
const NEAR = 0.8;
function clipNear(pts) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ia = a[2] >= NEAR, ib = b[2] >= NEAR;
    if (ia) out.push(a);
    if (ia !== ib) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); }
  }
  return out;
}
// Square-on frame: x0 is u = 0, yb the ground line at w = 0; kz pushes things that stand nearer the street down the page.
function flatFrame(x0, yb, kx, ky = kx, kz = 1.5) {
  const M = { flat: true, x0, yb, kx, ky, kz, k: ky, off: 0 };
  M.pt = (u, v, w = 0) => { const ww = w + M.off; return [f1(x0 + u * kx), f1(yb - v * ky + ww * (ww > 0 ? kz : kz * 0.4))]; };
  M.kAt = () => ky;
  return M;
}
// Perspective frame: O = [X, Z] of the local origin on the ground, eN = outward normal [nx, nz].
function perspFrame(cam, O, eN) {
  const eU = [-eN[1], eN[0]];
  const M = { flat: false, cam, O, eN, eU, k: 5, off: 0 };
  M.world = (u, v, w = 0) => { w += M.off; return [O[0] + u * eU[0] + w * eN[0], v, O[1] + u * eU[1] + w * eN[1]]; };
  M.pt = (u, v, w = 0) => cam.p(...M.world(u, v, w));
  M.kAt = (u, w = 0) => { const q = M.world(u, 0, w); return cam.k(q[0], q[2]); };
  M.depth = (u, w = 0) => { const q = M.world(u, 0, w); return cam.depth(q[0], q[2]); };
  return M;
}
// The same frame pushed back (or forward) by `off` feet, scaled for detail at u.
const shifted = (M, off, u) => { const m = { ...M, off: M.off + off }; m.k = M.flat ? M.ky : m.kAt(u); return m; };
const SW = (M, n) => +(n * clamp(M.k / 5, 0.28, 1.15)).toFixed(2);
function scr(M, pts) {
  if (M.flat) return pts.map(([u, v, w]) => M.pt(u, v, w));
  const cp = clipNear(pts.map(([u, v, w]) => M.cam.toC(...M.world(u, v, w))));
  return cp.length < 3 ? null : cp.map(q => M.cam.scr(q).map(f1));
}
const area = ps => { let a = 0; for (let i = 0; i < ps.length; i++) { const p = ps[i], q = ps[(i + 1) % ps.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
// A polygon in local feet. o.cull drops it when seen from behind (points are listed counter-clockwise seen from outside).
function Q(M, pts, fill, o = {}) {
  const ps = scr(M, pts);
  if (!ps || (o.cull && area(ps) > -0.5)) return '';
  return poly(ps, fill, { ...o, sw: o.sw === 0 ? 0 : SW(M, o.sw ?? 1.1) });
}
const R = (M, u, v, w, h, fill, o = {}, d = 0) => Q(M, [[u, v, d], [u + w, v, d], [u + w, v + h, d], [u, v + h, d]], fill, o);
function L(M, a, b, o = {}) {
  const p = M.pt(...a), q = M.pt(...b);
  return p && q ? line(p[0], p[1], q[0], q[1], { ...o, sw: SW(M, o.sw ?? 1) }) : '';
}
// A box; draws the faces that can be seen. o: side, top, under, pat, patOp, sw
function box(M, u0, u1, v0, v1, w0, w1, fill, o = {}) {
  const side = o.side || mix(fill, INK, 0.2), top = o.top || mix(fill, '#ffffff', 0.12), so = { sw: o.sw ?? 1.1, cull: true };
  const F = [[u0, v0, w1], [u1, v0, w1], [u1, v1, w1], [u0, v1, w1]];
  const Ls = [[u0, v0, w0], [u0, v0, w1], [u0, v1, w1], [u0, v1, w0]], Rs = [[u1, v0, w1], [u1, v0, w0], [u1, v1, w0], [u1, v1, w1]];
  let s = Q(M, Ls, side, so) + Q(M, Rs, side, so)
    + Q(M, [[u0, v1, w1], [u1, v1, w1], [u1, v1, w0], [u0, v1, w0]], top, so)
    + Q(M, [[u0, v0, w0], [u1, v0, w0], [u1, v0, w1], [u0, v0, w1]], o.under || side, so)
    + Q(M, F, fill, so);
  if (o.pat && M.k > 1.4) for (const f of [F, Ls, Rs]) s += Q(M, f, pat(o.pat), { sw: 0, op: o.patOp ?? 0.35, cull: true });
  return s;
}
const blob = (M, u, v, w, r, fill, o = {}) => { const p = M.pt(u, v, w); if (!p) return ''; const k = M.kAt(u, w); return ellipse(p[0], p[1], f1(r * k * (o.sx ?? 1)), f1(r * k * (o.sy ?? 0.85)), fill, { sw: SW({ k }, o.sw ?? 1), op: o.op }); };

// Arch outline (round or pointed) in a facade plane; listed counter-clockwise.
function archPts(u, v, w, h, kind = 'round', d = 0) {
  const pts = [[u, v, d], [u + w, v, d]], rr = w / 2, n = 9;
  if (kind === 'pointed') {
    const sp = v + h - w * 0.86;
    pts.push([u + w, sp, d]);
    for (let i = 1; i <= n; i++) { const a = (i / n) * (Math.PI / 3); pts.push([u + w * Math.cos(a), sp + w * Math.sin(a), d]); }
    for (let i = n - 1; i >= 0; i--) { const a = (i / n) * (Math.PI / 3); pts.push([u + w - w * Math.cos(a), sp + w * Math.sin(a), d]); }
    return pts;
  }
  const sp = v + h - rr;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; pts.push([u + rr + rr * Math.cos(a), sp + rr * Math.sin(a), d]); }
  return pts;
}

// A window. o: kind ('sash' | 'casement' | 'leaded' | 'picture'), lights, trim, glass, shutters, ac, arch ('round' | 'pointed'), d, p (lit chance)
function win(c, M, u, v, w, h, o = {}) {
  const d = o.d ?? 0.08, k = M.k;
  let s = '';
  if (o.trim !== false) s += o.arch ? Q(M, archPts(u - 0.4, v - 0.4, w + 0.8, h + 0.8, o.arch, d - 0.04), o.trim || P.white, { sw: 0.8 }) : R(M, u - 0.4, v - 0.4, w + 0.8, h + 0.8, o.trim || P.white, { sw: 0.8 }, d - 0.04);
  const gp = o.arch ? archPts(u, v, w, h, o.arch, d) : [[u, v, d], [u + w, v, d], [u + w, v + h, d], [u, v + h, d]];
  const ps = scr(M, gp);
  if (!ps) return s;
  const lit = (c.dark && c.r.chance(o.p ?? 0.45)) || (c.dim && c.r.chance(0.18));
  s += poly(ps, lit ? P.glow : o.glass || GLASS, { sw: SW(M, 0.9) });
  if (lit) c.hole(poly(ps, '#000', { sw: 0 }));
  else if (k > 2 && !o.arch && c.r.chance(0.4)) s += Q(M, [[u, v + h * 0.58, d], [u + w, v + h * 0.58, d], [u + w, v + h, d], [u, v + h, d]], c.r.pick(CURTAIN), { sw: 0 });
  else if (k > 2 && !o.arch) s += Q(M, [[u + w * 0.12, v, d], [u + w * 0.38, v, d], [u + w * 0.88, v + h, d], [u + w * 0.62, v + h, d]], '#ffffff', { sw: 0, op: 0.16 });
  if (k > 1.5) {
    const kind = o.kind || 'sash', fr = o.frame || INK;
    if (kind === 'sash') s += L(M, [u, v + h / 2, d], [u + w, v + h / 2, d], { sw: 0.9 });
    else if (kind !== 'picture') {
      const n = o.lights || 2;
      for (let i = 1; i < n; i++) s += L(M, [u + (w * i) / n, v, d], [u + (w * i) / n, v + h * (o.arch ? 0.8 : 1), d], { sw: 1, stroke: fr });
      if (kind === 'leaded' || kind === 'casement') s += L(M, [u, v + h * 0.74, d], [u + w, v + h * 0.74, d], { sw: 0.9, stroke: fr });
      if (kind === 'leaded' && k > 3 && !lit) s += Q(M, gp, pat('cross'), { sw: 0, op: 0.5 });
    }
  }
  if (o.sill !== false) s += box(M, u - 0.45, u + w + 0.45, v - 0.5, v - 0.1, d - 0.1, d + 0.45, o.sillCol || mix(o.trim || P.white, P.gray, 0.25), { sw: 0.7 });
  if (o.shutters) for (const su of [u - 1.45, u + w + 0.3]) s += R(M, su, v, 1.15, h, o.shutters, { sw: 0.8 }, d) + (k > 3 ? R(M, su, v, 1.15, h, pat('hlines'), { sw: 0, op: 0.6 }, d) : '');
  if (o.ac && k > 1.8) s += box(M, u + w * 0.18, u + w * 0.82, v + h * 0.38, v + h * 0.38 + 1.3, d, d + 1.5, '#dcd8cc', { sw: 0.8 }) + (k > 3 ? Q(M, [[u + w * 0.24, v + h * 0.38 + 0.25, d + 1.52], [u + w * 0.76, v + h * 0.38 + 0.25, d + 1.52], [u + w * 0.76, v + h * 0.38 + 1.05, d + 1.52], [u + w * 0.24, v + h * 0.38 + 1.05, d + 1.52]], pat('hlines'), { sw: 0, op: 0.8 }) : '');
  return s;
}
// A front door. o: arch, glass, double, storm, d, wreath, surround (colour)
function door(c, M, u, v, w, h, col, o = {}) {
  const d = o.d ?? 0.1, k = M.k;
  let s = '';
  if (o.surround) s += o.arch ? Q(M, archPts(u - 0.9, v, w + 1.8, h + 0.9, o.arch, d - 0.05), o.surround, { sw: 0.9 }) : R(M, u - 0.7, v, w + 1.4, h + 0.8, o.surround, { sw: 0.9 }, d - 0.05);
  s += o.arch ? Q(M, archPts(u, v, w, h, o.arch, d), col, { sw: 1 }) : R(M, u, v, w, h, col, { sw: 1 }, d);
  if (k > 2) {
    if (o.double) s += L(M, [u + w / 2, v, d], [u + w / 2, v + h * (o.arch ? 0.82 : 1), d], { sw: 0.9 });
    if (o.glass !== false) {
      const gl = after(c) ? WARM : '#9fb6c0';
      if (o.double) for (const gu of [u + w * 0.12, u + w * 0.62]) s += R(M, gu, v + h * 0.5, w * 0.26, h * 0.28, gl, { sw: 0.7 }, d + 0.02);
      else s += R(M, u + w * 0.25, v + h * 0.52, w * 0.5, h * 0.3, gl, { sw: 0.7 }, d + 0.02);
    }
    if (o.storm) s += R(M, u - 0.1, v, w + 0.2, h, 'none', { sw: 1.3, stroke: '#c9c9c4' }, d + 0.25) + L(M, [u, v + h * 0.45, d + 0.25], [u + w, v + h * 0.45, d + 0.25], { sw: 1.4, stroke: '#c9c9c4' });
    s += blob(M, u + w * 0.82, v + h * 0.45, d + 0.1, 0.13, P.mustard, { sw: 0.5 });
    if (o.wreath) s += blob(M, u + w / 2, v + h * 0.72, d + 0.2, 0.75, mix(P.green, INK, 0.3), { sw: 0.9 }) + blob(M, u + w / 2, v + h * 0.72, d + 0.25, 0.35, o.doorCol || col, { sw: 0.6 }) + blob(M, u + w / 2, v + h * 0.6, d + 0.3, 0.18, P.red, { sw: 0.4 });
  }
  return s;
}
// A porch lamp beside a door; after dark it glows and lights the steps.
function porchLight(c, M, u, v, d = 0.2) {
  const p = M.pt(u, v, d);
  if (!p) return '';
  const k = M.kAt(u, d), rr = clamp(0.32 * k, 0.8, 6);
  const head = rect(f1(p[0] - rr), f1(p[1] - rr * 1.6), f1(rr * 2), f1(rr * 2.4), after(c) ? P.glow : '#e8e2cc', { sw: SW({ k }, 0.8), rx: rr * 0.4 });
  if (after(c)) { const gr = Math.min(rr * 5, 26); pool(c, p[0], p[1] - rr * 0.4, gr, gr, P.glow, rr > 2 ? 0.4 : 0.2); if (rr > 2) pool(c, p[0], p[1] + 4 * k, Math.min(4 * k, 60), Math.min(1.4 * k, 20), P.glow, 0.2); return shine(c, head); }
  return head;
}
// Steps rising from the ground (w = w1) to a landing at height h against w = w0, centred at u, width wd.
function steps(M, u, wd, h, w0, w1, col, o = {}) {
  const n = Math.max(2, Math.round(h / 0.6)), run = (w1 - w0) / n;
  let s = '';
  for (let i = 0; i < n; i++) s += box(M, u - wd / 2, u + wd / 2, 0, h - (h / n) * i, w0, w0 + run * (i + 1), mix(col, '#ffffff', (i % 2) * 0.06), { sw: 0.8 });
  if (o.cheeks) for (const k of [-1, 1]) s += box(M, u + k * wd / 2 - (k < 0 ? 0.9 : 0), u + k * wd / 2 + (k > 0 ? 0.9 : 0), 0, h + 0.7, w0, w1, o.cheeks, { sw: 0.9, pat: 'brick', patOp: 0.3 });
  if (o.rail) for (const k of [-1, 1]) {
    const ru = u + k * (wd / 2 - 0.2);
    s += L(M, [ru, h + 3, w0], [ru, 3.1, w1 - 0.2], { sw: 1.5, stroke: o.rail }) + L(M, [ru, 0, w1 - 0.2], [ru, 3.2, w1 - 0.2], { sw: 1.4, stroke: o.rail }) + L(M, [ru, h, w0 + 0.1], [ru, h + 3, w0 + 0.1], { sw: 1.3, stroke: o.rail });
    if (M.k > 3) for (let t = 0.2; t < 1; t += 0.2) s += L(M, [ru, h * (1 - t), w0 + (w1 - w0) * t], [ru, h * (1 - t) + 3, w0 + (w1 - w0) * t], { sw: 0.6, stroke: o.rail });
  }
  return s;
}
const roofCol = (S, col) => (S.snow ? SNOW : col);
// Gable roof slopes over u0..u1 from eave e to peak pk, running from w = wf back to wb.
const gableRoof = (M, u0, u1, e, pk, wf, wb, col, o = {}) => {
  const um = (u0 + u1) / 2;
  return Q(M, [[u0, e, wb], [u0, e, wf], [um, pk, wf], [um, pk, wb]], col, { cull: true, sw: 1.1 }) + Q(M, [[u1, e, wf], [u1, e, wb], [um, pk, wb], [um, pk, wf]], mix(col, INK, 0.12), { cull: true, sw: 1.1 })
    + (o.pat !== false && M.k > 2 ? Q(M, [[u0, e, wb], [u0, e, wf], [um, pk, wf], [um, pk, wb]], pat('hlines'), { cull: true, sw: 0, op: 0.35 }) + Q(M, [[u1, e, wf], [u1, e, wb], [um, pk, wb], [um, pk, wf]], pat('hlines'), { cull: true, sw: 0, op: 0.35 }) : '');
};
// Front slope of a side-gabled roof plus its gable ends.
const sideRoof = (M, u0, u1, e, pk, wf, wb, col, wall) => {
  const wm = (wf + wb) / 2;
  return Q(M, [[u0, e, wb], [u0, e, wf], [u0, pk, wm]], wall, { cull: true }) + Q(M, [[u1, e, wf], [u1, e, wb], [u1, pk, wm]], wall, { cull: true })
    + Q(M, [[u0 - 0.6, e, wf], [u1 + 0.6, e, wf], [u1 + 0.6, pk, wm], [u0 - 0.6, pk, wm]], col, { cull: true }) + (M.k > 2 ? Q(M, [[u0 - 0.6, e, wf], [u1 + 0.6, e, wf], [u1 + 0.6, pk, wm], [u0 - 0.6, pk, wm]], pat('hlines'), { cull: true, sw: 0, op: 0.35 }) : '');
};
const bargeboard = (M, g0, g1, e, pk, d, col, t = 0.55) => {
  const gm = (g0 + g1) / 2;
  return Q(M, [[g0 - 0.5, e - 0.3, d], [g0 - 0.5 + t * 1.6, e - 0.3, d], [gm, pk - t * 1.4, d], [gm, pk + 0.4, d]], col, { sw: 0.9 })
    + Q(M, [[g1 + 0.5 - t * 1.6, e - 0.3, d], [g1 + 0.5, e - 0.3, d], [gm, pk + 0.4, d], [gm, pk - t * 1.4, d]], col, { sw: 0.9 });
};
const chimney = (M, u, v0, v1, w, col) => box(M, u, u + 2.4, v0, v1, w - 2.2, w, col, { pat: 'brick', patOp: 0.35 }) + box(M, u - 0.25, u + 2.65, v1, v1 + 0.5, w - 2.45, w + 0.25, mix(col, P.gray, 0.5)) + box(M, u + 0.7, u + 1.4, v1 + 0.5, v1 + 1.6, w - 1.5, w - 0.8, P.rust);

// ---- houses ---------------------------------------------------------------------------
// Each draws into frame M from u0, W feet wide, front face at w = 0; S = season state. Returns { s, foot: [u, w], light }.
// foot is the ground at the bottom of the steps; yard is the kind of front garden edge it likes.
const WIDTH = { 'tudor-row': 18, victorian: 26, frame: 22, 'brick-two-family': 21, 'semi-detached': 34, church: 42, 'apartment-building': 62, 'grand-victorian': 50, meetinghouse: 50, school: 64 };
const SETBACK = { 'apartment-building': 9, church: 4, meetinghouse: -8, 'grand-victorian': -16, school: 6 };
const YARD = { 'tudor-row': 'brick-wall', victorian: 'hedge', frame: 'chain', 'brick-two-family': 'iron', 'semi-detached': 'hedge', church: 'iron', 'apartment-building': 'iron', 'grand-victorian': 'hedge', meetinghouse: 'hedge', school: 'iron' };
const HEIGHT = { 'tudor-row': 34, victorian: 38, frame: 30, 'brick-two-family': 26, 'semi-detached': 33, church: 40, 'apartment-building': 40, 'grand-victorian': 46, meetinghouse: 46, school: 42 };
const DETACHED = t => !['tudor-row', 'apartment-building'].includes(t);

function tudorUnit(c, M, u0, W, S, o) {
  const r = c.r, mir = o.mirror, B = o.brick, St = o.stucco, T = o.timber, Rf = roofCol(S, o.roof), e = 19, pk = 33, D = 34;
  let s = box(M, u0, u0 + W, 0, e, -D, 0, B, { pat: 'brick', patOp: 0.35, side: mix(B, INK, 0.2) });
  s += R(M, u0, 10.2, W, e - 10.2, St, { sw: 1 }, 0.02);
  // main roof (ridge parallel to the street)
  s += Q(M, [[u0 - 0.3, e, 1], [u0 + W + 0.3, e, 1], [u0 + W + 0.3, 27, -10], [u0 - 0.3, 27, -10]], Rf, { cull: true }) + (M.k > 2 ? Q(M, [[u0 - 0.3, e, 1], [u0 + W + 0.3, e, 1], [u0 + W + 0.3, 27, -10], [u0 - 0.3, 27, -10]], pat('hlines'), { sw: 0, op: 0.4, cull: true }) : '');
  if (o.end === 'left') s += Q(M, [[u0, e, -D], [u0, e, 1], [u0, 27, -10], [u0, 27, -D + 8]], St, { cull: true });
  if (o.end === 'right') s += Q(M, [[u0 + W, e, 1], [u0 + W, e, -D], [u0 + W, 27, -D + 8], [u0 + W, 27, -10]], St, { cull: true });
  if (o.chimney) s += chimney(M, mir ? u0 + 1.5 : u0 + W - 4, 22, 33, -6, B);
  const gw = W * 0.6, g0 = mir ? u0 + W - 0.5 - gw : u0 + 0.5, g1 = g0 + gw, gm = (g0 + g1) / 2, gd = 2.2, ge = 16.2;
  const rec0 = mir ? u0 : g1, rec1 = mir ? g0 : u0 + W, rm = (rec0 + rec1) / 2;
  // recessed part: arched door up three steps, casements above
  s += door(c, M, rm - 1.6, 2, 3.2, 7.4, o.door, { arch: 'round', surround: mix(P.sand, P.white, 0.35), wreath: S.season === 'winter', d: 0.1 });
  s += porchLight(c, M, mir ? rm - 2.6 : rm + 2.6, 7);
  s += win(c, M, rm - 2.3, 11.8, 4.6, 4.6, { kind: 'leaded', lights: 2, trim: T, frame: T, sillCol: T });
  // half-timber posts on the recessed upper storey
  for (const pu of [rec0 + 0.3, rec1 - 0.75]) s += R(M, pu, 10.2, 0.45, e - 10.2, T, { sw: 0.6 }, 0.05);
  s += R(M, rec0, 10.0, rec1 - rec0, 0.5, T, { sw: 0.6 }, 0.05);
  // the projecting gable wing
  s += box(M, g0, g1, 0, ge, 0, gd, B, { pat: 'brick', patOp: 0.35 }) + R(M, g0, 10.2, gw, ge - 10.2, St, { sw: 1 }, gd + 0.02);
  s += Q(M, [[g0 - 0.2, ge, gd], [g1 + 0.2, ge, gd], [gm, pk, gd]], St, { sw: 1.1 });
  s += gableRoof(M, g0 - 0.6, g1 + 0.6, ge - 0.3, pk + 0.7, gd + 0.6, -10, Rf);
  // half-timbering in the gable: posts, tie beam, braces
  if (M.k > 1.5) {
    const tw = 0.42;
    s += R(M, g0, ge - 0.25, gw, 0.5, T, { sw: 0.6 }, gd + 0.05) + R(M, g0, 10.0, gw, 0.5, T, { sw: 0.6 }, gd + 0.05);
    for (let i = 0; i <= 6; i++) {
      const pu = g0 + 0.3 + (i / 6) * (gw - 0.6 - tw), top = ge + (pk - ge) * (1 - Math.abs(pu + tw / 2 - gm) / (gw / 2)) - 0.4;
      if (top > ge + 0.5) s += R(M, pu, ge + 0.25, tw, top - ge - 0.25, T, { sw: 0.5 }, gd + 0.05);
      s += R(M, pu, 10.5, tw, ge - 10.75, T, { sw: 0.5 }, gd + 0.05);
    }
    s += Q(M, [[gm - 3.2, ge + 0.3, gd + 0.06], [gm - 2.6, ge + 0.3, gd + 0.06], [gm - 0.2, ge + 5.2, gd + 0.06], [gm - 0.8, ge + 5.2, gd + 0.06]], T, { sw: 0.5 })
      + Q(M, [[gm + 2.6, ge + 0.3, gd + 0.06], [gm + 3.2, ge + 0.3, gd + 0.06], [gm + 0.8, ge + 5.2, gd + 0.06], [gm + 0.2, ge + 5.2, gd + 0.06]], T, { sw: 0.5 });
  }
  s += bargeboard(M, g0, g1, ge, pk, gd + 0.15, T, 0.6);
  s += win(c, M, gm - 1.1, 23.5, 2.2, 3, { kind: 'leaded', lights: 2, trim: T, frame: T, sillCol: T, p: 0.3 });
  s += win(c, M, gm - 3.6, 11.4, 7.2, 4.2, { kind: 'leaded', lights: 3, trim: T, frame: T, sillCol: T, d: gd + 0.08 });
  // a shallow leaded bay on the ground floor, stone sill and lintel
  s += box(M, gm - 3.8, gm + 3.8, 2.2, 8.6, gd, gd + 1.3, B, { pat: 'brick', patOp: 0.3 }) + box(M, gm - 4.1, gm + 4.1, 8.6, 9.2, gd - 0.1, gd + 1.6, mix(P.sand, P.white, 0.3));
  s += win(c, M, gm - 3.3, 3.4, 6.6, 4.8, { kind: 'leaded', lights: 4, trim: mix(P.sand, P.white, 0.3), frame: T, d: gd + 1.32, sill: false });
  s += box(M, gm - 4.1, gm + 4.1, 2.6, 3.0, gd - 0.1, gd + 1.6, mix(P.sand, P.white, 0.3), { sw: 0.7 });
  // three brick steps with cheek walls
  s += steps(M, rm, 4.4, 2, 0, 3.2, mix(B, P.sand, 0.2), { cheeks: mix(B, INK, 0.08) });
  if (S.season === 'fall' && r.chance(0.45)) s += blob(M, rm - 1.6, 2.6, 0.9, 0.7, P.orange, { sw: 0.8 }) + blob(M, rm - 1.6, 3.3, 0.9, 0.15, P.green, { sw: 0.5 });
  return { s, foot: [rm, 3.4], light: [rm, 7] };
}

function victorian(c, M, u0, W, S, o) {
  const r = c.r, col = o.col || r.pick(VICT), trim = o.trim || r.pick([P.white, P.cream, mix(col, INK, 0.45)]), Rf = roofCol(S, o.roof || r.pick(SLATE)), e = 21, pk = 37, D = 38;
  const u1 = u0 + W, um = u0 + W / 2;
  let s = box(M, u0, u1, 0, 2.6, -D, 0, mix(P.gray, P.dark, 0.25), { pat: 'brick', patOp: 0.25 });
  s += box(M, u0, u1, 2.6, e, -D, 0, col, { pat: 'hlines', patOp: 0.4 });
  s += Q(M, [[u0 - 0.8, e, 0.9], [u1 + 0.8, e, 0.9], [um, pk, 0.9]], col, { sw: 1.1 });
  if (M.k > 2) s += Q(M, [[u0 + 1, e + 0.6, 0.92], [u1 - 1, e + 0.6, 0.92], [um, pk - 1.6, 0.92]], pat('dots'), { sw: 0, op: 0.55 });
  s += gableRoof(M, u0 - 1.6, u1 + 1.6, e - 0.4, pk + 0.9, 1.6, -D - 1, Rf);
  s += bargeboard(M, u0 - 0.6, u1 + 0.6, e - 0.2, pk, 1.0, trim, 0.5) + R(M, u0 - 0.8, e - 0.2, W + 1.6, 0.8, trim, { sw: 0.8 }, 0.95);
  if (o.chimney !== false) s += chimney(M, u1 - 6, 26, pk + 2, -14, mix(P.brick, P.dark, 0.2));
  s += win(c, M, um - 2.4, 26, 2, 4, { arch: 'round', trim, p: 0.3 }) + win(c, M, um + 0.4, 26, 2, 4, { arch: 'round', trim, p: 0.3 });
  // second floor: a bay or three windows with shutters
  const sh = r.pick([null, mix(P.green, INK, 0.35), INK, mix(col, INK, 0.5)]);
  if (r.chance(0.5)) {
    s += box(M, u0 + 3, u0 + 12, 12.4, 20.2, 0, 2.2, col, { pat: 'hlines', patOp: 0.4 }) + box(M, u0 + 2.7, u0 + 12.3, 20.2, 20.8, -0.1, 2.5, trim);
    s += win(c, M, u0 + 4, 13.6, 2.6, 5.4, { trim, d: 2.28 }) + win(c, M, u0 + 7.1, 13.6, 3.6, 5.4, { trim, d: 2.28 }) + win(c, M, u0 + 11.2, 13.6, 0.6, 5.4, { trim: false, sill: false, d: 2.28 });
    s += win(c, M, u1 - 8, 13.6, 2.6, 5.4, { trim, shutters: sh });
  } else for (const wu of [u0 + 3.6, um - 1.3, u1 - 6.2]) s += win(c, M, wu, 13.4, 2.6, 5.6, { trim, shutters: sh });
  // full-width front porch: deck, columns, rail, roof
  const pd = 8, deck = 3.2, du = u1 - 6.5;
  s += Q(M, [[u0, deck, 0.05], [u1, deck, 0.05], [u1, 11.4, 0.05], [u0, 11.4, 0.05]], INK, { sw: 0, op: 0.22 });
  s += win(c, M, u0 + 2.4, 4.2, 3.4, 6, { trim }) + win(c, M, u0 + 7, 4.2, 3.4, 6, { trim }) + door(c, M, du - 1.6, deck, 3.2, 7.2, o.door || r.pick(DOORS), { storm: false, wreath: S.season === 'winter' });
  s += R(M, du - 1.6, deck + 7.5, 3.2, 0.9, after(c) ? WARM : '#9fb6c0', { sw: 0.7 }, 0.1);
  s += porchLight(c, M, du + 2.4, 8.4);
  s += box(M, u0, u1, 0, deck, 0, pd, mix(P.wood, P.gray, 0.5), { top: mix(P.gray, P.white, 0.25) }) + (M.k > 2 ? R(M, u0 + 0.2, 0.2, W - 0.4, deck - 0.6, pat('cross'), { sw: 0, op: 0.7 }, pd + 0.02) : '');
  const posts = [u0 + 0.4, u0 + W * 0.36, u1 - 8.2, u1 - 0.9];
  s += steps(M, du, 5, deck, pd, pd + 4.2, mix(P.gray, P.white, 0.3), { rail: trim });
  for (const pu of posts) s += box(M, pu, pu + 0.55, deck, 11.4, pd - 0.9, pd - 0.35, trim, { sw: 0.8 });
  // the rail, broken at the steps
  for (const [a, b] of [[u0 + 0.9, du - 2.5], [du + 2.5, u1 - 0.9]]) if (b > a + 0.5) {
    s += box(M, a, b, 5.8, 6.2, pd - 0.8, pd - 0.45, trim, { sw: 0.7 });
    if (M.k > 2.4) for (let bu = a + 0.4; bu < b; bu += 0.75) s += L(M, [bu, deck, pd - 0.62], [bu, 5.8, pd - 0.62], { sw: 0.7 });
  }
  s += box(M, u0 - 0.5, u1 + 0.5, 11.4, 12.4, 0, pd + 0.5, trim, { sw: 0.9 }) + Q(M, [[u0 - 0.5, 12.4, pd + 0.5], [u1 + 0.5, 12.4, pd + 0.5], [u1 + 0.5, 14, 0], [u0 - 0.5, 14, 0]], Rf, { cull: true });
  if (S.season === 'fall' && r.chance(0.5)) s += blob(M, du - 2.2, 0.8, pd + 3.4, 0.8, P.orange, { sw: 0.8 }) + blob(M, du + 2.2, 0.7, pd + 3.5, 0.65, P.orange, { sw: 0.8 });
  return { s, foot: [du, pd + 4.4], light: [du + 2.4, 8.4] };
}

function frameHouse(c, M, u0, W, S, o) {
  const r = c.r, col = o.col || r.pick(SIDING), trim = P.white, Rf = roofCol(S, o.roof || r.pick(SLATE)), e = 19, D = 34, u1 = u0 + W, um = u0 + W / 2;
  const shingle = r.chance(0.3), texture = shingle ? 'smalltile' : 'hlines';
  let s = box(M, u0, u1, 0, 2.2, -D, 0, mix(P.concrete, P.gray, 0.4)) + box(M, u0, u1, 2.2, e, -D, 0, col, { pat: texture, patOp: 0.45 });
  const frontGable = r.chance(0.5);
  if (frontGable) {
    s += Q(M, [[u0 - 0.4, e, 0.4], [u1 + 0.4, e, 0.4], [um, 29, 0.4]], col, { sw: 1.1 }) + (M.k > 2 ? Q(M, [[u0, e, 0.42], [u1, e, 0.42], [um, 28.5, 0.42]], pat(texture), { sw: 0, op: 0.45 }) : '');
    s += gableRoof(M, u0 - 1.2, u1 + 1.2, e - 0.3, 29.8, 1.2, -D - 1, Rf) + win(c, M, um - 1.4, 22, 2.8, 3.4, { trim, p: 0.3 });
  } else {
    s += sideRoof(M, u0, u1, e, 27.5, 1, -D, Rf, col);
    if (r.chance(0.5)) s += box(M, um - 3, um + 3, 21, 25.5, -6, -2.5, col, { pat: texture, patOp: 0.45 }) + gableRoof(M, um - 3.6, um + 3.6, 25.3, 28, -2, -8, Rf) + win(c, M, um - 1.5, 21.8, 3, 3, { trim, d: -2.4 });
  }
  if (o.chimney !== false && r.chance(0.6)) s += chimney(M, u0 + 2, 22, 31, -16, mix(P.brick, P.dark, 0.15));
  const awn = r.pick([null, P.green, mix(P.green, P.white, 0.35), P.navy, mix(P.rust, P.white, 0.2), P.dark]);
  for (const wu of [u0 + 3, u1 - 6.5]) {
    s += win(c, M, wu, 12.6, 3.4, 4.8, { trim });
    if (awn) s += Q(M, [[wu - 0.5, 18.1, 0.1], [wu + 3.9, 18.1, 0.1], [wu + 3.9, 16.6, 1.9], [wu - 0.5, 16.6, 1.9]], awn, { sw: 0.8 }) + (M.k > 2.5 ? Q(M, [[wu - 0.5, 18.1, 0.1], [wu + 3.9, 18.1, 0.1], [wu + 3.9, 16.6, 1.9], [wu - 0.5, 16.6, 1.9]], pat('vlines'), { sw: 0, op: 0.7 }) : '');
  }
  const enclosed = o.porch ?? r.chance(0.45), du = o.doorLeft ? u0 + 4.5 : u1 - 4.5;
  if (enclosed) {
    // the glassed-in front porch with jalousie windows
    s += box(M, u0 + 0.4, u1 - 0.4, 0, 3, 0, 7, mix(P.brick, P.sand, 0.3), { pat: 'brick', patOp: 0.35 }) + box(M, u0 + 0.4, u1 - 0.4, 3, 10.4, 0, 7, col, { pat: texture, patOp: 0.35 });
    for (let i = 0; i < 4; i++) { const wu = u0 + 1.4 + i * ((W - 2.8) / 4); if (Math.abs(wu + (W - 2.8) / 8 - du) > 2.2) s += win(c, M, wu + 0.2, 4.4, (W - 2.8) / 4 - 0.5, 4.8, { kind: 'picture', trim, d: 7.05, sill: false }) + (M.k > 2.5 ? R(M, wu + 0.2, 4.4, (W - 2.8) / 4 - 0.5, 4.8, pat('hlines'), { sw: 0, op: 0.7 }, 7.07) : ''); }
    s += box(M, u0, u1, 10.4, 11.2, -0.2, 7.5, trim, { sw: 0.8 }) + Q(M, [[u0, 11.2, 7.5], [u1, 11.2, 7.5], [u1, 12.6, 0], [u0, 12.6, 0]], Rf, { cull: true });
    s += door(c, M, du - 1.5, 3, 3, 6.9, o.door || mix(P.white, P.gray, 0.2), { d: 7.08, storm: true, wreath: S.season === 'winter' });
    s += steps(M, du, 4.4, 3, 7, 10, mix(P.concrete, P.white, 0.2), { rail: INK });
    s += porchLight(c, M, du + 2.3, 8.3, 7.2);
    return { s, foot: [du, 10.3], light: [du + 2.3, 8.3, 7.2] };
  }
  s += win(c, M, o.doorLeft ? u1 - 8 : u0 + 3, 5.2, 5, 5, { trim, kind: 'picture' }) + door(c, M, du - 1.5, 4, 3, 7, o.door || r.pick(DOORS), { storm: true, wreath: S.season === 'winter' });
  s += Q(M, [[du - 2.6, 12.2, 0.1], [du + 2.6, 12.2, 0.1], [du + 2.6, 11.2, 3.4], [du - 2.6, 11.2, 3.4]], awn || P.green, { sw: 0.9 }) + (M.k > 2.5 ? Q(M, [[du - 2.6, 12.2, 0.1], [du + 2.6, 12.2, 0.1], [du + 2.6, 11.2, 3.4], [du - 2.6, 11.2, 3.4]], pat('vlines'), { sw: 0, op: 0.7 }) : '');
  s += box(M, du - 2.6, du + 2.6, 0, 4, 0, 2.4, mix(P.concrete, P.white, 0.15)) + steps(M, du, 4.2, 4, 2.4, 6.2, mix(P.concrete, P.white, 0.2), { rail: INK });
  s += porchLight(c, M, du + 2.1, 9);
  if (S.season === 'fall' && r.chance(0.5)) s += blob(M, du - 1.8, 4.6, 1.6, 0.6, P.orange, { sw: 0.8 });
  return { s, foot: [du, 6.4], light: [du + 2.1, 9] };
}

function brickTwoFamily(c, M, u0, W, S, o) {
  const r = c.r, B = o.col || r.pick(BRICK2), stone = mix(P.sand, P.white, 0.35), e = 24, D = 40, u1 = u0 + W, fl = 4.5;
  let s = box(M, u0, u1, 0, e, -D, 0, B, { pat: 'brick', patOp: 0.4 });
  s += R(M, u0, 21.8, W, 1, mix(B, INK, 0.25), { sw: 0.6 }, 0.03) + box(M, u0 - 0.3, u1 + 0.3, e, e + 1.1, -D, 0.4, stone, { top: S.snow ? SNOW : undefined });
  if (M.k > 2) s += R(M, u0, 21.8, W, 1, pat('vlines'), { sw: 0, op: 0.6 }, 0.04);
  const left = !o.doorLeft, bu0 = left ? u0 + 1.2 : u1 - 10.6, du = left ? u1 - 5 : u0 + 5;
  // two-storey angled bay
  s += box(M, bu0, bu0 + 9.4, fl - 0.6, 21, 0, 2.8, B, { pat: 'brick', patOp: 0.4 }) + box(M, bu0 - 0.3, bu0 + 9.7, 21, 21.6, -0.1, 3.1, stone);
  for (const fv of [fl + 1, 14]) s += win(c, M, bu0 + 0.8, fv, 2.2, 5, { trim: P.white, d: 2.88, sillCol: stone }) + win(c, M, bu0 + 3.6, fv, 2.2, 5, { trim: P.white, d: 2.88, sillCol: stone, ac: fv > 10 && r.chance(0.4) }) + win(c, M, bu0 + 6.4, fv, 2.2, 5, { trim: P.white, d: 2.88, sillCol: stone });
  s += win(c, M, du - 1.4, 14, 2.8, 5, { trim: P.white, sillCol: stone });
  for (const bu of [u0 + 2, u1 - 4]) if (Math.abs(bu - du) > 3) s += win(c, M, bu, 1, 2, 1.6, { trim: false, sill: false, p: 0.2 });
  // brick stoop to two doors under an aluminium awning, black iron rails
  s += door(c, M, du - 3, fl, 2.7, 7, o.door || r.pick(DOORS), { storm: true, wreath: S.season === 'winter' }) + door(c, M, du + 0.3, fl, 2.7, 7, mix(o.door || P.wood, P.white, 0.15), { storm: true });
  const awn = r.pick([P.green, P.navy, mix(P.rust, P.white, 0.15), P.dark]);
  s += Q(M, [[du - 3.6, 12.6, 0.1], [du + 3.6, 12.6, 0.1], [du + 3.6, 11.6, 3.6], [du - 3.6, 11.6, 3.6]], awn, { sw: 0.9 }) + (M.k > 2.5 ? Q(M, [[du - 3.6, 12.6, 0.1], [du + 3.6, 12.6, 0.1], [du + 3.6, 11.6, 3.6], [du - 3.6, 11.6, 3.6]], pat('vlines'), { sw: 0, op: 0.7 }) : '');
  s += box(M, du - 3.6, du + 3.6, 0, fl, 0, 3, B, { pat: 'brick', patOp: 0.35, top: mix(P.concrete, P.white, 0.2) }) + steps(M, du, 4.6, fl, 3, 7.6, mix(P.concrete, P.white, 0.2), { rail: INK });
  s += porchLight(c, M, du - 3.4, 9.6);
  if (S.season === 'fall' && r.chance(0.4)) s += blob(M, du + 2.8, fl + 0.6, 2.4, 0.65, P.orange, { sw: 0.8 });
  return { s, foot: [du, 7.8], light: [du - 3.4, 9.6] };
}

function semiDetached(c, M, u0, W, S, o) {
  const r = c.r, h = W / 2, e = 20, D = 34, u1 = u0 + W, Rf = roofCol(S, o.roof || r.pick(SLATE));
  const cols = [o.col || r.pick([...SIDING, mix(P.sand, P.white, 0.2)]), r.chance(0.6) ? r.pick(SIDING) : null];
  let s = '';
  for (let k = 0; k < 2; k++) s += box(M, u0 + k * h, u0 + (k + 1) * h, 0, e, -D, 0, cols[k] || cols[0], { pat: 'hlines', patOp: 0.4 });
  s += sideRoof(M, u0, u1, e, 29, 1.2, -D, Rf, cols[0]) + L(M, [u0 + h, 0, 0.02], [u0 + h, e, 0.02], { sw: 1.2 });
  s += box(M, u0 + h - 4, u0 + h + 4, 21, 25, -6, -2.6, cols[0], { pat: 'hlines', patOp: 0.4 }) + gableRoof(M, u0 + h - 4.6, u0 + h + 4.6, 24.8, 28, -2.2, -8, Rf) + win(c, M, u0 + h - 1.5, 21.8, 3, 2.6, { d: -2.5, p: 0.3 });
  if (r.chance(0.7)) s += chimney(M, u0 + h - 1.2, 25, 33, -12, mix(P.brick, P.dark, 0.2));
  const feet = [];
  for (let k = 0; k < 2; k++) {
    const a = u0 + k * h, sgn = k ? -1 : 1, outer = k ? a + h - 7.5 : a + 0.5, du = a + h / 2 + sgn * 3.4, col = cols[k] || cols[0];
    for (const wu of [a + h / 2 - 4 + sgn * -0.5, a + h / 2 + 1.2 + sgn * -0.5]) s += win(c, M, wu, 12.2, 2.8, 5, { trim: P.white, shutters: k && cols[1] ? null : mix(P.green, INK, 0.3) });
    s += win(c, M, k ? a + 1.5 : a + h - 6.5, 4.6, 5, 5, { trim: P.white, kind: 'picture' });
    // a small open porch at the inner side
    const p0 = k ? a + 0.6 : a + h - 8.6;
    s += door(c, M, du - 1.4, 3, 2.8, 6.8, o.door || r.pick(DOORS), { storm: r.chance(0.5), wreath: S.season === 'winter' && k === 0 });
    s += box(M, p0 - 0.2, p0 + 8.2, 0, 3, 0, 6, mix(P.brick, P.sand, 0.25), { pat: 'brick', patOp: 0.3, top: mix(P.gray, P.white, 0.3) });
    for (const pu of [p0, p0 + 7.4]) s += box(M, pu, pu + 0.6, 3, 10.2, 5.2, 5.8, P.white, { sw: 0.8 });
    s += box(M, p0 - 0.4, p0 + 8.4, 10.2, 10.9, -0.1, 6.4, P.white, { sw: 0.8 }) + Q(M, [[p0 - 0.4, 10.9, 6.4], [p0 + 8.4, 10.9, 6.4], [p0 + 8.4, 12.2, 0], [p0 - 0.4, 12.2, 0]], k && cols[1] ? mix(Rf, P.green, 0.4) : Rf, { cull: true });
    s += box(M, p0 + 0.4, p0 + 7.6, 5, 5.4, 5.3, 5.7, P.white, { sw: 0.6 });
    s += steps(M, du, 3.6, 3, 6, 8.6, mix(P.concrete, P.white, 0.2), { rail: INK });
    s += porchLight(c, M, du + sgn * 2, 8.4);
    feet.push([du, 8.8]);
    void outer; void col;
  }
  return { s, foot: feet[0], light: [feet[0][0] + 2, 8.4] };
}

function grandVictorian(c, M, u0, W, S, o) {
  const r = c.r, col = o.col || r.pick(GRAND), trim = o.trim || (col === GRAND[1] ? mix(P.green, INK, 0.3) : r.pick([P.cream, P.white, mix(col, INK, 0.45)]));
  const accent = mix(col, INK, 0.35), Rf = roofCol(S, o.roof || r.pick(['#4b4f5a', '#5a4a48', '#4f5a52'])), e = 23, D = 48, u1 = u0 + W, shingle = r.chance(0.5);
  const tw = 12, tu = o.mirror ? u1 - tw - 1 : u0 + 1;            // the corner turret
  const gw = 20, g0 = o.mirror ? u0 + 3 : u1 - gw - 3, g1 = g0 + gw;
  let s = box(M, u0, u1, 0, 3.4, -D, 0, mix(P.gray, P.brick, 0.25), { pat: 'brick', patOp: 0.3 });
  s += box(M, u0, u1, 3.4, e, -D, 0, col, { pat: shingle ? 'smalltile' : 'hlines', patOp: 0.4 });
  // hipped main roof, tall
  s += Q(M, [[u0 - 1, e, 1], [u1 + 1, e, 1], [u1 - 8, 40, -18], [u0 + 8, 40, -18]], Rf, { cull: true }) + (M.k > 2 ? Q(M, [[u0 - 1, e, 1], [u1 + 1, e, 1], [u1 - 8, 40, -18], [u0 + 8, 40, -18]], pat('hlines'), { sw: 0, op: 0.35, cull: true }) : '');
  s += Q(M, [[u0 - 1, e, -D], [u0 - 1, e, 1], [u0 + 8, 40, -18]], mix(Rf, INK, 0.15), { cull: true }) + Q(M, [[u1 + 1, e, 1], [u1 + 1, e, -D], [u1 - 8, 40, -18]], mix(Rf, INK, 0.15), { cull: true });
  s += chimney(M, o.mirror ? u0 + 9 : u1 - 12, 34, 46, -20, mix(P.brick, P.dark, 0.2));
  // a steep front gable over a two-storey bay
  s += box(M, g0 + 2, g1 - 2, 3.4, e, 0, 2.6, col, { pat: shingle ? 'smalltile' : 'hlines', patOp: 0.4 });
  s += Q(M, [[g0, e, 2.8], [g1, e, 2.8], [(g0 + g1) / 2, 42, 2.8]], mix(col, P.white, 0.12), { sw: 1.1 }) + (M.k > 2 ? Q(M, [[g0 + 1, e + 0.5, 2.82], [g1 - 1, e + 0.5, 2.82], [(g0 + g1) / 2, 40.5, 2.82]], pat('dots'), { sw: 0, op: 0.6 }) : '');
  s += gableRoof(M, g0 - 1.2, g1 + 1.2, e - 0.6, 43.4, 3.6, -16, Rf) + bargeboard(M, g0, g1, e - 0.3, 42, 3, trim, 0.6);
  s += R(M, g0, e - 0.4, gw, 0.9, trim, { sw: 0.8 }, 2.9);
  s += win(c, M, (g0 + g1) / 2 - 2.4, 28, 4.8, 5.4, { arch: 'round', trim, kind: 'casement', lights: 2, p: 0.3 }) + R(M, (g0 + g1) / 2 - 3.6, 26.4, 7.2, 0.8, trim, { sw: 0.7 }, 2.95);
  for (const fv of [5.2, 14]) for (const [wu, ww] of [[g0 + 3, 3], [g0 + 7.2, 5.6], [g1 - 6, 3]]) s += win(c, M, wu, fv, ww, 6, { trim, d: 2.68 });
  // the round turret with a conical roof (a 10-sided drum)
  const tc = tu + tw / 2, tr = tw / 2, n = 10, tw0 = 1.5, ring = a => [tc + tr * Math.cos(a), tw0 + tr * Math.sin(a)];
  const segs = [];
  for (let i = 0; i < n; i++) segs.push([ring(Math.PI * 2 * i / n), ring(Math.PI * 2 * (i + 1) / n), i]);
  const segFace = ([a, b], v0, v1) => [[b[0], v0, b[1]], [a[0], v0, a[1]], [a[0], v1, a[1]], [b[0], v1, b[1]]];
  for (const [a, b, i] of segs) s += Q(M, segFace([a, b], 3.4, 31), mix(col, INK, 0.06 + 0.1 * Math.abs(Math.cos(Math.PI * 2 * (i + 0.5) / n - Math.PI / 2))), { cull: true, sw: 0.9 });
  for (const [a, b] of segs) for (const fv of [6, 15.5, 25]) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], du = (b[0] - a[0]) * 0.22, dw = (b[1] - a[1]) * 0.22;
    s += Q(M, [[mid[0] + du, fv, mid[1] + dw], [mid[0] - du, fv, mid[1] - dw], [mid[0] - du, fv + 4.6, mid[1] - dw], [mid[0] + du, fv + 4.6, mid[1] + dw]], (after(c) && c.r.chance(0.3)) ? P.glow : GLASS, { cull: true, sw: 0.7 });
  }
  for (const [a, b] of segs) s += Q(M, [[b[0], 31, b[1]], [a[0], 31, a[1]], [tc, 44, tw0]], Rf, { cull: true, sw: 0.9 });
  for (const [a, b] of segs) s += Q(M, segFace([a, b], 30.6, 31.6), trim, { cull: true, sw: 0.6 }) + Q(M, segFace([a, b], 13.4, 14.2), trim, { cull: true, sw: 0.5 });
  s += L(M, [tc, 44, tw0], [tc, 46.5, tw0], { sw: 1.4 }) + blob(M, tc, 46.6, tw0, 0.35, P.mustard, { sw: 0.6 });
  // second-floor windows between turret and gable, and a front door under the wraparound porch
  const mid0 = o.mirror ? g1 + 1 : tu + tw + 1, mid1 = o.mirror ? tu - 1 : g0 - 1, mm = (mid0 + mid1) / 2;
  s += win(c, M, mm - 1.5, 14, 3, 6, { trim, shutters: mix(P.green, INK, 0.45) });
  const pd = 10, deck = 3.6, du = mm;
  s += Q(M, [[u0, deck, 0.05], [u1, deck, 0.05], [u1, 12.6, 0.05], [u0, 12.6, 0.05]], INK, { sw: 0, op: 0.2 });
  s += door(c, M, du - 2, deck, 4, 8, o.door || r.pick(['#5a3d2b', '#6d2f2a', '#2f4a3a']), { double: true, wreath: S.season === 'winter' });
  s += porchLight(c, M, du + 3, 9.6);
  // wraparound porch: deck, turned columns, spindle frieze, roof
  s += box(M, u0 - 3, u1 + 1, 0, deck, 0, pd, mix(P.gray, P.dark, 0.2), { top: mix(P.gray, P.white, 0.2), side: mix(P.gray, P.dark, 0.35) }) + (M.k > 2 ? R(M, u0 - 2.8, 0.2, W + 3.6, deck - 0.7, pat('cross'), { sw: 0, op: 0.7 }, pd + 0.02) : '');
  s += steps(M, du, 8, deck, pd, pd + 5.4, mix(P.gray, P.white, 0.3), { cheeks: mix(P.gray, P.brick, 0.2) });
  for (let pu = u0 - 2.4; pu < u1 + 0.6; pu += (W + 3) / 7) if (Math.abs(pu - du) > 4.6) {
    s += box(M, pu, pu + 0.7, deck, 12.4, pd - 1, pd - 0.3, trim, { sw: 0.8 });
    s += box(M, pu - 0.15, pu + 0.85, deck, deck + 1, pd - 1.1, pd - 0.2, trim, { sw: 0.6 });
  }
  for (const [a, b] of [[u0 - 2.2, du - 4.2], [du + 4.2, u1 + 0.4]]) if (b > a) {
    s += box(M, a, b, 6.2, 6.6, pd - 0.9, pd - 0.5, trim, { sw: 0.7 });
    if (M.k > 2.4) for (let bu = a + 0.3; bu < b; bu += 0.7) s += L(M, [bu, deck, pd - 0.7], [bu, 6.2, pd - 0.7], { sw: 0.6 });
  }
  s += box(M, u0 - 3, u1 + 1, 11.6, 12.4, pd - 0.9, pd - 0.6, trim, { sw: 0.6 });
  if (M.k > 2.4) for (let bu = u0 - 2.6; bu < u1 + 0.6; bu += 0.6) s += L(M, [bu, 11.6, pd - 0.6], [bu, 12.4, pd - 0.6], { sw: 0.5 });
  s += box(M, u0 - 3.6, u1 + 1.6, 12.4, 13.4, -0.1, pd + 0.6, trim, { sw: 0.9 }) + Q(M, [[u0 - 3.6, 13.4, pd + 0.6], [u1 + 1.6, 13.4, pd + 0.6], [u1 + 1.6, 15.6, 0], [u0 - 3.6, 15.6, 0]], Rf, { cull: true });
  s += Q(M, [[du - 4.5, 13.4, pd + 0.7], [du + 4.5, 13.4, pd + 0.7], [du, 18, pd + 0.7]], mix(col, P.white, 0.1), { sw: 0.9 }) + bargeboard(M, du - 4.5, du + 4.5, 13.2, 18, pd + 0.8, trim, 0.4);
  if (S.season === 'fall') s += blob(M, du - 4.6, deck + 0.9, pd + 0.6, 0.95, P.orange, { sw: 0.8 }) + blob(M, du + 4.6, deck + 0.7, pd + 0.6, 0.75, P.orange, { sw: 0.8 }) + blob(M, du + 4.6, deck + 1.9, pd + 0.6, 0.55, P.mustard, { sw: 0.7 });
  void accent;
  return { s, foot: [du, pd + 5.6], light: [du + 3, 9.6] };
}

function church(c, M, u0, W, S, o) {
  const r = c.r, stoneCh = o.stone ?? r.chance(0.5), wall = o.col || (stoneCh ? r.pick(['#a9a59a', '#9c9a92', '#b3ab9a']) : r.pick(['#9a4a36', '#8a4434', '#a5583e']));
  const trimS = mix(P.sand, P.white, 0.3), Rf = roofCol(S, '#4b4f5a'), D = 80, u1 = u0 + W, nave0 = u0 + 14, nave1 = u1, nm = (nave0 + nave1) / 2, e = 26, pk = 50;
  // nave with a big front gable
  let s = box(M, nave0, nave1, 0, e, -D, 0, wall, { pat: 'brick', patOp: stoneCh ? 0.25 : 0.38 });
  s += Q(M, [[nave0 - 0.3, e, 0], [nave1 + 0.3, e, 0], [nm, pk, 0]], wall, { sw: 1.1 }) + (M.k > 2 ? Q(M, [[nave0, e, 0.02], [nave1, e, 0.02], [nm, pk - 0.5, 0.02]], pat('brick'), { sw: 0, op: stoneCh ? 0.25 : 0.38 }) : '');
  s += gableRoof(M, nave0 - 1, nave1 + 1, e - 0.4, pk + 1, 1, -D, Rf);
  s += Q(M, [[nave0 - 0.6, e - 0.6, 0.5], [nave0 + 1.2, e - 0.6, 0.5], [nm, pk - 0.4, 0.5], [nm, pk + 0.8, 0.5]], trimS, { sw: 0.8 }) + Q(M, [[nave1 - 1.2, e - 0.6, 0.5], [nave1 + 0.6, e - 0.6, 0.5], [nm, pk + 0.8, 0.5], [nm, pk - 0.4, 0.5]], trimS, { sw: 0.8 });
  // the rose window
  const rp = M.pt(nm, 33, 0.1);
  if (rp) {
    const k = M.kAt(nm, 0.1), rr = 4.6 * k, lit = c.dark && r.chance(0.5);
    let rose = circle(rp[0], rp[1], f1(rr + 0.8 * k), trimS, { sw: SW(M, 1) }) + circle(rp[0], rp[1], f1(rr), lit ? '#f0c879' : '#4a4f6a', { sw: SW(M, 1) });
    if (k > 1.2) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; rose += line(rp[0], rp[1], f1(rp[0] + Math.cos(a) * rr), f1(rp[1] + Math.sin(a) * rr), { sw: SW(M, 0.8), stroke: trimS }) + circle(f1(rp[0] + Math.cos(a + 0.4) * rr * 0.62), f1(rp[1] + Math.sin(a + 0.4) * rr * 0.62), f1(rr * 0.18), lit ? '#e9a35a' : r.pick(['#8a3b3b', '#3d5a8a', '#b58a3a']), { sw: 0 }); }
    if (k > 1.2) rose += circle(rp[0], rp[1], f1(rr * 0.25), trimS, { sw: SW(M, 0.7) });
    s += rose;
    if (lit) c.hole(circle(rp[0], rp[1], f1(rr), '#000', { sw: 0 }));
  }
  // pointed-arch double doors up wide steps
  s += Q(M, archPts(nm - 4.6, 3.6, 9.2, 14.5, 'pointed', 0.1), trimS, { sw: 0.9 }) + door(c, M, nm - 3.4, 3.6, 6.8, 12.2, mix(P.woodDark, P.rust, 0.25), { arch: 'pointed', double: true, glass: false, d: 0.15 });
  if (M.k > 2.5) for (const k2 of [0.3, 0.55]) s += L(M, [nm - 3.2, 3.6 + 12.2 * k2, 0.2], [nm + 3.2, 3.6 + 12.2 * k2, 0.2], { sw: 0.8 });
  for (const wu of [nave0 + 2.5, nave1 - 5.5]) s += win(c, M, wu, 8, 3, 11, { arch: 'pointed', kind: 'leaded', lights: 2, trim: trimS, glass: '#4a4f6a', p: 0.5 });
  s += box(M, nave0 + 2, nave1 - 2, 0, 1.2, 0, 9, mix(P.concrete, P.gray, 0.2)) + box(M, nave0 + 3, nave1 - 3, 0, 2.4, 0, 6, mix(P.concrete, P.white, 0.1)) + box(M, nave0 + 4, nave1 - 4, 0, 3.6, 0, 3, mix(P.concrete, P.white, 0.2));
  for (const k2 of [-1, 1]) s += box(M, nm + k2 * 7.5 - 0.7, nm + k2 * 7.5 + 0.7, 0, 4.5, 0, 9, trimS, { sw: 0.8 });
  // the bell tower with a spire and a plain cross
  const t0 = u0, t1 = u0 + 13, tm = (t0 + t1) / 2;
  s += box(M, t0, t1, 0, 46, -12, 1.5, wall, { pat: 'brick', patOp: stoneCh ? 0.25 : 0.38 });
  s += box(M, t0 - 0.4, t1 + 0.4, 44, 46, -12.4, 1.9, trimS);
  s += win(c, M, tm - 2, 34, 4, 8, { arch: 'pointed', kind: 'casement', lights: 2, glass: INK, trim: trimS, d: 1.6, p: 0 }) + win(c, M, tm - 1.4, 18, 2.8, 8, { arch: 'pointed', trim: trimS, d: 1.6, glass: '#4a4f6a' });
  s += door(c, M, tm - 2, 0.6, 4, 8, mix(P.woodDark, P.rust, 0.25), { arch: 'pointed', glass: false, d: 1.62, surround: trimS });
  const sp = [[t0, 46, -12], [t1, 46, -12], [t1, 46, 1.5], [t0, 46, 1.5]], apex = [tm, 74, -5.25];
  s += Q(M, [[t0, 46, 1.5], [t1, 46, 1.5], apex], mix(Rf, P.white, 0.08), { cull: true }) + Q(M, [[t0, 46, -12], [t0, 46, 1.5], apex], mix(Rf, INK, 0.1), { cull: true }) + Q(M, [[t1, 46, 1.5], [t1, 46, -12], apex], mix(Rf, INK, 0.15), { cull: true });
  void sp;
  s += L(M, [tm, 74, -5.25], [tm, 79, -5.25], { sw: 1.8 }) + L(M, [tm - 1.4, 77.4, -5.25], [tm + 1.4, 77.4, -5.25], { sw: 1.8 });
  if (after(c)) { const lp = M.pt(nm, 8, 3); if (lp) pool(c, lp[0], lp[1], 4 * M.k, 3 * M.k, P.glow, 0.2); }
  return { s, foot: [nm, 9.4], light: null };
}

function meetinghouse(c, M, u0, W, S, o) {
  const r = c.r, B = o.col || r.pick(['#a24e38', '#9b4a37', '#ad5a40']), Rf = roofCol(S, r.pick(['#5a5f66', '#4f5560'])), e = 14, D = 56, u1 = u0 + W, um = u0 + W / 2;
  let s = box(M, u0, u1, 0, e, -D, 0, B, { pat: 'brick', patOp: 0.4 });
  s += sideRoof(M, u0, u1, e, 24, 1.5, -D, Rf, B) + R(M, u0 - 0.6, e - 0.6, W + 1.2, 0.9, P.white, { sw: 0.8 }, 1.4);
  // the entrance wing: a white-trimmed gable with a closed glass entrance
  s += box(M, um - 8, um + 8, 0, e + 1, 0, 6, B, { pat: 'brick', patOp: 0.4 });
  s += Q(M, [[um - 8.4, e + 1, 6.05], [um + 8.4, e + 1, 6.05], [um, 23, 6.05]], P.white, { sw: 1 }) + gableRoof(M, um - 9, um + 9, e + 0.7, 23.8, 7, -4, Rf, { pat: false });
  s += R(M, um - 8.4, e + 0.6, 16.8, 0.9, P.white, { sw: 0.8 }, 6.1);
  for (const [a, b] of [[um - 5.5, um - 2.2], [um + 2.2, um + 5.5]]) s += box(M, a, a + 0.9, 0, e + 0.6, 6, 6.9, P.white, { sw: 0.8 }) + box(M, b - 0.9, b, 0, e + 0.6, 6, 6.9, P.white, { sw: 0.8 });
  const gl = after(c) ? mix(WARM, P.white, 0.3) : '#a9c3cc';
  s += R(M, um - 3.4, 0.6, 6.8, 9, gl, { sw: 1 }, 6.08) + L(M, [um, 0.6, 6.1], [um, 9.6, 6.1], { sw: 1 }) + R(M, um - 3.4, 9.6, 6.8, 2.6, gl, { sw: 0.9 }, 6.08);
  if (M.k > 2.5) s += L(M, [um - 0.6, 4.4, 6.12], [um - 0.6, 6.4, 6.12], { sw: 1.4, stroke: P.steel }) + L(M, [um + 0.6, 4.4, 6.12], [um + 0.6, 6.4, 6.12], { sw: 1.4, stroke: P.steel });
  if (after(c)) c.hole(Q(M, [[um - 3.4, 0.6, 6.08], [um + 3.4, 0.6, 6.08], [um + 3.4, 12.2, 6.08], [um - 3.4, 12.2, 6.08]], '#000', { sw: 0 }));
  // tall narrow windows along the front
  for (let wu = u0 + 2.5; wu < u1 - 2; wu += 4.2) if (wu < um - 9.6 || wu > um + 8.4) s += win(c, M, wu, 2.8, 2, 9.2, { trim: P.white, kind: 'casement', lights: 1, p: 0.15 });
  // a slender white steeple and spire on the ridge
  const st = um, sw = -10;
  s += box(M, st - 2.6, st + 2.6, 24, 31, sw - 2.6, sw + 2.6, P.white, { sw: 0.9 }) + box(M, st - 2.9, st + 2.9, 31, 31.7, sw - 2.9, sw + 2.9, P.white, { sw: 0.8 });
  s += box(M, st - 2, st + 2, 31.7, 36.5, sw - 2, sw + 2, P.white, { sw: 0.8 });
  if (M.k > 2) s += R(M, st - 1, 32.6, 2, 3, mix(P.slate, INK, 0.3), { sw: 0.6 }, sw + 2.02);
  const apex = [st, 52, sw];
  s += Q(M, [[st - 2, 36.5, sw + 2], [st + 2, 36.5, sw + 2], apex], P.white, { cull: true, sw: 0.9 }) + Q(M, [[st - 2, 36.5, sw - 2], [st - 2, 36.5, sw + 2], apex], mix(P.white, P.gray, 0.4), { cull: true, sw: 0.9 }) + Q(M, [[st + 2, 36.5, sw + 2], [st + 2, 36.5, sw - 2], apex], mix(P.white, P.gray, 0.5), { cull: true, sw: 0.9 });
  // walk to the door
  s += Q(M, [[um - 3, 0.02, 6], [um + 3, 0.02, 6], [um + 3, 0.02, 30], [um - 3, 0.02, 30]], mix(P.concrete, P.white, 0.2), { sw: 0.8 });
  return { s, foot: [um, 12], light: null, park: [u1 - 2, u1 + 14] };
}

function apartmentBuilding(c, M, u0, W, S, o) {
  const r = c.r, B = o.col || r.pick(APT_BRICK), stone = mix(P.sand, P.white, 0.3), fl = o.floors || r.int(5, 6), fh = 10, e = 3 + fl * fh + 2, D = 90, u1 = u0 + W, um = u0 + W / 2;
  let s = box(M, u0, u1, 0, e, -D, 0, B, { pat: 'brick', patOp: 0.4 });
  s += box(M, u0, u1, 0, 3.6, 0, 0.5, stone, { pat: 'hlines', patOp: 0.3 }) + box(M, u0 - 0.8, u1 + 0.8, e - 1, e + 0.8, -D, 1.6, stone) + box(M, u0, u1, e + 0.8, e + 2.6, -D, 0.2, B, { top: S.snow ? SNOW : undefined });
  s += R(M, u0, 12.6, W, 0.8, stone, { sw: 0.6 }, 0.52);
  const cols = Math.max(4, Math.round(W / 6.2)), step = W / cols, ac = o.ac ?? (S.season !== 'winter');
  for (let f = 0; f < fl; f++) for (let i = 0; i < cols; i++) {
    const wu = u0 + i * step + (step - 3) / 2, fv = 4.6 + f * fh;
    if (f === 0 && Math.abs(wu + 1.5 - um) < 5) continue;
    s += win(c, M, wu, fv, 3, 5.4, { trim: false, sillCol: stone, ac: ac && f > 0 && r.chance(0.22), p: 0.5 });
    if (f > 0 && M.k > 2) s += R(M, wu - 0.2, fv + 5.4, 3.4, 0.7, stone, { sw: 0.5 }, 0.05);
  }
  // fire escapes on the front
  const fe = [u0 + step * 1 - 1, u1 - step * 3 + 1];
  for (const fu of fe) for (let f = 1; f < fl; f++) {
    const fv = 3.6 + f * fh, fw = step * 2 + 1.5;
    s += box(M, fu, fu + fw, fv, fv + 0.3, 0, 3.2, INK, { sw: 0.4, top: mix(INK, P.gray, 0.3) });
    s += box(M, fu, fu + fw, fv + 3.1, fv + 3.3, 3, 3.2, INK, { sw: 0.3 });
    if (M.k > 2) for (let bu = fu; bu <= fu + fw + 0.01; bu += 1.1) s += L(M, [bu, fv, 3.15], [bu, fv + 3.2, 3.15], { sw: 0.5 });
    if (f < fl - 1) s += L(M, [fu + fw * 0.3, fv + 0.2, 1.6], [fu + fw * 0.6, fv + fh, 1.6], { sw: 0.9 }) + L(M, [fu + fw * 0.36, fv + 0.2, 1.6], [fu + fw * 0.66, fv + fh, 1.6], { sw: 0.9 });
    else s += L(M, [fu + fw * 0.2, fv + 3.3, 3.1], [fu + fw * 0.2, e - 0.5, 0.2], { sw: 1 });
  }
  // stone entrance with an arch and a short canopy on poles
  s += Q(M, archPts(um - 4.2, 0, 8.4, 12, 'round', 0.55), stone, { sw: 0.9 }) + door(c, M, um - 3, 1.2, 6, 9.4, mix(P.dark, P.wood, 0.25), { arch: 'round', double: true, d: 0.6 });
  if (o.canopy ?? r.chance(0.6)) {
    const cc = r.pick([P.navy, mix(P.green, INK, 0.3), mix(P.red, INK, 0.3)]);
    s += box(M, um - 3.4, um + 3.4, 10.4, 11.4, 0.6, 9, cc, { top: S.snow ? SNOW : undefined }) + L(M, [um - 3.2, 0, 8.8], [um - 3.2, 10.4, 8.8], { sw: 1.2 }) + L(M, [um + 3.2, 0, 8.8], [um + 3.2, 10.4, 8.8], { sw: 1.2 });
  }
  for (const k2 of [-1, 1]) s += porchLight(c, M, um + k2 * 4.8, 8.4, 0.7);
  s += steps(M, um, 6, 1.2, 0.5, 2.5, mix(P.concrete, P.white, 0.15));
  return { s, foot: [um, 4], light: null };
}

const HOUSE = { 'tudor-row': tudorUnit, victorian, frame: frameHouse, 'brick-two-family': brickTwoFamily, 'semi-detached': semiDetached, church, 'apartment-building': apartmentBuilding, 'grand-victorian': grandVictorian, meetinghouse, school: (c, M, u0, W, S) => schoolBuilding(c, M, u0, W, S) };
const KINDS = Object.keys(HOUSE);

// Turn opts.houses into a laid-out row: [{ type, u0, W, units, gapAfter }]
function layoutRow(c, list, o = {}) {
  const r = c.r, out = [];
  let u = 0;
  list.forEach((h, i) => {
    const type = KINDS.includes(h?.type || h) ? (h.type || h) : 'frame';
    const units = type === 'tudor-row' ? clamp(h.units || r.int(2, 4), 1, 6) : 1;
    const W = WIDTH[type] * units;
    const next = list[i + 1] && (list[i + 1].type || list[i + 1]);
    const gap = next == null ? 0 : (type === 'apartment-building' && next === 'apartment-building') ? 0 : (type === 'meetinghouse' || next === 'meetinghouse') ? 18 : (DETACHED(type) || DETACHED(next)) ? (type.startsWith('grand') || next.startsWith('grand') ? 22 : 10) : 4;
    out.push({ type, u0: u, W, units, gap, setback: SETBACK[type] || 0, i, opts: typeof h === 'object' ? h : {} });
    u += W + gap;
  });
  return { row: out, total: u };
}

// Draw one entry of a row (all units of a Tudor row) into M. Returns { s, feet: [[u, w]...], lights }
function drawHouse(c, M, h, S) {
  const r = c.r, Ms = shifted(M, h.setback, h.u0 + h.W / 2);
  if (h.type === 'tudor-row') {
    const brick = r.pick(TUDOR_BRICK), stucco = r.pick(STUCCO), timber = r.pick(TIMBER), roof = r.pick(SLATE);
    let s = '', feet = [];
    // painter's order: from the far end toward the camera
    const idx = [...Array(h.units).keys()];
    if (!M.flat) idx.sort((a, b) => M.depth(h.u0 + b * 18 + 9) - M.depth(h.u0 + a * 18 + 9));
    const res = [];
    for (const k of idx) {
      const Mu = shifted(M, h.setback, h.u0 + k * 18 + 9);
      const t = tudorUnit(c, Mu, h.u0 + k * 18, 18, S, {
        mirror: k % 2 === 1, brick: mix(brick, r.pick(TUDOR_BRICK), 0.3), stucco: mix(stucco, r.pick(STUCCO), 0.4), timber, roof,
        door: r.pick(['#6b4a30', '#5a3d2b', '#2f4a3a', '#6d2f2a', '#2d3c58']), chimney: k % 2 === 0 && r.chance(0.7), end: k === 0 ? 'left' : k === h.units - 1 ? 'right' : null,
      });
      res[k] = t; s += t.s;
    }
    feet = res.map(t => t.foot);
    return { s, feet };
  }
  const t = HOUSE[h.type](c, Ms, h.u0, h.W, S, { ...h.opts, mirror: h.opts.mirror ?? h.i % 2 === 1, doorLeft: h.i % 2 === 1 });
  return { s: t.s, feet: [t.foot], park: t.park };
}

// ---- yards: the front garden between the house and the sidewalk line (w = YD) --------------------
const YD = 14;
function shrub(c, M, u, w, rr, S, col) {
  const base = col || (S.season === 'winter' ? mix(P.green, P.dark, 0.35) : S.season === 'fall' ? c.r.pick([mix(P.green, P.dark, 0.2), '#7a8a4a', '#b0693a', mix(P.green, P.olive, 0.4)]) : mix(P.green, P.sage, 0.2));
  let s = blob(M, u, rr * 0.8, w, rr, base, { sw: 1 }) + blob(M, u - rr * 0.35, rr * 1.05, w + 0.05, rr * 0.55, mix(base, '#ffffff', 0.12), { sw: 0 });
  if (S.snow) s += blob(M, u, rr * 1.35, w, rr * 0.7, SNOW, { sw: 0.7, sy: 0.4 });
  return s;
}
function hedge(c, M, u0, u1, w0, w1, h, S) {
  const col = S.season === 'winter' ? mix(P.green, P.dark, 0.3) : S.season === 'fall' ? mix(P.green, P.olive, 0.35) : mix(P.green, P.sage, 0.15);
  let s = box(M, u0, u1, 0, h, w0, w1, col, { top: S.snow ? SNOW : mix(col, '#ffffff', 0.15), pat: 'dots', patOp: 0.3 });
  if (M.k > 2) for (let u = u0 + 0.6; u < u1; u += 1.4) s += blob(M, u, h - 0.1, w1, 0.75, S.snow ? SNOW : col, { sw: 0.8, sy: 0.6 });
  return s;
}
function leafScatter(c, M, u0, u1, w0, w1, n, sz = 0.35) {
  const r = c.r;
  let s = '';
  for (let i = 0; i < n; i++) {
    const u = r.range(u0, u1), w = r.range(w0, w1), p = M.pt(u, 0.05, w);
    if (!p) continue;
    const k = M.kAt(u, w), l = clamp(sz * k * r.range(0.7, 1.3), 0.8, 4.2), fl = M.flat ? [0.5, 60] : [0.32, 18];
    s += ellipse(p[0], p[1], f1(l), f1(l * fl[0]), wpick(r, LITTER), { sw: 0, tf: `rotate(${r.int(-fl[1], fl[1])} ${p[0]} ${p[1]})` });
  }
  return s;
}
function yard(c, M, h, feet, S, o = {}) {
  const r = c.r, u0 = h.u0 - (o.padL || 0), u1 = h.u0 + h.W + (o.padR || 0), kind = h.opts.yard || o.yard || YARD[h.type], back = h.setback;
  let s = Q(M, [[u0, 0.01, YD], [u1, 0.01, YD], [u1, 0.01, back], [u0, 0.01, back]], h.type === 'apartment-building' || h.type === 'school' ? mix(P.concrete, P.gray, 0.3) : S.grass, { sw: 0 });
  if (h.type !== 'apartment-building' && h.type !== 'school' && M.k > 1.5 && !S.snow) s += Q(M, [[u0, 0.01, YD], [u1, 0.01, YD], [u1, 0.01, back], [u0, 0.01, back]], pat('dots'), { sw: 0, op: 0.25 });
  // paths from each set of steps to the sidewalk
  for (const [fu, fw] of feet) s += Q(M, [[fu - 1.8, 0.02, YD], [fu + 1.8, 0.02, YD], [fu + 1.8, 0.02, fw + back], [fu - 1.8, 0.02, fw + back]], h.type === 'tudor-row' ? mix(P.brick, P.sand, 0.45) : mix(P.concrete, P.white, 0.2), { sw: 0.8 });
  if (h.opts.park) s += Q(M, [[h.opts.park[0], 0.02, YD], [h.opts.park[1], 0.02, YD], [h.opts.park[1], 0.02, -30], [h.opts.park[0], 0.02, -30]], '#7a7772', { sw: 0.8 });
  // foundation plantings and a garden tree or two
  if (h.type !== 'apartment-building' && h.type !== 'school') {
    for (let u = u0 + 1.8; u < u1 - 1; u += r.range(3.2, 5.5)) if (!feet.some(([fu]) => Math.abs(fu - u) < 3.4)) s += shrub(c, M, u, back + r.range(1.2, 3.5), r.range(1, 1.9), S);
    if (S.season === 'spring' && !S.snow) for (let i = 0; i < 10; i++) { const u = r.range(u0 + 1, u1 - 1), w = r.range(YD - 3, YD - 1.6); s += blob(M, u, 0.7, w, 0.22, r.pick([P.red, P.yellow, P.pink, P.white]), { sw: 0.4 }); }
    if (S.season === 'summer' && !S.snow) for (let i = 0; i < 3; i++) s += blob(M, r.range(u0 + 2, u1 - 2), 1.6, back + 2.5, 0.9, r.pick(['#8fa8d8', '#d8a0c0', P.white]), { sw: 0.7 });
  }
  if (S.litter > 0 && !S.snow) s += leafScatter(c, M, u0, u1, back, YD, Math.round(S.litter * (u1 - u0) * 1.6));
  // the front edge
  const gaps = feet.map(([fu]) => [fu - 2, fu + 2]);
  const runs = [];
  let a = u0;
  for (const [g0, g1] of gaps.sort((x, y) => x[0] - y[0])) { if (g0 > a) runs.push([a, g0]); a = Math.max(a, g1); }
  if (a < u1) runs.push([a, u1]);
  const brick = mix(P.brick, P.rust, r.range(0, 0.4)), stone = mix(P.sand, P.white, 0.3);
  for (const [a0, a1] of runs) {
    if (kind === 'brick-wall') {
      s += box(M, a0, a1, 0, 2.2, YD - 1.1, YD, brick, { pat: 'brick', patOp: 0.4 }) + box(M, a0 - 0.1, a1 + 0.1, 2.2, 2.6, YD - 1.25, YD + 0.15, S.snow ? SNOW : stone, { sw: 0.8 });
      for (const pu of [a0, a1 - 1.4]) s += box(M, pu, pu + 1.4, 0, 3.2, YD - 1.3, YD + 0.1, brick, { pat: 'brick', patOp: 0.4 }) + box(M, pu - 0.15, pu + 1.55, 3.2, 3.6, YD - 1.45, YD + 0.25, stone, { sw: 0.7 });
      if (r.chance(0.5)) s += hedge(c, M, a0 + 0.2, a1 - 0.2, YD - 3.2, YD - 1.3, 3.4, S);
    } else if (kind === 'hedge') {
      s += hedge(c, M, a0, a1, YD - 2.6, YD - 0.4, h.type.startsWith('grand') ? 4.6 : 3.4, S);
    } else if (kind === 'chain') {
      s += Q(M, [[a0, 0, YD - 0.3], [a1, 0, YD - 0.3], [a1, 3.6, YD - 0.3], [a0, 3.6, YD - 0.3]], pat('cross'), { sw: 0, op: 0.85 }) + L(M, [a0, 3.6, YD - 0.3], [a1, 3.6, YD - 0.3], { sw: 1.3, stroke: P.steel });
      for (let pu = a0; pu <= a1 + 0.01; pu += Math.max(3, (a1 - a0) / Math.ceil((a1 - a0) / 7))) s += L(M, [pu, 0, YD - 0.3], [pu, 3.9, YD - 0.3], { sw: 1.6, stroke: P.steel });
    } else if (kind === 'iron') {
      s += box(M, a0, a1, 0, 1, YD - 0.9, YD, h.type === 'church' ? stone : brick, { pat: 'brick', patOp: 0.3, top: S.snow ? SNOW : undefined });
      s += L(M, [a0, 3.4, YD - 0.45], [a1, 3.4, YD - 0.45], { sw: 1.3 }) + L(M, [a0, 1.4, YD - 0.45], [a1, 1.4, YD - 0.45], { sw: 1 });
      if (M.k > 2) for (let pu = a0 + 0.3; pu < a1; pu += 0.55) s += L(M, [pu, 1, YD - 0.45], [pu, 3.8, YD - 0.45], { sw: 0.8 });
      else s += Q(M, [[a0, 1, YD - 0.45], [a1, 1, YD - 0.45], [a1, 3.5, YD - 0.45], [a0, 3.5, YD - 0.45]], pat('vlines'), { sw: 0, op: 0.8 });
    }
  }
  if (kind === 'chain' || kind === 'iron') for (const [g0, g1] of gaps) s += L(M, [g0, 0, YD - 0.4], [g0, 4, YD - 0.4], { sw: 1.8, stroke: kind === 'chain' ? P.steel : INK }) + L(M, [g1, 0, YD - 0.4], [g1, 4, YD - 0.4], { sw: 1.8, stroke: kind === 'chain' ? P.steel : INK });
  // a few true details
  if (h.type === 'frame' && r.chance(0.35) && M.k > 2.5) { const u = u0 + 3; s += blob(M, u, 0.4, YD - 4, 0.9, P.white, { sw: 0.8, sy: 0.4 }) + blob(M, u, 1.6, YD - 4, 0.5, mix(P.sky, P.white, 0.5), { sw: 0.8, sx: 0.7, sy: 1.5 }) + blob(M, u, 2.9, YD - 4, 0.38, P.white, { sw: 0.7 }); }
  if (r.chance(0.3) && h.type !== 'church' && M.k > 2.5) s += box(M, u1 - 4, u1 - 2.1, 0, 3.4, YD - 3.5, YD - 1.8, r.pick([P.blue, P.green, INK]), { sw: 0.8 }) + box(M, u1 - 1.9, u1 - 0.1, 0, 3.4, YD - 3.5, YD - 1.8, mix(P.green, P.dark, 0.3), { sw: 0.8 });
  return s;
}

// ---- trees, cars, lamps -------------------------------------------------------------------
// A street tree as a billboard: trunk base (x, y), scale s (1 = about 150 px to the first fork). Returns { trunk, crown }.
function streetTree(c, x, y, s, S, o = {}) {
  const r = c.r, kind = o.kind || r.pick(['plane', 'plane', 'oak', 'linden']), lv = clamp(o.leaves ?? S.leaves, 0, 1);
  const fork = (o.h || 150) * s, w0 = (kind === 'oak' ? 8 : 7) * s, w1 = 4.6 * s;
  const bark = kind === 'plane' ? '#b8b08c' : kind === 'oak' ? '#5d5246' : '#6e6556';
  const tp = [[x - w0, y], [x - w1, y - fork], [x + w1, y - fork], [x + w0, y]].map(p => p.map(f1));
  let trunk = poly(tp, bark, { sw: clamp(1.2 * s, 0.4, 1.6) });
  if (kind === 'plane') {
    let patches = '';
    for (let i = 0; i < 16; i++) patches += ellipse(f1(x + r.range(-w0, w0)), f1(y - r.range(0, fork)), f1(r.range(2, 5) * s), f1(r.range(3, 8) * s), r.pick(['#e6dfc0', '#8f8c6a', '#a3a07c', '#d8d0a8']), { sw: 0 });
    trunk += c.clip(poly(tp, '#fff', { sw: 0 }), patches);
  } else trunk += c.clip(poly(tp, '#fff', { sw: 0 }), shade(x - w0, y - fork, w0 * 2, fork, 'vlines', 0.5));
  if (S.snow) trunk += ellipse(x, f1(y - 1), f1(w0 * 1.6), f1(2.4 * s), SNOW, { sw: 0.8 });
  // limbs, recursively: a leader carries on up, side limbs leave it; tips carry leaf clumps
  let limbs = '', leaves = '';
  const tips = [], limbCol = kind === 'plane' ? mix(bark, P.gray, 0.25) : bark;
  const grow = (x0, y0, ang, len, wd, depth) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    limbs += capsule([[f1(x0), f1(y0)], [f1((x0 + x1) / 2 + r.range(-2, 2) * s), f1((y0 + y1) / 2)], [f1(x1), f1(y1)]], f1(Math.max(0.6, wd)), limbCol);
    tips.push([x1, y1, depth]);
    if (depth <= 0) return;
    const n = r.int(2, 3);
    for (let i = 0; i < n; i++) grow(x1, y1, ang + (i - (n - 1) / 2) * r.range(0.35, 0.6) + r.range(-0.12, 0.12), len * r.range(0.62, 0.76), wd * 0.6, depth - 1);
  };
  const spread = o.spread ?? 1, top = y - fork;
  grow(x, top + 2, -Math.PI / 2 + r.range(-0.08, 0.08), 64 * s, w1 * 1.5, 4);
  grow(x, top + 14 * s, -Math.PI / 2 - 0.62 * spread, 54 * s, w1, 4);
  grow(x, top + 6 * s, -Math.PI / 2 + 0.6 * spread, 56 * s, w1, 4);
  if (r.chance(0.6)) grow(x, top + 24 * s, -Math.PI / 2 + (r.chance(0.5) ? 1 : -1) * 0.95 * spread, 42 * s, w1 * 0.8, 3);
  if (S.snow) limbs += tips.filter(t => t[2] < 2 && r.chance(0.5)).map(([tx, ty]) => ellipse(f1(tx), f1(ty), f1(4 * s), f1(1.5 * s), SNOW, { sw: 0 })).join('');
  const palette = LEAVES[S.season === 'winter' ? 'fall' : S.season] || LEAVES.fall;
  for (const [tx, ty, dp] of tips) {
    if (dp > 3 || !r.chance(lv * (dp === 3 ? 0.7 : 1))) continue;
    const n = r.int(3, 5) + (dp === 3 ? 2 : 0), base = wpick(r, palette), sp2 = dp === 3 ? 1.8 : 1;
    for (let i = 0; i < n; i++) {
      const cx = tx + r.range(-9, 9) * s * sp2, cy = ty + r.range(-7, 7) * s * sp2, rr = r.range(3.2, 5.6) * s;
      if (o.minY != null && cy > o.minY) continue;
      const col = r.chance(0.75) ? base : wpick(r, palette);
      leaves += ellipse(f1(cx), f1(cy), f1(rr * 1.15), f1(rr * 0.85), col, { sw: clamp(0.8 * s, 0.3, 1) });
    }
  }
  // a few leaves on the wind
  let falling = '';
  if (S.season === 'fall' && lv > 0.05 && lv < 0.95 && c.wx !== 'snow') for (let i = 0; i < 6; i++) { const fx = x + r.range(-90, 90) * s, fy = y - r.range(10, fork + 40 * s); falling += ellipse(f1(fx), f1(fy), f1(2.6 * s + 0.8), f1(1.3 * s + 0.5), wpick(r, LITTER), { sw: 0, tf: `rotate(${r.int(-70, 70)} ${f1(fx)} ${f1(fy)})` }); }
  return { trunk, crown: limbs + leaves + falling };
}

// A car from the side, nose right (flip: nose left), wheels on (x, y); ~220 x 75 units at s = 1. (after streets.js)
function car(c, x, y, s, col, o = {}) {
  const kind = o.kind || 'sedan', dir = o.flip ? -1 : 1;
  let out = scaled(x, y, s, () => {
    const glass = after(c) ? mix(P.navy, P.slate, 0.4) : '#a9c3cc';
    let t = ellipse(0, 0, 108, 4, INK, { sw: 0, op: 0.2 });
    if (kind === 'van') {
      t += path('M-110 -14L-110 -86Q-110 -96 -100 -96L40 -96Q52 -96 60 -84L92 -52L104 -46Q110 -42 110 -32L110 -14Z', col, { sw: 1.4 });
      t += poly([[46, -88], [58, -88], [88, -54], [46, -54]], glass, { sw: 1.2 }) + poly([[-6, -88], [38, -88], [38, -54], [-6, -54]], glass, { sw: 1.2 }) + poly([[-96, -88], [-14, -88], [-14, -54], [-96, -54]], glass, { sw: 1.2 });
      t += line(-110, -30, 110, -30, { sw: 0.7, op: 0.3 }) + line(40, -54, 42, -18, { sw: 0.9, op: 0.6 }) + line(-14, -54, -14, -18, { sw: 0.9, op: 0.6 });
    } else {
      t += path(kind === 'suv'
        ? 'M-110 -14L-110 -62Q-109 -72 -98 -73L22 -73Q28 -73 33 -68L58 -48L100 -43Q110 -40 110 -30L110 -14Z'
        : 'M-110 -14L-110 -36Q-109 -44 -100 -46L-80 -48L-58 -70Q-55 -73 -48 -73L20 -73Q27 -73 32 -69L58 -48L100 -42Q110 -40 110 -30L110 -14Z', col, { sw: 1.4 });
      t += poly(kind === 'suv' ? [[-102, -50], [-102, -66], [-20, -66], [-20, -50]] : [[-74, -48], [-55, -66], [-18, -66], [-18, -48]], glass, { sw: 1.2 });
      t += poly([[-12, -48], [-12, -66], [18, -66], [25, -63], [48, -48]], glass, { sw: 1.2 });
      t += line(-15, -48, -15, -18, { sw: 0.9, op: 0.6 }) + line(52, -46, 54, -20, { sw: 0.9, op: 0.6 }) + line(-110, -30, 110, -30, { sw: 0.7, op: 0.3 });
    }
    t += rect(102, -40, 8, 6, P.white, { rx: 2, sw: 0.9 }) + rect(-111, -42, 5, 8, P.red, { rx: 1.5, sw: 0.9 });
    if (c.wx === 'snow') t += path(kind === 'van' ? 'M-108 -96q80 -9 148 0Z' : kind === 'suv' ? 'M-104 -73q60 -9 126 0Z' : 'M-56 -73q36 -9 76 0Z', SNOW, { sw: 1 });
    if (o.leaves) for (let i = 0; i < 7; i++) t += ellipse(c.r.range(-90, 20), -73 + c.r.range(-1, 1), 3.4, 1.4, wpick(c.r, LITTER), { sw: 0 });
    for (const wx of [-68, 70]) t += circle(wx, -15, 15, '#2b2a28', { sw: 1.3 }) + circle(wx, -15, 7, P.gray, { sw: 1 });
    return t;
  }, o.flip);
  if (o.hazard) for (const hx of [x + dir * 104 * s, x - dir * 108 * s]) { const d = circle(f1(hx), f1(y - 38 * s), f1(4 * s), P.orange, { sw: 0.8 }); out += shine(c, d); c.glow(circle(f1(hx), f1(y - 38 * s), f1(14 * s), P.orange, { sw: 0, op: 0.55 })); }
  return out;
}

// A cobra-head street lamp rooted at (x, y), h tall, scaled by s.
function lamp(c, x, y, h = 150, dir = 1, s = 1, col = P.slate) {
  const hx = x + dir * 22 * s, top = y - h;
  let out = capsule([[f1(x), f1(y)], [f1(x), f1(top)]], f1(3.2 * s), col) + path(`M${f1(x)} ${f1(top + 2 * s)}Q${f1(x + dir * 4 * s)} ${f1(top - 10 * s)} ${f1(hx)} ${f1(top - 8 * s)}`, 'none', { sw: 2.6 * s, stroke: col })
    + rect(f1(hx - 8 * s), f1(top - 12 * s), f1(16 * s), f1(6 * s), col, { sw: 1, rx: 2 * s });
  if (after(c)) { out += shine(c, rect(f1(hx - 6 * s), f1(top - 7 * s), f1(12 * s), f1(3 * s), P.glow, { sw: 0 })); pool(c, hx, y + 2, 60 * s, 11 * s, P.glow, 0.18); pool(c, hx, top - 4 * s, 16 * s, 10 * s, P.glow, 0.4); }
  return out;
}
const hydrant = (x, y, s = 1.3) => has('fire-hydrant') ? prop('fire-hydrant', x, y, s * 0.75)
  : rect(x - 6 * s, y - 24 * s, 12 * s, 24 * s, P.red, { sw: 1.2, rx: 3 }) + rect(x - 9 * s, y - 18 * s, 18 * s, 5 * s, P.red, { sw: 1 });

// Dappled tree shade: dark leaf-shadow patches with sunlit gaps, between y0 and y1; flat squashes them onto the ground.
function dapple(c, x0, x1, y0, y1, o = {}) {
  const r = c.r;
  let s = '', flecks = '';
  const n = o.n || 30;
  for (let i = 0; i < n; i++) {
    const x = r.range(x0, x1), y = r.range(y0, y1), t = o.persp ? clamp((y - o.persp) / (300 - o.persp), 0.12, 1.2) : 1, k = (o.scale || 1) * t;
    const m = r.int(7, 13), sq = o.flat ? 0.38 : 0.8;
    for (let j = 0; j < m; j++) { const ex = x + r.range(-26, 26) * k, ey = y + r.range(-16, 16) * k * sq, rx = r.range(4, 11) * k; s += ellipse(f1(ex), f1(ey), f1(rx), f1(rx * sq * r.range(0.6, 1)), '#16202c', { sw: 0, tf: `rotate(${r.int(-25, 25)} ${f1(ex)} ${f1(ey)})` }); }
  }
  for (let i = 0; i < n * 0.8; i++) { const x = r.range(x0, x1), y = r.range(y0, y1); flecks += ellipse(f1(x), f1(y), f1(r.range(2, 5)), f1(r.range(1, 2.4) * (o.flat ? 0.6 : 1.1)), '#fff4d0', { sw: 0 }); }
  return g(s, { op: o.op ?? 0.26 }) + g(flecks, { op: 0.22 });
}

// Ground in tree shade: a translucent shadow with sunlit gaps.
function shadeGround(c, x, y, w, h, o = {}) {
  const r = c.r;
  let sun = '';
  for (let i = 0; i < 26; i++) {
    const cx = r.range(x, x + w), cy = r.range(y, y + h), k = o.persp ? clamp((cy - o.persp) / (300 - o.persp), 0.1, 1.2) : 1, m = r.int(3, 7);
    for (let j = 0; j < m; j++) { const ex = cx + r.range(-24, 24) * k, ey = cy + r.range(-5, 5) * k, rx = r.range(5, 14) * k; sun += ellipse(f1(ex), f1(ey), f1(rx), f1(rx * r.range(0.25, 0.4)), '#fff2c8', { sw: 0 }); }
  }
  return rect(x, y, w, h, '#1d2533', { sw: 0, op: 0.22 }) + g(sun, { op: 0.42 });
}
// A bike stencil and an arrow painted on a lane, at (x, y), size s.
const bikeStencil = (x, y, s, sq = 1) => scaled(x, y, s, () => circle(-7, 0, 5, 'none', { sw: 1.4, stroke: P.white }) + circle(7, 0, 5, 'none', { sw: 1.4, stroke: P.white }) + path('M-7 0L-1 -7L7 0M-1 -7L5 -7M-2 -10L1 -10', 'none', { sw: 1.4, stroke: P.white }), false).replace('scale(', `scale(`).replace(/scale\(([-\d.]+) ([-\d.]+)\)/, (m, a, b) => `scale(${a} ${+(b * sq).toFixed(3)})`);

// Distant prewar apartment buildings rising behind the houses (screen space, hazy with distance).
function backdropApartments(c, y0, yb, o = {}) {
  const r = c.r, [t, b] = c.T.sky, haze = mix(b, t, 0.3);
  let s = '', x = -10 + r.range(-20, 0);
  while (x < 410) {
    const w = r.range(70, 120), top = y0 + r.range(-10, 30), col = mix(r.pick(APT_BRICK), haze, o.haze ?? 0.35);
    s += rect(f1(x), f1(top), f1(w), f1(yb - top), col, { sw: 1.1 }) + rect(f1(x - 2), f1(top - 3), f1(w + 4), 5, mix(col, P.white, 0.2), { sw: 0.9 });
    for (let yy = top + 10; yy < yb - 8; yy += 15) for (let xx = x + 6; xx < x + w - 8; xx += 12) {
      const on = c.dark && r.chance(0.45);
      s += rect(f1(xx), f1(yy), 6, 8, on ? P.glow : mix(GLASS, haze, 0.3), { sw: 0 });
      if (on) c.hole(rect(f1(xx), f1(yy), 6, 8, '#000', { sw: 0 }));
    }
    if (r.chance(0.5)) { const wx = x + w * 0.4; s += line(f1(wx), f1(top), f1(wx), f1(top - 6), { sw: 1 }) + line(f1(wx + 10), f1(top), f1(wx + 10), f1(top - 6), { sw: 1 }) + rect(f1(wx - 1), f1(top - 15), 12, 9, mix(P.wood, haze, 0.3), { sw: 1 }) + poly([[f1(wx - 2), f1(top - 15)], [f1(wx + 5), f1(top - 19)], [f1(wx + 12), f1(top - 15)]], mix(P.dark, haze, 0.3), { sw: 1 }); }
    x += w + r.range(-4, 10);
  }
  return s;
}
// Backyard trees and rooftops showing between and above the houses.
function backyards(c, S, yb) {
  const r = c.r;
  let s = '';
  for (let x = -20; x < 420; x += r.range(40, 80)) {
    const y = yb - r.range(70, 110), rr = r.range(26, 44);
    if (S.leaves < 0.15) { s += line(f1(x), f1(yb - 40), f1(x), f1(y - rr * 0.6), { sw: 1.4, op: 0.6 }) + line(f1(x), f1(y), f1(x - rr * 0.6), f1(y - rr * 0.8), { sw: 1, op: 0.6 }) + line(f1(x), f1(y + 6), f1(x + rr * 0.6), f1(y - rr * 0.7), { sw: 1, op: 0.6 }); continue; }
    const col = mix(wpick(r, LEAVES[S.season === 'winter' ? 'fall' : S.season]), c.T.sky[1], 0.35);
    for (let i = 0; i < 4; i++) s += circle(f1(x + r.range(-rr, rr) * 0.6), f1(y + r.range(-rr, rr) * 0.4), f1(rr * r.range(0.45, 0.7)), col, { sw: 1 });
  }
  return s;
}

export const bases = {
  // One side of a residential block, square-on from the street (view 'sidewalk'), or looking down it (view 'down-the-block').
  // opts: houses [types left to right: 'tudor-row' (or { type: 'tudor-row', units: 3 }), 'victorian', 'frame', 'brick-two-family',
  //   'semi-detached', 'grand-victorian', 'church', 'meetinghouse', 'apartment-building'], season ('fall'|'summer'|'winter'|'spring'),
  //   leaves (0-1 left on the trees), leafLitter (0-1 drifts on the ground), shade (dappled tree shade), cars (true|false|'packed'),
  //   driveways ('empty' | 'cars'), backdrop ('none'|'apartments'), oneWay (bike lane), bikeLaneCar, trees (true), view.
  // view 'street' (across the roadway from our curb) adds: parked (0-1, both parking lanes), doubleParked, sweeper, buses (0-10),
  //   trucks (0-6 garbage trucks), filmShoot, parkingGap (a car-length gap mid-block), oneWay (one-way street: arrow, no centre line),
  //   nearParked (0-1, our side's parking lane; default from parked, 0 with doubleParked),
  //   lampX, treeX (far-side tree positions), bins. Slots: near-lane, lane, double-parked, far-lane (scaled for the big-vehicle
  //   props), parking-gap (scaled for the car props), far-sidewalk(-left|-right), at-gate, on-stoop, in-street, crew-chair (film).
  'mixed-house-block': {
    label: 'Residential block: Tudor rows, frame houses, driveways',
    draw(c) {
      return (c.opts.view === 'down-the-block' ? downTheBlock : c.opts.view === 'street' ? streetView : sidewalkView)(c);
    },
  },
};
export const locations = [
  { id: 'tudor-rows-beside-houses', name: 'Tudor rowhouses beside single-family homes', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { houses: ['victorian', { type: 'tudor-row', units: 3 }, 'frame'], season: 'fall' }, tags: ['street', 'residential'] },
  { id: 'single-family-block-fall', name: 'Single-family block in fall', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { houses: ['frame', 'victorian', 'brick-two-family', 'semi-detached'], leaves: 0.45, cars: 'packed', driveways: 'empty', shade: true }, tags: ['street', 'residential'] },
  { id: 'down-a-tree-lined-block', name: 'Down a tree-lined block of Tudors and frame houses', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { view: 'down-the-block', houses: [{ type: 'tudor-row', units: 3 }, 'victorian', 'frame', 'brick-two-family'], shade: true }, tags: ['street', 'residential'] },
  { id: 'one-way-bike-lane-fall', name: 'One-way street with a bike lane in fall', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { view: 'down-the-block', houses: ['frame', 'victorian', 'frame', 'victorian', 'brick-two-family'], oneWay: true, bikeLaneCar: true, leaves: 0.3, leafLitter: 0.9 }, tags: ['street', 'residential', 'bike'] },
  { id: 'driveways-empty-curb-packed', name: 'Empty driveways and a packed curb', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { view: 'down-the-block', houses: ['victorian', 'frame', 'semi-detached', 'frame'], cars: 'packed', driveways: 'empty', leaves: 0.5 }, tags: ['street', 'residential', 'cars'] },
  { id: 'victorians-among-apartments', name: 'Victorian houses in a sea of apartment buildings', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { houses: ['grand-victorian', 'grand-victorian', 'grand-victorian'], backdrop: 'apartments', season: 'fall', leaves: 0.5 }, tags: ['street', 'residential', 'historic'] },
  { id: 'church-and-apartment-block', name: 'Church between prewar apartment buildings', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { houses: ['apartment-building', 'church', 'apartment-building'], leaves: 0.5 }, tags: ['street', 'residential', 'church'] },
  { id: 'meetinghouse-on-a-house-block', name: 'Quiet meetinghouse on a street of houses', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { houses: ['frame', 'meetinghouse', 'brick-two-family'], leaves: 0.4 }, tags: ['street', 'residential', 'church'] },
  { id: 'quiet-residential-corner', name: 'Quiet residential corner', hood: 'Brooklyn', base: 'residential-corner',
    opts: { signal: 'stop', apartments: true, houses: [{ type: 'tudor-row', units: 3 }, 'victorian', 'frame'] }, tags: ['street', 'residential', 'corner'] },
  { id: 'school-bus-corner', name: 'Corner where the school buses line up', hood: 'Brooklyn', base: 'residential-corner',
    opts: { signal: 'light', buses: 5, houses: ['brick-two-family', 'frame', 'victorian'] }, tags: ['street', 'residential', 'corner', 'school'] },
  // view 'street': from our curb straight across the roadway (vehicles side-on in their lanes)
  { id: 'alternate-side-parking-day', name: 'Alternate-side parking day', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { view: 'street', houses: ['frame', { type: 'tudor-row', units: 3 }, 'victorian'], parked: 1, doubleParked: true, sweeper: true, oneWay: true }, tags: ['street', 'residential'] },
  { id: 'street-packed-with-school-buses', name: 'Street packed with school buses', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { view: 'street', houses: ['brick-two-family', 'school', 'frame'], buses: 8, season: 'fall', leaves: 0.6 }, tags: ['street', 'residential'] },
  { id: 'garbage-trucks-idling-on-the-block', name: 'Garbage trucks idling on the block', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { view: 'street', houses: ['brick-two-family', 'semi-detached', 'brick-two-family'], trucks: 4, parked: 0.6, leaves: 0.45 }, tags: ['street', 'residential'] },
  { id: 'parallel-parking-practice', name: 'Parallel parking practice', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { view: 'street', houses: ['victorian', 'frame', 'brick-two-family'], parked: 0.9, parkingGap: true }, tags: ['street', 'residential'] },
  { id: 'film-shoot-on-the-block', name: 'Film shoot on the block', hood: 'Brooklyn', base: 'mixed-house-block',
    opts: { view: 'street', houses: ['frame', 'grand-victorian', { type: 'tudor-row', units: 2 }], filmShoot: true, parked: 0.5, season: 'fall', leaves: 0.5 }, tags: ['street', 'residential'] },
];

const MIXES = [
  ['frame', { type: 'tudor-row', units: 3 }, 'victorian'],
  ['victorian', { type: 'tudor-row', units: 3 }, 'brick-two-family'],
  ['brick-two-family', { type: 'tudor-row', units: 2 }, 'frame', 'victorian'],
  ['semi-detached', 'frame', { type: 'tudor-row', units: 2 }],
];
const houseList = c => (Array.isArray(c.opts.houses) && c.opts.houses.length ? c.opts.houses : c.r.pick(MIXES));

function sidewalkView(c) {
  const o = c.opts, r = c.r, S = seasonOf(c), yb = 194;
  const { row, total } = layoutRow(c, houseList(c));
  const tallest = Math.max(...row.map(h => HEIGHT[h.type] - (SETBACK[h.type] || 0) * 0.3));
  const ky = clamp(184 / tallest, 3.9, 5.5), kx = clamp(440 / Math.max(1, total), 3.4, ky * 1.05), x0 = 200 - (total * kx) / 2;
  const M = flatFrame(x0, yb, kx, ky, 1.5);
  const ySw = f1(yb + YD * 1.5), yCurb = 276;
  const urban = row.filter(h => ['apartment-building', 'church'].includes(h.type)).length >= row.length / 2;
  let back = sky(c, 0, 0, 400, yb + 4, { skyline: false });
  if (o.backdrop === 'apartments') back += backdropApartments(c, 4, yb);
  else back += backyards(c, S, yb);
  // driveways between detached houses: concrete running back to a garage
  const drives = [];
  row.forEach((h, i) => {
    const nx = row[i + 1];
    if (!nx || h.gap < 8) return;
    const a = h.u0 + h.W + 0.8, b = nx.u0 - 0.8;
    drives.push([a, b]);
    back += Q(M, [[a, 0.01, YD], [b, 0.01, YD], [b, 0.01, -34], [a, 0.01, -34]], S.snow ? SNOW : mix(P.concrete, P.gray, 0.25), { sw: 0.9 });
    if (!S.snow) back += Q(M, [[a + 1.2, 0.02, YD], [a + 2.6, 0.02, YD], [a + 2.6, 0.02, -34], [a + 1.2, 0.02, -34]], mix(P.concrete, P.dark, 0.15), { sw: 0, op: 0.5 }) + Q(M, [[b - 2.6, 0.02, YD], [b - 1.2, 0.02, YD], [b - 1.2, 0.02, -34], [b - 2.6, 0.02, -34]], mix(P.concrete, P.dark, 0.15), { sw: 0, op: 0.5 });
    if (b - a > 7) back += box(M, a + 0.5, b - 0.5, 0, 8.4, -50, -34, mix(r.pick(SIDING), P.gray, 0.2), { pat: 'hlines', patOp: 0.35 }) + R(M, a + 1.3, 0, b - a - 2.6, 7, P.white, { sw: 0.9 }, -33.9) + (M.k > 2 ? R(M, a + 1.3, 0, b - a - 2.6, 7, pat('hlines'), { sw: 0, op: 0.6 }, -33.85) : '') + Q(M, [[a, 8.4, -33.6], [b, 8.4, -33.6], [(a + b) / 2, 11, -33.6]], mix(SLATE[0], P.gray, 0.3), { sw: 0.9 });
    if (b - a > 7 && o.driveways !== 'empty' && r.chance(o.driveways === 'cars' ? 1 : 0.35)) {
      const p = M.pt((a + b) / 2, 0, -14);
      back += carRear(c, p[0], p[1], (b - a) * kx / 64, r.pick(CARS));
    }
    if (!S.snow && S.litter > 0) back += leafScatter(c, M, a, b, -30, YD, Math.round(S.litter * 14));
  });
  // houses, deepest first, then their gardens
  const order = [...row].sort((a, b) => a.setback - b.setback);
  const feetAll = [];
  for (const h of order) {
    const d = drawHouse(c, M, h, S);
    back += d.s;
    h.feet = d.feet; h.park = d.park;
    feetAll.push(...d.feet.map(([u, w]) => [u, w + h.setback, h]));
  }
  for (const h of order) back += yard(c, M, { ...h, opts: { ...h.opts, park: h.park } }, h.feet, S, { padL: h.gap && h.i === 0 ? 0 : 0 });
  // sidewalk flags, tree pits, curb cuts at the driveways, curb, gutter, road
  const wet = S.wet, swCol = wet ? mix(P.concrete, P.slate, 0.25) : mix(P.concrete, P.white, 0.25);
  back += rect(-2, ySw, 404, yCurb - ySw, S.snow ? SNOW : swCol, { sw: 0 }) + line(-2, ySw, 402, ySw, { sw: 1.2 });
  for (const yy of [ySw + 19, ySw + 40]) back += line(-2, f1(yy), 402, f1(yy), { sw: 0.7, op: 0.35 });
  for (let x = -40; x < 440; x += 26 * (kx / 4.4) * 1.0 + 20) back += line(f1(x), ySw, f1(x + (x - 200) * 0.3), yCurb, { sw: 0.7, op: 0.35 });
  for (const [a, b] of drives) { const pa = M.pt(a, 0, YD)[0], pb = M.pt(b, 0, YD)[0]; back += poly([[pa, yCurb - 12], [pb, yCurb - 12], [pb + 8, yCurb], [pa - 8, yCurb]], mix(swCol, P.white, 0.15), { sw: 0.8 }); }
  // trees along the curb
  const treesX = o.treeX || (o.trees === false ? [] : [30, 372]);
  const crowns = [];
  for (const tx of treesX) {
    back += poly([[tx - 17, yCurb - 13], [tx + 17, yCurb - 13], [tx + 20, yCurb - 2], [tx - 20, yCurb - 2]], S.snow ? SNOW : '#5f4a3a', { sw: 1 });
    if (!S.snow) back += leafScatter(c, flatFrame(tx - 20, yCurb - 2, 1, 1, 1), 2, 38, 0, -11, Math.round(8 + S.litter * 24), 2.6);
    if (r.chance(0.5)) back += rect(tx - 19, yCurb - 20, 38, 2, INK, { sw: 0 }) + [tx - 19, tx + 19].map(px => rect(px - 1, yCurb - 20, 2, 9, INK, { sw: 0 })).join('');
    const t = streetTree(c, tx, yCurb - 8, 1.05, S, { h: 158, minY: 80 });
    back += t.trunk; crowns.push(t.crown);
  }
  // leaves on the sidewalk and banked in the gutter
  if (!S.snow) {
    back += leafScatter(c, flatFrame(0, ySw, 1, 1, 1), 0, 400, 2, yCurb - ySw - 2, Math.round(10 + S.litter * 90), 3);
    if (S.litter > 0.6) for (let i = 0; i < 5; i++) { const lx = r.range(0, 400), ly = r.range(ySw + 6, yCurb - 6); back += ellipse(f1(lx), f1(ly), f1(r.range(18, 34)), f1(r.range(3, 6)), mix(wpick(r, LITTER), P.wood, 0.3), { sw: 0 }) + leafScatter(c, flatFrame(lx - 30, ly, 1, 1, 1), 0, 60, -4, 4, 34, 3); }
  }
  back += rect(-2, yCurb, 404, 5, S.snow ? SNOW : P.gray, { sw: 1.2 });
  for (const [a, b] of drives) { const pa = M.pt(a, 0, YD)[0], pb = M.pt(b, 0, YD)[0]; back += rect(f1(pa - 8), yCurb, f1(pb - pa + 16), 3, mix(P.gray, P.white, 0.3), { sw: 0.8 }); }
  back += rect(-2, yCurb + 5, 404, 300 - yCurb, wet ? mix(ROAD, P.slate, 0.3) : ROAD, { sw: 0 }) + shade(-2, yCurb + 5, 404, 30, 'dots', 0.3);
  if (o.oneWay) back += rect(-2, yCurb + 6, 404, 18, mix(P.green, P.teal, 0.3), { sw: 0, op: 0.9 }) + line(-2, yCurb + 24, 402, yCurb + 24, { sw: 2, stroke: P.white }) + bikeStencil(120, yCurb + 16, 0.7) + poly([[260, yCurb + 13], [284, yCurb + 13], [284, yCurb + 10], [294, yCurb + 15.5], [284, yCurb + 21], [284, yCurb + 18], [260, yCurb + 18]], P.white, { sw: 0 });
  if (!S.snow) back += leafScatter(c, flatFrame(0, yCurb + 5, 1, 1, 1), 0, 400, 0, 6, Math.round(30 + S.litter * 120), 2.6);
  if (S.snow) back += rect(-2, yCurb + 5, 404, 6, SNOW, { sw: 0, rx: 3 });
  if (wet) for (let i = 0; i < 6; i++) back += ellipse(f1(r.range(20, 380)), f1(r.range(ySw + 8, yCurb - 4)), f1(r.range(10, 22)), 2, '#c9d4d8', { sw: 0, op: 0.7 });
  // street furniture: a lamp, a hydrant, bins out on the curb
  back += lamp(c, o.lampX ?? 318, yCurb - 2, 168, -1, 1.05);
  back += hydrant(o.hydrantX ?? 150, yCurb - 2, 1.25);
  if (o.bins ?? r.chance(0.45)) back += (has('recycling-bin') ? prop('recycling-bin', 290, yCurb - 4, 0.9) + prop('recycling-bin', 306, yCurb - 6, 0.9) : '') + rect(316, yCurb - 34, 18, 30, P.dark, { sw: 1, rx: 2 });
  if (S.season === 'fall' && r.chance(0.6)) back += ellipse(70, f1(yCurb - 9), 16, 7, P.dark, { sw: 1 }) + leafScatter(c, flatFrame(54, yCurb - 13, 1, 1, 1), 0, 32, -3, 3, 12, 3) + path(`M62 ${yCurb - 14}q8 -6 16 0`, 'none', { sw: 1 });
  if (sunny(c) && o.shade) back += shadeGround(c, -2, ySw - 6, 404, 300 - ySw + 6, { flat: true });
  if (r.chance(0.5) && !S.snow) back += animal('squirrel', 200 + r.range(-60, 60), ySw + 6, 0.9, null, r.chance(0.5));
  // front layer: crowns, parked cars at the edges, shade on the people, weather
  let front = crowns.join('');
  const cars = o.cars ?? true;
  if (cars) {
    const packed = cars === 'packed';
    const left = [packed ? -46 : -86], right = [packed ? 446 : 486];
    for (const cx of left) front += car(c, cx, 312, 1.05, r.pick(CARS), { kind: r.pick(['sedan', 'suv', 'van']), leaves: S.season === 'fall' });
    for (const cx of right) front += car(c, cx, 312, 1.05, r.pick(CARS), { flip: true, kind: r.pick(['sedan', 'suv']), leaves: S.season === 'fall', hazard: !!o.bikeLaneCar });
  }
  if (sunny(c) && o.shade) front += dapple(c, -10, 410, 110, 290, { n: 16, op: 0.17, scale: 0.9 });
  front += precip(c);
  // slots
  const near = feetAll.filter(([u]) => { const p = M.pt(u, 0); return p[0] > 60 && p[0] < 340; }).sort((a, b) => Math.abs(M.pt(a[0], 0)[0] - 200) - Math.abs(M.pt(b[0], 0)[0] - 200))[0] || feetAll[0];
  const stoop = M.pt(near[0], 0, near[1]);
  const drv = drives.map(([a, b]) => M.pt((a + b) / 2, 0, 4)).sort((p, q) => Math.abs(p[0] - 200) - Math.abs(q[0] - 200))[0] || [200, yb + 6];
  void urban;
  return {
    back, front,
    slots: {
      left: { x: 115, y: 266, s: 1.75 }, center: { x: 200, y: 268, s: 1.8 }, right: { x: 288, y: 266, s: 1.75 },
      'back-left': { x: 92, y: 236, s: 1.42 }, 'back-center': { x: 205, y: 234, s: 1.42 }, 'back-right': { x: 300, y: 236, s: 1.42 },
      'on-stoop': { x: stoop[0], y: Math.min(stoop[1] - 2, 214), s: 1.15, seat: true, face: -1 }, 'at-gate': { x: f1(stoop[0] - 22), y: ySw + 6, s: 1.38 },
      curb: { x: 240, y: 276, s: 1.85 }, driveway: { x: drv[0], y: Math.min(drv[1], yb + 10), s: 1.05 }, 'in-garden': { x: f1(stoop[0] + 30), y: yb + 12, s: 1.1 },
    },
    crowd: [{ x: 20, y: 226, s: 1.3 }, { x: 150, y: 228, s: 1.32 }, { x: 255, y: 227, s: 1.32 }, { x: 385, y: 228, s: 1.3 }, { x: 60, y: 248, s: 1.55 }, { x: 345, y: 250, s: 1.55 }, { x: 160, y: 254, s: 1.62 }, { x: 245, y: 255, s: 1.62 }, { x: 12, y: 272, s: 1.85 }, { x: 392, y: 272, s: 1.85 }],
  };
}

// A car seen from behind, standing on (x, y), s = 1 about 64 px wide.
function carRear(c, x, y, s, col) {
  return scaled(x, y, s, () => {
    let t = ellipse(0, 0, 34, 3, INK, { sw: 0, op: 0.25 });
    t += rect(-31, -9, 8, 9, '#2b2a28', { sw: 1, rx: 2 }) + rect(23, -9, 8, 9, '#2b2a28', { sw: 1, rx: 2 });
    t += path('M-32 -8L-32 -26Q-31 -30 -26 -31L-20 -44Q-18 -47 -14 -47L14 -47Q18 -47 20 -44L26 -31Q31 -30 32 -26L32 -8Z', col, { sw: 1.3 });
    t += poly([[-17, -44], [17, -44], [22, -32], [-22, -32]], after(c) ? mix(P.navy, P.slate, 0.4) : '#8fa9b4', { sw: 1 });
    t += rect(-29, -27, 9, 5, P.red, { sw: 0.8, rx: 1 }) + rect(20, -27, 9, 5, P.red, { sw: 0.8, rx: 1 }) + rect(-8, -22, 16, 7, '#f1ead2', { sw: 0.8 }) + rect(-33, -11, 66, 4, mix(col, INK, 0.4), { sw: 0.9, rx: 1.5 });
    if (c.wx === 'snow') t += path('M-18 -47q18 -6 36 0Z', SNOW, { sw: 0.8 });
    return t;
  });
}


// ---- solids in world feet (perspective views) ---------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const avg = pts => pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length, m[2] + p[2] / pts.length], [0, 0, 0]);
function wpoly(cam, pts, fill, o = {}) {
  const cp = clipNear(pts.map(p => cam.toC(...p)));
  if (cp.length < 3) return '';
  const k = cam.fy / Math.max(NEAR, avg(pts.map(p => cam.toC(...p)))[2]);
  return poly(cp.map(q => cam.scr(q).map(f1)), fill, { ...o, sw: o.sw === 0 ? 0 : SW({ k }, o.sw ?? 1) });
}
// Faces of a convex-ish solid: [{ pts, fill, deco: (visible) => svg }]; draws those facing the camera, far first.
function solid(cam, faces, center) {
  const eye = [cam.x, cam.h, cam.z], vis = [];
  for (const f of faces) {
    const a = f.pts[0], n0 = cross(sub(f.pts[1], a), sub(f.pts[2], a)), m = avg(f.pts);
    const n = dot(n0, sub(m, center)) < 0 ? n0.map(v => -v) : n0;
    if (dot(n, sub(eye, m)) > 0) vis.push({ ...f, d: cam.toC(...m)[2] });
  }
  return vis.sort((a, b) => b.d - a.d).map(f => wpoly(cam, f.pts, f.fill, f.o || { sw: 1 }) + (f.deco ? f.deco() : '')).join('');
}
// Extrude a side profile [[t, y]...] (t along the length from the rear, at Z0 heading +Z, or along -X etc. via dir) across width.
// pos(t, y, side 0|1) -> world point.
function extrude(cam, prof, pos, fills, center, deco = {}) {
  const faces = [];
  for (const sd of [0, 1]) faces.push({ pts: prof.map(([t, y]) => pos(t, y, sd)), fill: fills.side, deco: deco['side' + sd], key: 'side' + sd });
  for (let i = 0; i < prof.length; i++) {
    const a = prof[i], b = prof[(i + 1) % prof.length];
    faces.push({ pts: [pos(a[0], a[1], 0), pos(b[0], b[1], 0), pos(b[0], b[1], 1), pos(a[0], a[1], 1)], fill: (fills.strip && fills.strip(i, a, b)) || fills.top, deco: deco['s' + i], o: { sw: 0.9 } });
  }
  return solid(cam, faces, center);
}
const PROFILES = {
  sedan: { L: 15.4, W: 6, prof: [[0, 1.1], [0, 3.0], [0.5, 3.35], [3.2, 3.5], [5.1, 4.7], [9.6, 4.75], [11.7, 3.55], [15.1, 3.2], [15.4, 2.6], [15.4, 1.1]], glass: [3, 4] , side: [[3.6, 3.55], [5.3, 4.5], [9.4, 4.55], [11.2, 3.6]] },
  suv: { L: 16, W: 6.4, prof: [[0, 1.2], [0, 5.5], [0.6, 5.9], [11, 5.9], [12.9, 4.1], [15.7, 3.7], [16, 1.2]], glass: [3], rear: true, side: [[1, 4.1], [1.1, 5.4], [10.8, 5.4], [12.4, 4.1]] },
  van: { L: 16.8, W: 6.5, prof: [[0, 1.2], [0, 5.5], [0.8, 5.9], [11.8, 5.9], [14.2, 4.2], [16.6, 3.6], [16.8, 1.2]], glass: [3], rear: true, side: [[1.2, 4], [1.3, 5.3], [11.6, 5.3], [13.6, 4.1]] },
};
// A parked car in the world, rear at Z0 (heading +Z) or, with dir 'x', rear at X0 heading +X. o: kind, hazard, leaves
function car3(c, cam, X0, Z0, col, o = {}) {
  const K = PROFILES[o.kind || 'sedan'], L = K.L, W = K.W, alongX = o.dir === 'x';
  const pos = (t, y, sd) => alongX ? [X0 + t, y, Z0 + sd * W] : [X0 + sd * W, y, Z0 + t];
  const center = alongX ? [X0 + L / 2, 2.6, Z0 + W / 2] : [X0 + W / 2, 2.6, Z0 + L / 2];
  const glass = after(c) ? mix(P.navy, P.slate, 0.4) : '#8fa9b4', snowTop = c.wx === 'snow';
  const dark = mix(col, INK, 0.25);
  const wheel = sd => { // tyre on the visible side
    let s = '';
    for (const tc of [2.9, L - 3.1]) {
      const a = cam.p(...pos(tc - 1.15, 1.15, sd)), b = cam.p(...pos(tc + 1.15, 1.15, sd)), m = cam.p(...pos(tc, 1.15, sd));
      if (!a || !b || !m) continue;
      const k = cam.k(...[pos(tc, 0, sd)[0], pos(tc, 0, sd)[2]]), rx = Math.max(Math.abs(b[0] - a[0]) / 2, 0.25 * k);
      s += ellipse(m[0], f1(m[1] + 0.05 * k), f1(rx), f1(1.15 * k), '#2b2a28', { sw: SW({ k }, 1) }) + ellipse(m[0], m[1], f1(rx * 0.45), f1(0.5 * k), P.gray, { sw: SW({ k }, 0.7) });
    }
    return s;
  };
  const sideDeco = sd => () => {
    let s = wpoly(cam, K.side.map(([t, y]) => pos(t, y, sd)), glass, { sw: 0.9 });
    s += wpoly(cam, [pos(0.2, 2.2, sd), pos(L - 0.2, 2.2, sd), pos(L - 0.2, 2.3, sd), pos(0.2, 2.3, sd)], dark, { sw: 0 });
    return s + wheel(sd);
  };
  const strip = (i, a, b) => {
    if (K.glass.includes(i)) return glass;
    if (a[0] === 0 && b[0] === 0) return mix(col, INK, 0.1);
    if (snowTop && a[1] > 3.3 && b[1] > 3.3) return SNOW;
    return mix(col, '#ffffff', 0.12);
  };
  const rearDeco = () => {
    let s = '';
    const lt = (t0, y0, y1, w0, w1, fill) => wpoly(cam, alongX ? [[X0 + t0, y0, Z0 + w0], [X0 + t0, y0, Z0 + w1], [X0 + t0, y1, Z0 + w1], [X0 + t0, y1, Z0 + w0]] : [[X0 + w0, y0, Z0 + t0], [X0 + w1, y0, Z0 + t0], [X0 + w1, y1, Z0 + t0], [X0 + w0, y1, Z0 + t0]], fill, { sw: 0.7 });
    if (K.rear) s += lt(-0.02, 3.9, 5.3, 0.6, W - 0.6, glass);
    s += lt(-0.03, 2.4, 3.1, 0.2, 1.2, P.red) + lt(-0.03, 2.4, 3.1, W - 1.2, W - 0.2, P.red) + lt(-0.03, 1.6, 2.2, W / 2 - 0.6, W / 2 + 0.6, '#f1ead2') + lt(-0.04, 1.05, 1.5, -0.05, W + 0.05, mix(col, INK, 0.45));
    if (o.hazard) for (const w0 of [0.2, W - 1.2]) {
      const p = cam.p(...(alongX ? [X0 - 0.05, 2.75, Z0 + w0 + 0.5] : [X0 + w0 + 0.5, 2.75, Z0 - 0.05]));
      if (!p) continue;
      const k = cam.k(alongX ? X0 : X0 + w0, alongX ? Z0 + w0 : Z0);
      s += shine(c, circle(p[0], p[1], f1(clamp(0.5 * k, 1.2, 8)), P.orange, { sw: 0.6 }));
      c.glow(circle(p[0], p[1], f1(clamp(0.8 * k, 3, 12)), P.orange, { sw: 0, op: 0.5 }));
    }
    return s;
  };
  // which strip is the rear face: the one between profile points with t = 0
  const rearIdx = K.prof.findIndex((p, i) => p[0] === 0 && K.prof[(i + 1) % K.prof.length][0] === 0);
  let out = '';
  const sh = cam.p(...center.map((v, i) => i === 1 ? 0 : v));
  if (sh) { const k = cam.k(center[0], center[2]); out += ellipse(sh[0], sh[1], f1(W * 0.6 * k), f1(1 * k), INK, { sw: 0, op: 0.18 }); }
  out += extrude(cam, K.prof, pos, { side: col, strip }, center, { side0: sideDeco(0), side1: sideDeco(1), ['s' + rearIdx]: rearDeco });
  if (o.leaves && !snowTop) { const lp = cam.p(...pos(7, K.prof.reduce((m, p) => Math.max(m, p[1]), 0) + 0.05, 0.5)); if (lp) { const k = cam.k(center[0], center[2]); for (let i = 0; i < 4; i++) out += ellipse(f1(lp[0] + c.r.range(-2, 2) * k), f1(lp[1] + c.r.range(-0.4, 0.4) * k), f1(0.3 * k), f1(0.14 * k), wpick(c.r, LITTER), { sw: 0 }); } }
  return out;
}
// A yellow school bus, rear at Z0, heading +Z, curb side at X0 + W. o: stop (arm out, red lights flashing)
function schoolBus(c, cam, X0, Z0, o = {}) {
  const L = 36, W = 8, Y = '#f0b323', glass = after(c) ? mix(WARM, GLASS, 0.3) : '#4d5a66';
  const prof = [[0, 1.3], [0, 10.1], [0.5, 10.6], [30.6, 10.6], [31.1, 10], [31.1, 6.5], [35.6, 5.7], [36, 4.7], [36, 1.3]];
  const pos = (t, y, sd) => [X0 + sd * W, y, Z0 + t], center = [X0 + W / 2, 5, Z0 + L / 2];
  const onSide = (sd, t0, t1, y0, y1, fill, sw = 0) => wpoly(cam, [pos(t0, y0, sd), pos(t1, y0, sd), pos(t1, y1, sd), pos(t0, y1, sd)], fill, { sw });
  const sideDeco = sd => () => {
    let s = '';
    for (let t = 2.2; t < 29.5; t += 2.75) s += onSide(sd, t, t + 2.2, 6.7, 9.3, glass, 0.6);
    s += onSide(sd, 31.4, 33.2, 6.4, 8.2, glass, 0.6);
    for (const y of [5.6, 4.1, 2.6]) s += onSide(sd, 0.1, 35.9, y, y + 0.35, INK);
    s += onSide(sd, 0.1, 30.9, 10.0, 10.25, INK);
    if (sd === 0 && o.stop !== false) {
      // the stop arm swung out from the driver's side
      const p = cam.p(X0 - 1.6, 7.2, Z0 + 28.4), k = cam.k(X0 - 1.6, Z0 + 28.4);
      if (p) {
        const rr = 1.05 * k, pts = Array.from({ length: 8 }, (_, i) => [f1(p[0] + Math.cos(Math.PI / 8 + i * Math.PI / 4) * rr * 0.75), f1(p[1] + Math.sin(Math.PI / 8 + i * Math.PI / 4) * rr)]);
        s += line(f1(p[0] + 0.6 * rr), p[1], f1(p[0] + 1.4 * rr), p[1], { sw: SW({ k }, 1.2) }) + poly(pts, P.red, { sw: SW({ k }, 1) });
        if (k > 4) s += text(p[0], f1(p[1] + rr * 0.3), 'STOP', { size: f1(rr * 0.55), fill: '#fff', font: 'Helvetica,Arial,sans-serif', weight: 700 });
      }
    }
    // wheels
    for (const tc of [5, 27.4]) {
      const a = cam.p(...pos(tc - 1.6, 1.6, sd)), b = cam.p(...pos(tc + 1.6, 1.6, sd));
      if (!a || !b) continue;
      const k = cam.k(X0, Z0 + tc), rx = Math.max(Math.abs(b[0] - a[0]) / 2, 0.3 * k);
      s += ellipse(f1((a[0] + b[0]) / 2), f1((a[1] + b[1]) / 2), f1(rx), f1(1.6 * k), '#2b2a28', { sw: SW({ k }, 1) }) + ellipse(f1((a[0] + b[0]) / 2), f1((a[1] + b[1]) / 2), f1(rx * 0.45), f1(0.7 * k), P.gray, { sw: SW({ k }, 0.6) });
    }
    return s;
  };
  const rearDeco = () => {
    const rq = (w0, w1, y0, y1, fill, sw = 0.7) => wpoly(cam, [[X0 + w0, y0, Z0 - 0.03], [X0 + w1, y0, Z0 - 0.03], [X0 + w1, y1, Z0 - 0.03], [X0 + w0, y1, Z0 - 0.03]], fill, { sw });
    let s = rq(2.2, 5.8, 1.6, 9.6, mix(Y, INK, 0.1), 0.9) + rq(2.6, 5.4, 5.6, 9.1, glass) + rq(0.4, 1.9, 6.6, 9.1, glass) + rq(6.1, 7.6, 6.6, 9.1, glass);
    s += rq(-0.05, W + 0.05, 1.2, 2.0, INK) + rq(0.1, W - 0.1, 4.6, 4.95, INK, 0) + rq(0.1, W - 0.1, 3.4, 3.75, INK, 0);
    const lamps = [[0.5, 9.6], [W - 1.3, 9.6]];
    for (const [w0, y0] of lamps) {
      const d = rq(w0, w0 + 0.8, y0 - 0.2, y0 + 0.6, o.stop !== false && !c.r.chance(0.3) ? P.red : mix(P.red, INK, 0.4));
      s += d;
      if (o.stop !== false) { const p = cam.p(X0 + w0 + 0.4, y0 + 0.2, Z0); if (p) c.glow(circle(p[0], p[1], f1(cam.k(X0, Z0) * 1.2), P.red, { sw: 0, op: 0.5 })); }
    }
    s += rq(0.5, 1.3, 7.8, 8.4, P.orange) + rq(W - 1.3, W - 0.5, 7.8, 8.4, P.orange) + rq(0.4, 1.4, 2.4, 3.1, P.red) + rq(W - 1.4, W - 0.4, 2.4, 3.1, P.red);
    const tp = cam.p(X0 + W / 2, 10.1, Z0 - 0.05), k = cam.k(X0 + W / 2, Z0);
    if (tp && k > 3) s += text(tp[0], f1(tp[1] + 0.25 * k), 'SCHOOL BUS', { size: f1(0.62 * k), fill: INK, font: 'Helvetica,Arial,sans-serif', weight: 700 });
    return s;
  };
  const strip = (i, a, b) => (i === 0 ? Y : a[1] > 10.5 && b[1] > 10.5 ? (c.wx === 'snow' ? SNOW : mix(Y, '#ffffff', 0.25)) : i === 5 ? glass : mix(Y, INK, 0.06));
  const sh = cam.p(X0 + W / 2, 0, Z0 + L / 2), k = cam.k(X0 + W / 2, Z0 + L / 2);
  return (sh ? ellipse(sh[0], sh[1], f1(W * 0.6 * k), f1(1 * k), INK, { sw: 0, op: 0.18 }) : '') + extrude(cam, prof, pos, { side: Y, strip }, center, { side0: sideDeco(0), side1: sideDeco(1), s0: rearDeco });
}

// A driveway between houses in frame M from u = a to b: concrete strips back to a garage. Returns svg.
function driveway(c, M, a, b, S, o = {}) {
  const r = c.r;
  let s = Q(M, [[a, 0.01, YD], [b, 0.01, YD], [b, 0.01, -34], [a, 0.01, -34]], S.snow ? SNOW : mix(P.concrete, P.gray, 0.25), { sw: 0.9 });
  if (!S.snow) s += Q(M, [[a + 1.2, 0.02, YD], [a + 2.6, 0.02, YD], [a + 2.6, 0.02, -34], [a + 1.2, 0.02, -34]], mix(P.concrete, P.dark, 0.15), { sw: 0, op: 0.45 }) + Q(M, [[b - 2.6, 0.02, YD], [b - 1.2, 0.02, YD], [b - 1.2, 0.02, -34], [b - 2.6, 0.02, -34]], mix(P.concrete, P.dark, 0.15), { sw: 0, op: 0.45 });
  if (b - a > 7) {
    const gc = mix(r.pick(SIDING), P.gray, 0.2);
    s += box(M, a + 0.5, b - 0.5, 0, 8.4, -52, -34, gc, { pat: 'hlines', patOp: 0.35 }) + R(M, a + 1.3, 0, b - a - 2.6, 7, P.white, { sw: 0.9 }, -33.9) + (M.k > 2 ? R(M, a + 1.3, 0, b - a - 2.6, 7, pat('hlines'), { sw: 0, op: 0.6 }, -33.85) : '');
    s += Q(M, [[a, 8.4, -33.6], [b, 8.4, -33.6], [(a + b) / 2, 11, -33.6]], mix(SLATE[0], P.gray, 0.3), { sw: 0.9 }) + gableRoof(M, a, b, 8.4, 11, -33.6, -52.4, roofCol(S, mix(SLATE[0], P.gray, 0.3)), { pat: false });
  }
  if (!S.snow && S.litter > 0) s += leafScatter(c, M, a, b, -30, YD, Math.round(S.litter * 16));
  return s;
}

// Looking down the block from the sidewalk: one-point perspective, houses on the left, the road and the far side on the right.
function downTheBlock(c) {
  const o = c.opts, r = c.r, S = seasonOf(c);
  const cam = makeCam({ x: 2, z: 0, h: 7, yaw: 0, fx: 190, fy: 230, cx: 200, cy: 84 });
  const Wf = perspFrame(cam, [0, 0], [0, -1]);
  const gq = (X0, X1, Z0, Z1, Y, fill, op = {}) => Q(Wf, [[X0, Y, -Z0], [X1, Y, -Z0], [X1, Y, -Z1], [X0, Y, -Z1]], fill, { sw: 0, ...op });
  const XF = -20, XS0 = -6, XS1 = 5.5, XR0 = 6, XR1 = 36, XF2 = XR1 + 11.5 + YD, FAR = 420;
  const oneWay = !!o.oneWay, packed = o.cars === 'packed', carsOn = o.cars !== false;
  let back = sky(c, 0, 0, 400, cam.cy + 12, { skyline: false });
  // the end of the street: a cross street and, if asked, apartment buildings rising beyond
  const items = [];
  if (o.backdrop === 'apartments') {
    const AM = perspFrame(cam, [-70, 330], [0, -1]);
    for (let i = 0, x = 0; i < 4; i++) { const w = r.range(45, 60); items.push({ d: 9999 - i, s: apartmentBuilding(c, shifted(AM, 0, x + w / 2), x, w, S, { floors: 7, canopy: false }).s }); x += w + 1; }
    for (const [ax, az, w] of [[-75, 120, 80], [-75, 210, 100], [80, 140, 70], [80, 220, 90]]) {
      const BM = perspFrame(cam, [ax, az], [ax < 0 ? 1 : -1, 0]);
      items.push({ d: cam.depth(ax, az + w / 2) + 50, s: apartmentBuilding(c, shifted(BM, 0, 0), ax < 0 ? 0 : -w, w, S, { floors: 6, canopy: false }).s });
    }
  }
  // ground: gardens, sidewalks, curbs, road
  back += gq(XF - 30, XF2 + 40, 0, 4000, -0.5, ROAD);
  back += gq(XR1, XF2 + 40, 0, 4000, 0, S.snow ? SNOW : S.grass) + gq(XR1, XR1 + 11.5, 0, 4000, 0, S.snow ? SNOW : mix(P.concrete, P.white, 0.2));
  back += gq(XF - 40, XS0, 0.5, 4000, 0, S.snow ? SNOW : S.grass) + gq(XS0, XS1, 0.5, 4000, 0, S.snow ? SNOW : (S.wet ? mix(P.concrete, P.slate, 0.25) : mix(P.concrete, P.white, 0.25)));
  back += gq(FAR - 30, FAR, -0.49, -0.49, ROAD) ;
  for (let z = 6; z < 160; z += 5) back += L(Wf, [XS0, 0.02, -z], [XS1, 0.02, -z], { sw: 0.7, op: 0.4 });
  back += Q(Wf, [[XS1, -0.5, -0.5], [XS1, 0, -0.5], [XS1, 0, -4000], [XS1, -0.5, -4000]], P.gray, { sw: 0.8 }) + Q(Wf, [[XR1, -0.5, -0.5], [XR1, 0, -0.5], [XR1, 0, -4000], [XR1, -0.5, -4000]], mix(P.gray, INK, 0.2), { sw: 0.6 });
  if (!S.snow) back += gq(XR0, XR1, 0, 4000, -0.49, pat('dots'), { op: 0.3 });
  // the bike lane: green paint along the near curb, a white line, stencils and arrows
  if (oneWay) {
    back += gq(XR0, XR0 + 5, 0.5, 4000, -0.48, mix(P.green, P.teal, 0.3), { op: 0.92 }) + Q(Wf, [[XR0 + 5, -0.47, -1], [XR0 + 5.4, -0.47, -1], [XR0 + 5.4, -0.47, -4000], [XR0 + 5, -0.47, -4000]], P.white, { sw: 0 });
    for (const z of [16, 46, 90, 150]) {
      const p = cam.p(XR0 + 2.5, -0.45, z), k = cam.k(XR0 + 2.5, z);
      if (p) back += bikeStencil(p[0], p[1], k * 0.12, 0.35);
      back += Q(Wf, [[XR0 + 2.2, -0.46, -(z + 6)], [XR0 + 2.8, -0.46, -(z + 6)], [XR0 + 2.8, -0.46, -(z + 9)], [XR0 + 3.3, -0.46, -(z + 9)], [XR0 + 2.5, -0.46, -(z + 11)], [XR0 + 1.7, -0.46, -(z + 9)], [XR0 + 2.2, -0.46, -(z + 9)]], P.white, { sw: 0 });
    }
    for (const z of [30, 80, 150]) back += Q(Wf, [[XR0 + 14.6, -0.46, -z], [XR0 + 15.4, -0.46, -z], [XR0 + 15.4, -0.46, -(z + 6)], [XR0 + 16.4, -0.46, -(z + 6)], [XR0 + 15, -0.46, -(z + 10)], [XR0 + 13.6, -0.46, -(z + 6)], [XR0 + 14.6, -0.46, -(z + 6)]], P.white, { sw: 0 });
  }
  if (S.wet) for (let i = 0; i < 8; i++) { const z = r.range(10, 80), x = r.range(XR0, XR1), p = cam.p(x, -0.45, z), k = cam.k(x, z); if (p) back += ellipse(p[0], p[1], f1(r.range(1.5, 3) * k), f1(0.3 * k), '#c9d4d8', { sw: 0, op: 0.6 }); }
  // the near row (left, facing +X) and the far row (right, facing -X)
  const NM = perspFrame(cam, [XF, 0], [1, 0]), FM = perspFrame(cam, [XF2, 0], [-1, 0]);
  const base = houseList(c);
  const fill = (M, from, to, list, flip) => {
    const placed = [];
    let u = from, k = 0;
    while (u < to && k < 40) {
      const { row } = layoutRow(c, [list[k % list.length], list[(k + 1) % list.length]]);
      const h = { ...row[0], u0: u, i: k };
      placed.push(h);
      u += h.W + (row[0].gap || 10);
      k++;
    }
    return placed.map(h => flip ? { ...h, u0: -(h.u0 + h.W) } : h);
  };
  const HF = o.backdrop === 'apartments' ? 300 : FAR, near = fill(NM, 3, HF, base, false), far = fill(FM, 40, HF, [...base].reverse().concat(base), true);
  const drives = [];
  for (const [M, row] of [[NM, near], [FM, far]]) {
    const sorted = [...row].sort((a, b) => a.u0 - b.u0);
    sorted.forEach((h, i) => {
      const d = M.depth(h.u0 + h.W / 2, h.setback);
      if (d < 1) return;
      items.push({ d: d + 6, fn: () => { const dh = drawHouse(c, M, h, S); h.feet = dh.feet; return dh.s + yard(c, M, { ...h, opts: { ...h.opts, park: dh.park } }, dh.feet, S); } });
      const nx = sorted[i + 1];
      if (nx && nx.u0 - (h.u0 + h.W) > 7) {
        const a = h.u0 + h.W + 0.8, b = nx.u0 - 0.8;
        const full = o.driveways === 'cars' || (o.driveways !== 'empty' && r.chance(0.3));
        drives.push({ M, a, b, near: M === NM, full });
        items.push({ d: M.depth((a + b) / 2, 0) + 6.5, fn: () => driveway(c, M, a, b, S) });
        if (full && b - a > 7) {
          const kind = r.pick(['sedan', 'suv']), K = PROFILES[kind], zc = M === NM ? (a + b) / 2 : -(a + b) / 2, col = r.pick(CARS);
          const X0 = M === NM ? XF + 2 : XF2 - 2 - K.L;
          items.push({ d: M.depth((a + b) / 2, 4) + 3, fn: () => car3(c, cam, X0, zc - K.W / 2, col, { kind, dir: 'x', leaves: S.season === 'fall' }) });
        }
      }
    });
  }
  // street trees along both curbs, lamps, a hydrant
  const treeZ = [], crowns = [];
  for (let z = 30; z < FAR - 40; z += r.range(24, 32)) treeZ.push([4.1, z]);
  for (let z = 50; z < FAR - 40; z += r.range(24, 32)) treeZ.push([XR1 + 2.4, z]);
  for (const [tx, tz] of treeZ) {
    const p = cam.p(tx, 0, tz), k = cam.k(tx, tz);
    if (!p) continue;
    const pit = gq(tx - 1.8, tx + 1.8, tz - 2.2, tz + 2.2, 0.02, S.snow ? SNOW : '#5f4a3a', { sw: 0.8 });
    items.push({ d: tz + (tx > 20 ? 0 : 0), fn: () => { const t = streetTree(c, p[0], p[1], k / 4.6, S, { h: 150 }); crowns.push({ d: tz, s: t.crown }); return pit + t.trunk; } });
  }
  for (const [lx, lz] of [[4.8, 64], [XR1 + 1, 120], [4.8, 170]]) { const p = cam.p(lx, 0, lz), k = cam.k(lx, lz); if (p) items.push({ d: lz, fn: () => lamp(c, p[0], p[1], 150 * k / 5, lx > 20 ? -1 : 1, k / 5) }); }
  { const p = cam.p(4.6, 0, 19), k = cam.k(4.6, 19); if (p) items.push({ d: 19, fn: () => hydrant(p[0], p[1], k * 0.04) }); }
  // parked cars: near side (unless the bike lane takes the curb), far side; a family's fleet in front of one house
  const carList = [];
  const fleet = r.pick(CARS.slice(0, 7));
  const addRow = (X0, z0, z1, side) => {
    let z = z0, n = 0;
    const fz = drives.find(d => d.near === (side === 'near') && side === 'near')?.a;
    while (z < z1) {
      const fam = fz != null && Math.abs(z - fz) < 34 && side === 'near';
      const kind = fam ? r.pick(['suv', 'van', 'suv']) : r.pick(['sedan', 'sedan', 'suv', 'van']), K = PROFILES[kind];
      const gap = packed || fam ? r.range(1.2, 2.4) : r.chance(0.25) ? r.range(10, 22) : r.range(2, 5);
      const onCut = drives.some(d => d.near === (side === 'near') && z + K.L > (side === 'near' ? d.a : -d.b) - 1 && z < (side === 'near' ? d.b : -d.a) + 1);
      if (!onCut || packed) carList.push({ X0: side === 'near' ? X0 : X0 - K.W, z, kind, col: fam ? mix(fleet, r.pick([INK, P.white]), r.range(0, 0.2)) : r.pick(CARS) });
      z += K.L + gap; n++;
    }
  };
  if (carsOn) {
    if (!oneWay) addRow(XR0 + 0.4, 10, 300, 'near');
    addRow(XR1 - 0.4, 14, 300, 'far');
  }
  if (oneWay && o.bikeLaneCar) carList.push({ X0: XR0 + 0.3, z: 22, kind: 'sedan', col: r.pick(CARS), hazard: true });
  for (const cr of carList) items.push({ d: cr.z + 8, fn: () => car3(c, cam, cr.X0, cr.z, cr.col, { kind: cr.kind, hazard: cr.hazard, leaves: S.season === 'fall' }) });
  // paint far to near
  items.sort((a, b) => b.d - a.d);
  let front = '';
  const hero = 8.6;
  for (const it of items) { const svg = it.s ?? it.fn(); if (it.d < hero) front += svg; else back += svg; }
  // fallen leaves on the sidewalk and banked in the gutters; shade
  if (!S.snow) {
    back += leafScatter(c, Wf, XS0, XS1, -7, -90, Math.round(40 + S.litter * 260), 0.32);
    back += leafScatter(c, Wf, XR0 - 0.2, XR0 + 1.6, -6, -160, Math.round(30 + S.litter * 200), 0.3) + leafScatter(c, Wf, XR1 - 1.8, XR1, -30, -200, Math.round(20 + S.litter * 120), 0.3);
    if (S.litter > 0.6) for (let i = 0; i < 8; i++) { const z = r.range(10, 60), x = r.range(XS0 + 1, XS1 - 1); back += leafScatter(c, Wf, x - 2, x + 2, -z, -(z + 3), 30, 0.34); }
  }
  if (sunny(c) && o.shade) back += shadeGround(c, -2, cam.cy + 40, 404, 300 - cam.cy - 40, { persp: cam.cy });
  front += crowns.sort((a, b) => b.d - a.d).map(x => x.s).join('');
  if (sunny(c) && o.shade) front += dapple(c, -10, 410, 120, 300, { n: 18, op: 0.14, persp: cam.cy });
  front += precip(c);
  const at = (X, Z, cheat = 1.04) => ({ x: f1(cam.cx + cam.fx * (X - cam.x) / Z), y: f1(cam.cy + cam.fy * cam.h / Z), s: +(cam.fy * 5.7 / Z / 100 * cheat).toFixed(2) });
  const drv = drives.filter(d => d.near && !d.full).map(d => ({ d, z: (d.a + d.b) / 2 })).find(x => x.z > 12) || null;
  const slots = {
    'walking-away': { ...at(0.8, 8.3), face: 2 }, center: { ...at(-0.4, 9.4), face: 0 }, left: { ...at(-3.6, 10.5), face: 1 }, right: { ...at(4.3, 9.6), face: -1 },
    'back-left': { ...at(-3.2, 18), face: 0 }, 'back-center': { ...at(0.6, 23), face: 2 }, 'back-right': { ...at(3.6, 20), face: 0 },
    curb: { ...at(4.9, 12.5), face: -1 }, 'across-street': { ...at(XR1 + 5, 62), face: 0 },
    driveway: drv ? { ...at(XF + YD - 4, drv.z), face: 0 } : { ...at(-8, 30), face: 0 },
    'in-bike-lane': { ...at(XR0 + 2.5, 15), face: 2 },
  };
  const crowd = [[XR1 + 4, 90, 0], [-2, 70, 2], [2, 55, 0], [-3, 42, 0], [XR1 + 6, 60, 2], [2.6, 34, 2], [-4, 28, 0], [3.2, 15, 0], [-4.6, 13, 2]].map(([X, Z, f]) => ({ ...at(X, Z), face: f }));
  return { back, front, slots, crowd };
}

// A school building (a yeshiva-like neighbourhood school, unnamed): three storeys of brick, big windows, a stone entrance.
function schoolBuilding(c, M, u0, W, S) {
  const r = c.r, B = r.pick(['#a8553c', '#b9876a', '#9c5a44']), stone = mix(P.sand, P.white, 0.35), e = 40, D = 60, u1 = u0 + W;
  let s = box(M, u0, u1, 0, e, -D, 0, B, { pat: 'brick', patOp: 0.4 }) + box(M, u0 - 0.5, u1 + 0.5, e, e + 1.4, -D - 0.5, 0.8, stone);
  s += box(M, u0, u1, 0, 3, 0, 0.4, stone);
  const n = Math.round(W / 9);
  for (let f = 0; f < 3; f++) for (let i = 0; i < n; i++) {
    const wu = u0 + i * (W / n) + (W / n - 6) / 2;
    if (f === 0 && i === Math.floor(n / 2)) continue;
    s += win(c, M, wu, 5 + f * 11.5, 6, 7.6, { kind: 'casement', lights: 3, trim: P.white, sillCol: stone, p: 0.2 });
  }
  const dm = u0 + (Math.floor(n / 2) + 0.5) * (W / n);
  s += box(M, dm - 6, dm + 6, 0, 14, 0, 1.2, stone, { pat: 'hlines', patOp: 0.3 }) + door(c, M, dm - 3.5, 1.5, 7, 9, mix(P.navy, INK, 0.2), { double: true, d: 1.25 });
  s += steps(M, dm, 9, 1.5, 1.2, 4, mix(P.concrete, P.white, 0.15));
  s += L(M, [dm + 8, 14, 2], [dm + 8, 34, 2], { sw: 1.2, stroke: P.steel });
  return { s, foot: [dm, 5] };
}
// Windows down the side wall of a box (an apartment building on a corner): frame along the wall at u = uw, from w0 to w1.
function sideWall(c, M, uw, w0, w1, fl, B, o = {}) {
  if (M.flat) return '';
  const pA = M.world(uw, 0, w0), pB = M.world(uw, 0, w1), n = [-M.eU[0], -M.eU[1]];
  const eU2 = [-n[1], n[0]], dir = [pB[0] - pA[0], pB[2] - pA[2]], fwd = dir[0] * eU2[0] + dir[1] * eU2[1] > 0;
  const SM = perspFrame(M.cam, fwd ? [pA[0], pA[2]] : [pB[0], pB[2]], n), len = Math.abs(w1 - w0);
  SM.k = SM.kAt(len / 2);
  // only if the camera is on the outside of the wall
  const cx = M.cam.x - pA[0], cz = M.cam.z - pA[2];
  if (cx * n[0] + cz * n[1] <= 0) return '';
  let s = '';
  for (let f = 0; f < fl; f++) for (let u = 3; u < len - 3; u += 6.4) s += win(c, SM, u, 4.6 + f * 10, 3, 5.4, { trim: false, sillCol: mix(P.sand, P.white, 0.3), ac: f > 0 && c.r.chance(0.2), p: 0.5, d: 0.05 });
  if (o.fireEscape) for (let f = 1; f < fl; f++) { const fv = 3.6 + f * 10, fu = len * 0.35; s += box(SM, fu, fu + 14, fv, fv + 0.3, 0, 3.2, INK, { sw: 0.4 }) + box(SM, fu, fu + 14, fv + 3.1, fv + 3.3, 3, 3.2, INK, { sw: 0.3 }); if (f < fl - 1) s += L(SM, [fu + 4, fv + 0.2, 1.6], [fu + 8.5, fv + 10, 1.6], { sw: 0.9 }); }
  return s;
}

Object.assign(bases, {
  // Two residential streets meeting, seen diagonally from one corner across the intersection.
  // opts: signal ('stop'|'light'), apartments (a prewar apartment building on the far corner), buses (0-8 school buses queued
  //   along the far street), school (default: when buses), houses (types for the far blocks), season, leaves, leafLitter, shade, cars
  'residential-corner': {
    label: 'Residential street corner',
    draw(c) { return cornerView(c); },
  },
});

function cornerView(c) {
  const o = c.opts, r = c.r, S = seasonOf(c), buses = clamp(Math.round(o.buses ?? 0), 0, 8), school = o.school ?? buses > 0;
  const cam = makeCam({ x: -14, z: -14, h: 6.5, yaw: Math.PI / 4, f: 270, cx: 200, cy: 100 });
  const Wf = perspFrame(cam, [0, 0], [0, -1]);
  const gq = (X0, X1, Z0, Z1, Y, fill, op = {}) => Q(Wf, [[X0, Y, -Z0], [X1, Y, -Z0], [X1, Y, -Z1], [X0, Y, -Z1]], fill, { sw: 0, ...op });
  const SWK = 12, RW = 30, FAR = 700, swCol = S.snow ? SNOW : S.wet ? mix(P.concrete, P.slate, 0.25) : mix(P.concrete, P.white, 0.25), lawn = S.snow ? SNOW : S.grass;
  let back = sky(c, 0, 0, 400, cam.cy + 14, { skyline: false });
  // ground: road everywhere, four corners of sidewalk and lawn
  back += gq(-FAR, FAR, -FAR, FAR, -0.5, S.wet ? mix(ROAD, P.slate, 0.25) : ROAD);
  if (!S.snow) back += gq(-FAR, FAR, -FAR, FAR, -0.49, pat('dots'), { op: 0.25 });
  for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const xa = sx < 0 ? -FAR : RW, xb = sx < 0 ? 0 : FAR, za = sz < 0 ? -FAR : RW, zb = sz < 0 ? 0 : FAR;
    back += gq(xa, xb, za, zb, 0, lawn);
    const ex = sx < 0 ? 0 : RW, ez = sz < 0 ? 0 : RW, ix = ex + sx * SWK, iz = ez + sz * SWK;
    back += gq(Math.min(ex, ix), Math.max(ex, ix), za, zb, 0.01, swCol) + gq(xa, xb, Math.min(ez, iz), Math.max(ez, iz), 0.01, swCol);
    // curb faces toward the road
    back += Q(Wf, [[ex, -0.5, -za], [ex, 0, -za], [ex, 0, -zb], [ex, -0.5, -zb]], P.gray, { sw: 0.7 }) + Q(Wf, [[xa, -0.5, -ez], [xb, -0.5, -ez], [xb, 0, -ez], [xa, 0, -ez]], P.gray, { sw: 0.7 });
    // sidewalk flag joints near us
    if (Math.hypot(ex + 14, ez + 14) < 80) {
      for (let t = 5; t < 90; t += 5) { const Z = ez + sz * t, X = ex + sx * t; back += L(Wf, [ex, 0.02, -Z], [ix, 0.02, -Z], { sw: 0.6, op: 0.35 }) + L(Wf, [X, 0.02, -ez], [X, 0.02, -iz], { sw: 0.6, op: 0.35 }); }
    }
  }
  // crosswalks (continental bars) on all four legs, stop lines
  const bars = (X0, X1, Z0, Z1, alongX) => { let s = ''; if (alongX) for (let z = Z0 + 1; z < Z1 - 1; z += 3) s += gq(X0, X1, z, z + 1.6, -0.47, P.white, { op: 0.88 }); else for (let x = X0 + 1; x < X1 - 1; x += 3) s += gq(x, x + 1.6, Z0, Z1, -0.47, P.white, { op: 0.88 }); return s; };
  back += bars(-11, -2, 0, RW, true) + bars(0, RW, -11, -2, false) + bars(RW + 2, RW + 11, 0, RW, true) + bars(0, RW, RW + 2, RW + 11, false);
  back += gq(-13.5, -12.6, 0, RW / 2, -0.47, P.white, { op: 0.85 }) + gq(RW / 2, RW, -13.5, -12.6, -0.47, P.white, { op: 0.85 }) + gq(RW + 12.6, RW + 13.5, RW / 2, RW, -0.47, P.white) + gq(0, RW / 2, RW + 12.6, RW + 13.5, -0.47, P.white);
  // our corner: two curb ramps with yellow tactile pads, and the catch basin on the corner radius
  back += gq(-10.5, -2.5, -1.8, 0, 0.015, mix(swCol, P.white, 0.2), { sw: 0.7 }) + gq(-9, -4, -1.2, 0, 0.02, P.yellow, { sw: 0.6 }) + gq(-9, -4, -1.2, 0, 0.025, pat('dots'), { op: 0.6 });
  back += gq(-1.8, 0, -10.5, -2.5, 0.015, mix(swCol, P.white, 0.2), { sw: 0.7 }) + gq(-1.2, 0, -9, -4, 0.02, P.yellow, { sw: 0.6 }) + gq(-1.2, 0, -9, -4, 0.025, pat('dots'), { op: 0.6 });
  back += gq(0.1, 2.3, -1.6, 0.6, -0.46, '#3a3a38', { sw: 0.9 });
  for (let t = 0.35; t < 2.2; t += 0.45) back += L(Wf, [0.1 + t, -0.44, 1.6], [0.1 + t, -0.44, -0.6], { sw: 0.7, stroke: P.gray });
  back += Q(Wf, [[0, -0.5, 1.8], [0, -0.05, 1.8], [0, -0.05, -0.7], [0, -0.5, -0.7]], INK, { sw: 0.6 }) + gq(-1.6, 0, -1.8, 0.7, 0.03, '#4a4a46', { sw: 0.8 });
  if (!S.snow && S.litter > 0) back += leafScatter(c, Wf, 0, 2.6, 1.8, -1.6, Math.round(10 + S.litter * 30), 0.3);
  if (S.wet) { const p = cam.p(1.5, -0.45, 1.4), k = cam.k(1.5, 1.4); if (p) back += ellipse(p[0], f1(p[1] + 0.3 * k), f1(3.2 * k), f1(0.55 * k), '#b9c7cc', { sw: 0, op: 0.7 }); }
  // gutters full of leaves
  if (!S.snow) {
    back += leafScatter(c, Wf, 0, 1.6, -14, -FAR / 6, Math.round(40 + S.litter * 160), 0.3) + leafScatter(c, Wf, -FAR / 6, -14, 0, -1.6, Math.round(40 + S.litter * 160), 0.3);
    back += leafScatter(c, Wf, -12, 0, 14, -0, Math.round(30 + S.litter * 200), 0.3) + leafScatter(c, Wf, -0, -14, -12, 0, Math.round(30 + S.litter * 120), 0.3);
    back += leafScatter(c, Wf, RW - 1.6, RW, -RW - 12, -FAR / 5, Math.round(30 + S.litter * 120), 0.3) + leafScatter(c, Wf, RW + 12, FAR / 5, -RW, -RW + 1.6, Math.round(30 + S.litter * 120), 0.3);
  }
  // the blocks: rows of houses (far corner faces both streets)
  const items = [];
  const list = Array.isArray(o.houses) && o.houses.length ? o.houses : r.pick([['victorian', 'frame', 'brick-two-family'], [{ type: 'tudor-row', units: 3 }, 'frame', 'victorian'], ['brick-two-family', 'semi-detached', 'frame']]);
  const putRow = (M, from, to, flip, lst, first) => {
    let u = from, k = 0;
    const seq = first ? [first, ...lst, ...lst, ...lst] : [...lst, ...lst, ...lst, ...lst];
    while (u < to && k < seq.length) {
      const { row } = layoutRow(c, [seq[k], seq[k + 1] || seq[0]]);
      const h = { ...row[0], u0: flip ? -(u + row[0].W) : u, i: k };
      const d = M.depth(h.u0 + h.W / 2, h.setback);
      if (d > 2) items.push({ d: d + 8, fn: () => {
        const dh = drawHouse(c, M, h, S);
        let s2 = dh.s + yard(c, M, { ...h, opts: { ...h.opts, park: dh.park } }, dh.feet, S);
        if (h.opts.corner) s2 += sideWall(c, shifted(M, h.setback, h.u0), flip ? h.u0 + h.W : h.u0, -90, 0, h.opts.floors || 6, null, { fireEscape: true });
        return s2;
      } });
      u += row[0].W + (row[0].gap || 10); k++;
    }
  };
  const corner = o.apartments ? { type: 'apartment-building', corner: true, floors: 6 } : null;
  // opposite block: street A frontage (facing -Z) and street B frontage (facing -X)
  const OA = perspFrame(cam, [RW + SWK, RW + SWK + YD], [0, -1]), OB = perspFrame(cam, [RW + SWK + YD, 0], [-1, 0]);
  if (school) {
    const SB = perspFrame(cam, [RW + SWK + 6, 0], [-1, 0]), W = 96;
    items.push({ d: cam.depth(RW + 40, RW + 60) + 10, fn: () => schoolBuilding(c, shifted(SB, 0, -(RW + 4 + W / 2)), -(RW + 6 + W), W, S).s + gq(RW + SWK, RW + SWK + 6, RW + 6, RW + 6 + W, 0.02, mix(P.concrete, P.gray, 0.2), { sw: 0.6 }) });
    putRow(OA, 64, 420, false, list, corner && { ...corner, floors: 5 });
    putRow(OB, RW + 110, 500, true, list, null);
  } else {
    putRow(OA, 2, 420, false, list, corner);
    putRow(OB, (corner ? 100 : 44), 500, true, [...list].reverse(), null);
  }
  // left block along street B (facing +X) and right block along street A (facing +Z)
  putRow(perspFrame(cam, [-SWK - YD, 0], [1, 0]), RW + 4, 400, false, [...list].reverse(), null);
  putRow(perspFrame(cam, [0, -SWK - YD], [0, 1]), 4, 400, true, list, null);
  // street trees along the curbs, away from the corners
  const crowns = [];
  const treeAt = (X, Z) => {
    const p = cam.p(X, 0, Z), k = cam.k(X, Z);
    if (!p || cam.depth(X, Z) < 6) return;
    items.push({ d: cam.depth(X, Z), fn: () => { const t = streetTree(c, p[0], p[1], k / 4.6, S, { h: 150 }); crowns.push({ d: cam.depth(X, Z), s: t.crown }); return gq(X - 1.8, X + 1.8, Z - 1.8, Z + 1.8, 0.02, S.snow ? SNOW : '#5f4a3a', { sw: 0.7 }) + t.trunk; } });
  };
  for (let t = RW + 22; t < 380; t += r.range(24, 30)) { treeAt(t, RW + 2.2); treeAt(RW + 2.2, t + 6); treeAt(-2.2, t + 4); treeAt(t - 4, -2.2); }
  // lamps on the side corners
  for (const [lx, lz, dir] of [[RW + 1.2, -2, -1], [-2, RW + 1.2, 1]]) { const p = cam.p(lx, 0, lz), k = cam.k(lx, lz); if (p) items.push({ d: cam.depth(lx, lz), fn: () => lamp(c, p[0], p[1], 150 * k / 5, dir, k / 5) }); }
  { const p = cam.p(RW + 1.6, 0, RW + 13), k = cam.k(RW + 1.6, RW + 13); if (p) items.push({ d: cam.depth(RW + 1.6, RW + 13), fn: () => hydrant(p[0], p[1], k * 0.045) }); }
  // parked cars along the curbs; buses queued along the far side of street B
  const carRow = (fixed, from, to, alongX, side) => {
    let t = from;
    while (t < to) {
      const kind = r.pick(['sedan', 'sedan', 'suv', 'van']), K = PROFILES[kind];
      if (!r.chance(0.15)) {
        const X0 = alongX ? t : (side > 0 ? fixed : fixed - K.W), Z0 = alongX ? (side > 0 ? fixed : fixed - K.W) : t, col = r.pick(CARS);
        const ctr = alongX ? [X0 + K.L / 2, Z0 + K.W / 2] : [X0 + K.W / 2, Z0 + K.L / 2];
        items.push({ d: cam.depth(...ctr) + 4, fn: () => car3(c, cam, X0, Z0, col, { kind, dir: alongX ? 'x' : 'z', leaves: S.season === 'fall' }) });
      }
      t += K.L + r.range(1.5, 6);
    }
  };
  if (o.cars !== false) {
    carRow(RW - 0.4, RW + 18, 300, true, -1);
    carRow(0.4, RW + 16, 300, true, 1);
    carRow(0.4, RW + 18, 300, false, 1);
    if (!buses) carRow(RW - 0.4, RW + 16, 300, false, -1);
    else carRow(RW - 0.4, RW + 16 + buses * 38, 300, false, -1);
  }
  for (let i = 0; i < buses; i++) { const z0 = RW + 16 + i * 38; items.push({ d: cam.depth(RW - 4.4, z0 + 18) + 2, fn: () => schoolBus(c, cam, RW - 8.6, z0, { stop: i === 0 }) }); }
  // kids with backpacks and grown-ups waiting at the far corner by the buses
  if (buses && c.o.ambient !== false) {
    const spots = [[RW + 3, RW + 6], [RW + 5.5, RW + 8], [RW + 2.6, RW + 10], [RW + 7, RW + 4], [RW + 4, RW + 13], [RW + 9, RW + 7], [RW + 2.4, RW + 14.5]];
    spots.forEach(([X, Z], i) => {
      const p = cam.p(X, 0, Z), sk = cam.fy * 5.7 / cam.depth(X, Z) / 100;
      if (!p) return;
      const look = makeLook(c.r, { age: i % 3 === 2 ? 'adult' : c.r.pick(['child', 'child', 'preteen']) }, i % 3 === 2 ? undefined : 'backpack');
      const th = clamp(sk / 0.7, 0.4, 1), face = c.r.pick([0, 1, -1, 2]), pose = c.r.pick(['stand', 'stand', 'walk']);
      items.push({ d: cam.depth(X, Z), fn: () => `<g transform="translate(${p[0]} ${p[1]}) scale(${th})">${person(look, { x: 0, y: 0, s: sk / th, face, pose })}</g>` });
    });
  }
  items.sort((a, b) => b.d - a.d);
  for (const it of items) back += it.fn();
  if (sunny(c) && o.shade) back += shadeGround(c, -2, 190, 404, 110, { persp: cam.cy });
  // near-corner furniture: the stop sign or a signal pole, with blank street-name blades
  let front = crowns.sort((a, b) => b.d - a.d).map(x => x.s).join('');
  {
    const PX = -0.8, PZ = -6.2, base = cam.p(PX, 0, PZ), k = cam.k(PX, PZ), top = cam.p(PX, o.signal === 'light' ? 16 : 10.6, PZ);
    let pole = capsule([base, top], f1(0.22 * k), P.steel);
    const blade = (dx, dz) => wpoly(cam, [[PX - dx * 2.6, 9.6, PZ - dz * 2.6], [PX + dx * 2.6, 9.6, PZ + dz * 2.6], [PX + dx * 2.6, 10.3, PZ + dz * 2.6], [PX - dx * 2.6, 10.3, PZ - dz * 2.6]], P.green, { sw: 1 });
    if (o.signal === 'light') {
      const arm = cam.p(PX + 9, 15.6, PZ + 9);
      pole += capsule([cam.p(PX, 15.6, PZ), arm], f1(0.16 * k), P.steel);
      for (const [hx, hz] of [[PX + 4.5, PZ + 4.5], [PX + 8, PZ + 8]]) {
        const hp = cam.p(hx, 15.4, hz), hk = cam.k(hx, hz);
        if (!hp) continue;
        let head = rect(f1(hp[0] - 0.5 * hk), hp[1], f1(hk), f1(3 * hk), P.yellow, { sw: SW({ k: hk }, 1), rx: 0.15 * hk });
        const state = o.lightState || 'red';
        ['red', 'yellow', 'green'].forEach((st, i) => { const col = [P.red, P.mustard, P.green][i], on = st === state, d = circle(hp[0], f1(hp[1] + (0.5 + i * 1) * hk), f1(0.34 * hk), on ? col : mix(col, P.dark, 0.7), { sw: SW({ k: hk }, 0.6) }); if (on && after(c)) { c.lit(d); pool(c, hp[0], hp[1] + (0.5 + i) * hk, hk * 1.4, hk * 1.4, col, 0.4); } else head += d; });
        pole += head;
      }
      const pp = cam.p(PX, 8.2, PZ);
      const ped = rect(f1(pp[0] - 0.55 * k), pp[1], f1(1.1 * k), f1(1.2 * k), INK, { sw: SW({ k }, 1), rx: 0.1 * k }) + path(`M${f1(pp[0] - 0.25 * k)} ${f1(pp[1] + 1 * k)}v${f1(-0.45 * k)}q0 ${f1(-0.3 * k)} ${f1(0.25 * k)} ${f1(-0.3 * k)}t${f1(0.25 * k)} ${f1(0.3 * k)}v${f1(0.45 * k)}Z`, P.orange, { sw: 0 });
      pole += after(c) ? (c.lit(ped), '') : ped;
      pole += blade(0.7, -0.7) + blade(0.7, 0.7);
    } else {
      const sp = cam.p(PX, 8.1, PZ), rr = 1.25 * k, sq = 0.82;
      const oct = Array.from({ length: 8 }, (_, i) => [f1(sp[0] + Math.cos(Math.PI / 8 + i * Math.PI / 4) * rr * sq), f1(sp[1] + Math.sin(Math.PI / 8 + i * Math.PI / 4) * rr)]);
      const oct2 = Array.from({ length: 8 }, (_, i) => [f1(sp[0] + Math.cos(Math.PI / 8 + i * Math.PI / 4) * rr * sq * 0.86), f1(sp[1] + Math.sin(Math.PI / 8 + i * Math.PI / 4) * rr * 0.86)]);
      pole += poly(oct, P.white, { sw: SW({ k }, 1.1) }) + poly(oct2, P.red, { sw: 0 }) + text(sp[0], f1(sp[1] + rr * 0.24), 'STOP', { size: f1(rr * 0.62), fill: '#fff', font: 'Helvetica,Arial,sans-serif', weight: 700, ls: 0.2 });
      pole += blade(0.7, -0.7) + blade(0.7, 0.7);
    }
    back += pole;
  }
  if (sunny(c) && o.shade) front += dapple(c, -10, 410, 120, 300, { n: 16, op: 0.14, persp: cam.cy });
  front += precip(c);
  // slots from (lateral, depth) in camera feet
  const at = (lat, d, cheat = 1.18) => ({ x: f1(cam.cx + cam.fx * lat / d), y: f1(cam.cy + cam.fy * cam.h / d), s: +(cam.fy * 5.7 / d / 100 * cheat).toFixed(2) });
  const atXZ = (X, Z, cheat) => { const q = cam.toC(X, 0, Z); return at(q[0], q[2], cheat); };
  const slots = {
    left: at(-3.3, 10.6), center: at(0, 10.2), right: at(3.3, 10.6),
    'back-left': at(-3.6, 14), 'back-center': at(0.4, 14.4), 'back-right': at(3.8, 14),
    'at-corner': at(-0.6, 17.6, 1.15), 'at-drain': { ...atXZ(-1.4, -3.4, 1.15), face: 1 }, 'at-curb-corner': atXZ(-5.2, -1.2, 1.15),
    crossing: { ...atXZ(7, -6.5, 1.12), face: 1 }, 'crossing-left': { ...atXZ(-6.5, 8, 1.12), face: -1 }, 'far-corner': atXZ(RW + 5, RW + 5, 1.1),
  };
  const crowd = [[RW + 6, RW + 4], [RW + 3, RW + 16], [-6, RW + 6], [RW + 6, -6], [-6, 16], [16, -6], [-2.5, -6.5], [-6.5, -2.5], [-11, -4], [-4, -11]].map(([X, Z]) => atXZ(X, Z, 1.15));
  return { back, front, slots, crowd };
}

// ---- view 'street': from our curb, straight across the roadway at the far side -------------------------------------------
// A raised camera (eye about 20 ft) looks square across the street. Depth D is in feet from the camera: our curb 41,
// near parking lane 41–49, travel lane 49–67, far parking lane 67–75, far curb 75, far sidewalk 75–87,
// front gardens 87–101, house fronts 101. Ground lines of constant depth are horizontal; everything standing is side-on.
const SV = { DN: 41, DF: 101, kF: 3.9 };
SV.fy = SV.kF * SV.DF; SV.A = 116.5 / (1 / SV.DN - 1 / SV.DF); SV.cy = 175 - SV.A / SV.DF;
const svY = (D, Y = 0) => f1(SV.cy + (SV.A - SV.fy * Y) / D);       // screen y of a point Y ft up at depth D
const svK = D => SV.fy / D;                                         // px per foot at depth D
const svX = (xf, D) => f1(200 + (xf - 200) * SV.DF / D);            // a screen x at the house fronts, carried to depth D
const svXw = (X, D) => f1(200 + SV.fy * X / D);                     // world x (ft from the centre line) at depth D
// vehicles and people are drawn a little larger than true so they read against the houses
const VCH = 1.25, PCH = 1.9;
const vS = D => +(svK(D) * VCH / 4.4).toFixed(3);                   // the big-vehicle props (bus, garbage truck, sweeper, grip truck)
const cS = D => +(svK(D) * VCH / 6.8).toFixed(3);                   // the car props (student-driver-car, speeding-car)
const kS = D => +(svK(D) * VCH / 14.3).toFixed(3);                  // car() in this file
const pS = D => +(svK(D) * 5.7 * PCH / 100).toFixed(3);             // people and street props (an adult is 100 units)
const LANE = { near: 42.5, lane: 52, double: 61, far: 68.5 };       // the near side of a vehicle in each lane
const ROADY = -0.5;
const wheelY = lane => svY(LANE[lane], ROADY);
// A prop mirrored with flip keeps its lettering readable: each <text> is mirrored back about its own x.
const unflipText = svg => svg.replace(/<text x="([-\d.]+)"([^>]*)>/g, (m, x, rest) => {
  const mt = `matrix(-1 0 0 1 ${+(2 * x).toFixed(2)} 0)`;
  rest = rest.replace(/text-anchor="(start|end)"/, (q, a) => `text-anchor="${a === 'start' ? 'end' : 'start'}"`);
  return /transform="/.test(rest) ? `<text x="${x}"${rest.replace(/transform="([^"]*)"/, `transform="${mt} $1"`)}>` : `<text x="${x}"${rest} transform="${mt}">`;
});
const fprop = (name, x, y, s, flip) => (flip ? unflipText(prop(name, x, y, s, { flip: true })) : prop(name, x, y, s));
// a small figure: outer scale thins its ink so distant people don't go heavy
const smallPerson = (look, x, y, s, o = {}) => { const th = clamp(s / 0.7, 0.4, 1); return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${th})">${person(look, { ...o, x: 0, y: 0, s: s / th })}</g>`; };

// Someone sitting behind the wheel of car() (sedan or suv), nose right; o: paper, cup
function carDriver(c, x, y, s, flip, o = {}) {
  const L = makeLook(c.r, { age: c.r.pick(['young', 'adult', 'middle', 'middle', 'elder']) });
  const t = scaled(x, y, s, () => {
    let q = path('M-6 -48Q-5 -55.5 5 -55.5L16 -55.5Q25 -55.5 26 -48Z', L.outerC || L.top, { sw: 1.1 });
    q += circle(11, -59.6, 6.3, L.skin, { sw: 1.1 }) + circle(16.4, -60.4, 0.9, INK, { sw: 0 }) + path('M17 -58.6l1.6 1.2', 'none', { sw: 0.9 });
    q += L.headwear === 'cap' || L.headwear === 'beanie' ? path('M4.6 -60.4Q4.6 -67.6 11 -67.6Q17.2 -67.6 17.4 -61.4L19.6 -61Z', L.headC || P.navy, { sw: 0.9 })
      : L.hair === 'bald' ? '' : path('M4.7 -59.6Q4.6 -66.6 11 -66.4Q16.8 -66.4 17.3 -61.6Q14 -63.6 10.6 -62.8Q7.6 -62.2 6.6 -58.6Z', L.hairC, { sw: 0.9 });
    if (o.paper) q += path('M14 -64.4L25.2 -63L25 -52.4L13.6 -53.2Z', '#efeadc', { sw: 0.9 }) + line(15.6, -61, 23.6, -60.2, { sw: 0.5, op: 0.5 }) + line(15.6, -58.4, 23.6, -57.6, { sw: 0.5, op: 0.5 }) + line(15.6, -55.8, 21, -55.4, { sw: 0.5, op: 0.5 });
    else if (o.cup) q += rect(18.6, -57, 3.6, 5, P.white, { sw: 0.7 }) + rect(18.6, -57, 3.6, 1.2, P.brick, { sw: 0 });
    return q;
  }, flip);
  if (after(c) && o.phone) c.glow(circle(f1(x + (flip ? -1 : 1) * 19 * s), f1(y - 56 * s), f1(5 * s), '#bcd8ff', { sw: 0, op: 0.5 }));
  return t;
}
// Grit and dust kicked up at a sweeper's broom, centred on (x, y), size k (px per foot)
function sweepDust(c, x, y, k, dir) {
  const r = c.r;
  let s = '';
  for (let i = 0; i < 16; i++) {
    const dx = r.range(-2.6, 3.4) * k * dir, dy = -r.range(0, 2.6) * k, rr = r.range(0.5, 1.3) * k;
    s += ellipse(f1(x + dx), f1(y + dy), f1(rr * 1.3), f1(rr), r.pick(['#cbbf9f', '#b7ab8c', '#d9d0b6', '#a89c80']), { sw: 0, op: r.range(0.35, 0.6) });
  }
  for (let i = 0; i < 10; i++) s += circle(f1(x + r.range(-2, 3) * k * dir), f1(y - r.range(0, 1.6) * k), f1(r.range(0.08, 0.18) * k), r.pick(['#8b5a33', '#6e665a', '#d98b2b']), { sw: 0 });
  return g(s);
}
// A grip cart: a rolling two-tier cart with cases, apple boxes, coiled cable and a few stands (person units).
const gripCart = (x, y, s, flip) => scaled(x, y, s, () => {
  let q = rect(-30, -8, 60, 3, '#4a4d4a', { sw: 1 }) + rect(-30, -30, 60, 3, '#4a4d4a', { sw: 1 });
  for (const px of [-29, 28]) q += rect(px, -40, 2.2, 34, P.steel, { sw: 0.8 });
  q += capsule([[-29, -40], [-29, -46], [-23, -46]], 1.4, P.steel);
  q += rect(-27, -20, 16, 12, '#22262e', { sw: 0.9, rx: 1 }) + rect(-9, -18, 14, 10, '#9aa5ab', { sw: 0.9, rx: 1 }) + rect(7, -21, 19, 13, '#c8a56a', { sw: 0.9 });
  q += rect(-26, -42, 22, 12, '#c8a56a', { sw: 0.9 }) + rect(-23, -39, 16, 6, mix('#c8a56a', INK, 0.25), { sw: 0 }) + circle(10, -36, 6, '#22201d', { sw: 1 }) + circle(10, -36, 3, mix(P.gray, INK, 0.4), { sw: 0.7 });
  for (const sx of [18, 22, 26]) q += line(sx, -30, sx + 2, -66, { sw: 1.2, stroke: P.steel });
  q += rect(14, -70, 16, 10, '#22201d', { sw: 0.8 });
  for (const wx of [-24, 24]) q += circle(wx, -3, 3, '#22201d', { sw: 0.8 });
  return q;
}, flip);
// The paper sign a film shoot tapes up on poles (invented production; person units, bottom at the tape)
const filmSign = (x, y, s) => scaled(x, y, s, () => rect(-11, -30, 22, 30, '#f2ea52', { sw: 0.9 }) + rect(-11, -30, 22, 7, '#e0412f', { sw: 0 })
  + text(0, -24.6, 'NO PARKING', { size: 3.6, fill: '#fff', weight: 700, font: 'Helvetica,Arial,sans-serif' })
  + text(0, -18, 'FILMING', { size: 4.2, weight: 700, font: 'Helvetica,Arial,sans-serif' }) + text(0, -12.6, 'TUES–WED', { size: 3, font: 'Helvetica,Arial,sans-serif' })
  + text(0, -8, '“THE LONG SUMMER”', { size: 2.3, font: 'Helvetica,Arial,sans-serif' }) + text(0, -4.2, 'OLD MILL PICTURES', { size: 2.2, font: 'Helvetica,Arial,sans-serif' })
  + rect(-12, -31.2, 5, 2.4, '#e9e6dc', { sw: 0, op: 0.85 }) + rect(7, -31.2, 5, 2.4, '#e9e6dc', { sw: 0, op: 0.85 }));
// A small arrow sign stapled to a pole by a crew (code letters only)
const crewArrow = (x, y, s, dir = 1) => scaled(x, y, s, () => rect(-10, -9, 20, 9, '#1f1f1f', { sw: 0.8 }) + text(-3, -2.6, 'OMP', { size: 4.2, fill: '#f2ea52', weight: 700, font: 'Helvetica,Arial,sans-serif' })
  + path('M4 -6.6L8 -4.5L4 -2.4Z', '#f2ea52', { sw: 0 }), dir < 0);

function streetView(c) {
  const o = c.opts, r = c.r, S = seasonOf(c);
  const parked = clamp(o.parked ?? 0.75, 0, 1), dbl = !!o.doubleParked, sweep = !!o.sweeper, film = !!o.filmShoot, gapOpt = !!o.parkingGap;
  const buses = clamp(Math.round(o.buses ?? 0), 0, 10), trucks = clamp(Math.round(o.trucks ?? 0), 0, 6), oneWay = !!o.oneWay;
  const ambient = c.o.ambient !== false;
  const nearDir = oneWay ? -1 : 1;                                    // far-side traffic heads left; near side heads right unless one-way
  const wet = S.wet, swCol = S.snow ? SNOW : wet ? mix(P.concrete, P.slate, 0.25) : mix(P.concrete, P.white, 0.25);
  const road = S.snow ? mix(ROAD, SNOW, 0.62) : wet ? mix(ROAD, P.slate, 0.3) : ROAD;
  const kx = SV.kF, yb = svY(SV.DF);
  // ---- the far row of houses, centred on the focus house -----------------------------------------------------------
  let main = houseList(c).map(h => ((h?.type || h) === 'tudor-row' && !h.units ? { ...(typeof h === 'object' ? h : {}), type: 'tudor-row', units: r.int(2, 4) } : h));
  const isSchool = h => (h?.type || h) === 'school';
  if (buses && !main.some(isSchool)) main[Math.floor((main.length - 1) / 2)] = 'school';
  const focus = main.findIndex(isSchool) >= 0 ? main.findIndex(isSchool) : Math.floor((main.length - 1) / 2);
  const lay0 = layoutRow(c, main).row, fH = lay0[focus], fCenter = fH.u0 + fH.W / 2;
  // the focus house stands mid-frame, or off to the right of a parking-practice gap (which takes the middle)
  const cx0 = gapOpt ? 330 : 200;
  const needL = (cx0 - fCenter * kx + 60) / kx, needR = (460 - (cx0 + (lay0.at(-1).u0 + lay0.at(-1).W - fCenter) * kx)) / kx;
  const FILL = ['frame', 'victorian', 'brick-two-family', 'frame', 'semi-detached', { type: 'tudor-row', units: 2 }];
  const wOf = h => (WIDTH[h.type || h] || 22) * (h.units || 1) + 10;
  const left = [], right = [];
  for (let w = 0; w < needL;) { const h = r.pick(FILL); left.unshift(h); w += wOf(h); }
  for (let w = 0; w < needR;) { const h = r.pick(FILL); right.push(h); w += wOf(h); }
  const { row } = layoutRow(c, [...left, ...main, ...right]);
  const fh = row[left.length + focus], x0 = cx0 - (fh.u0 + fh.W / 2) * kx;
  const M = flatFrame(x0, yb, kx, kx, (svY(SV.DF - YD) - yb) / YD);
  const onScreen = (a, b) => M.pt(b, 0)[0] > -80 && M.pt(a, 0)[0] < 480;
  let back = sky(c, 0, 0, 400, yb + 4, { skyline: false });
  back += o.backdrop === 'apartments' ? backdropApartments(c, 4, yb) : backyards(c, S, yb);
  // between detached houses: a driveway every other gap (with a curb cut), a fenced side yard in the others
  const drives = [];
  let alt = r.int(0, 1);
  row.forEach((h, i) => {
    const nx = row[i + 1];
    if (!nx || h.gap < 8) return;
    const a = h.u0 + h.W + 0.8, b = nx.u0 - 0.8, isDrive = alt++ % 2 === 0 || h.gap > 14;
    if (!onScreen(h.u0 + h.W, nx.u0)) return;
    if (isDrive) { drives.push([M.pt(a, 0)[0], M.pt(b, 0)[0]]); back += driveway(c, M, a, b, S); return; }
    back += Q(M, [[a - 0.8, 0.01, YD], [b + 0.8, 0.01, YD], [b + 0.8, 0.01, -36], [a - 0.8, 0.01, -36]], S.grass, { sw: 0 });
    back += box(M, a - 0.8, b + 0.8, 0, 5.4, -3, -2.6, '#8a6a4a', { pat: 'vlines', patOp: 0.5, top: S.snow ? SNOW : undefined }) + shrub(c, M, (a + b) / 2, 2, 1.6, S);
  });
  const order = row.filter(h => onScreen(h.u0, h.u0 + h.W)).sort((a, b) => a.setback - b.setback);
  const feetAll = [];
  for (const h of order) {
    const d = drawHouse(c, M, h, S);
    back += d.s;
    h.feet = d.feet; h.park = d.park;
    feetAll.push(...d.feet.map(([u, w]) => ({ u, w: w + h.setback, h })));
  }
  for (const h of order) back += yard(c, M, { ...h, opts: { ...h.opts, park: h.park } }, h.feet, S);
  // the focus house's front path: where the gate, the stoop and the far-sidewalk centre line up
  const fFoot = feetAll.filter(f => f.h === fh).sort((a, b) => Math.abs(M.pt(a.u, 0)[0] - 200) - Math.abs(M.pt(b.u, 0)[0] - 200))[0] || { u: fh.u0 + fh.W / 2, w: 6 };
  const gateX = M.pt(fFoot.u, 0)[0], stoop = M.pt(fFoot.u, 0, fFoot.w);
  // ---- ground: far sidewalk, curb, roadway, our curb ------------------------------------------------------------------
  const ySw0 = svY(SV.DF - YD), yCurb = svY(75), yGut = svY(75, ROADY), yNear = svY(SV.DN);
  back += rect(-2, ySw0, 404, yCurb - ySw0, swCol, { sw: 0 }) + line(-2, ySw0, 402, ySw0, { sw: 0.9 });
  if (!S.snow) {
    back += line(-2, svY(81), 402, svY(81), { sw: 0.6, op: 0.3 });
    for (let X = -120; X <= 120; X += 5) back += line(svXw(X, 87), ySw0, svXw(X, 79.5), svY(79.5), { sw: 0.6, op: 0.32 });
  }
  back += rect(-2, yCurb, 404, yGut - yCurb, S.snow ? SNOW : mix(P.gray, P.white, 0.2), { sw: 0.9 });
  // curb cuts at the driveways: aprons on the sidewalk and a dip in the curb; no parking in front of them
  const cuts = drives.map(([a, b]) => [svX(a, 75), svX(b, 75)]);
  for (const [a, b] of cuts) back += poly([[a + 4, svY(79)], [b - 4, svY(79)], [b + 3, yCurb], [a - 3, yCurb]], mix(swCol, P.white, 0.18), { sw: 0.7 }) + rect(f1(a - 3), yCurb, f1(b - a + 6), f1((yGut - yCurb) * 0.5), mix(P.gray, P.white, 0.35), { sw: 0.7 });
  back += rect(-2, yGut, 404, 300 - yGut, road, { sw: 0 });
  if (!S.snow) back += shade(-2, yGut, 404, 300 - yGut, 'dots', 0.22);
  // gutter, lane paint, patches and a manhole cover
  back += rect(-2, yGut, 404, svY(76.5, ROADY) - yGut, mix(road, INK, 0.12), { sw: 0, op: 0.7 });
  const stripe = (D, w, col, o2 = {}) => rect(-2, svY(D + w / 2, ROADY), 404, f1(Math.max(0.8, svY(D - w / 2, ROADY) - svY(D + w / 2, ROADY))), col, { sw: 0, ...o2 });
  if (!S.snow) {
    for (let i = 0; i < 5; i++) { const D = r.range(50, 74), x = r.range(-20, 380), w = r.range(30, 90); back += rect(f1(x), svY(D + 1.5, ROADY), f1(w), f1(svY(D, ROADY) - svY(D + 1.5, ROADY)), mix(road, INK, 0.18), { sw: 0, op: 0.5 }); }
    back += stripe(67, 0.35, '#f2efe6', { op: 0.85 }) + stripe(49, 0.35, '#f2efe6', { op: 0.85 });
    if (oneWay) {
      const ay = svY(58.5, ROADY), h2 = svY(57, ROADY) - svY(60, ROADY), ax = 112;
      back += poly([[ax + 34, ay - h2 * 0.14], [ax - 10, ay - h2 * 0.14], [ax - 10, ay - h2 * 0.5], [ax - 34, ay], [ax - 10, ay + h2 * 0.5], [ax - 10, ay + h2 * 0.14], [ax + 34, ay + h2 * 0.14]].map(p => p.map(f1)), '#f2efe6', { sw: 0, op: 0.85 });
    } else back += stripe(58.15, 0.3, P.mustard, { op: 0.95 }) + stripe(57.55, 0.3, P.mustard, { op: 0.95 });
    const mh = [r.range(60, 340), svY(55, ROADY)];
    back += ellipse(f1(mh[0]), mh[1], 14, 2.6, mix(road, INK, 0.45), { sw: 0.9 }) + ellipse(f1(mh[0]), mh[1], 10, 1.7, 'none', { sw: 0.6, op: 0.6 });
    for (let i = 0; i < 4; i++) { const x = r.range(0, 400), y = r.range(yGut + 10, yNear - 8); back += path(`M${f1(x)} ${f1(y)}l${f1(r.range(8, 20))} ${f1(r.range(-1.5, 1.5))}l${f1(r.range(6, 16))} ${f1(r.range(-1, 1))}`, 'none', { sw: 0.6, op: 0.35 }); }
  } else {
    // snow: packed in the parking lanes, tracked down to dark slush in the travel lane
    for (const D of [53, 56, 60, 63]) back += stripe(D, 1.6, mix(ROAD, P.slate, 0.2), { op: 0.55 });
    back += rect(-2, yGut - 3, 404, 8, SNOW, { sw: 0.8, rx: 4 }) + rect(-2, yNear - 6, 404, 8, SNOW, { sw: 0.8, rx: 4 });
  }
  if (wet) for (let i = 0; i < 9; i++) { const y = r.range(yGut + 6, yNear - 4), x = r.range(0, 400); back += ellipse(f1(x), f1(y), f1(r.range(14, 40) * (y / 250)), f1(1.6 + y / 160), '#c9d4d8', { sw: 0, op: 0.55 }); }
  if (!S.snow && S.litter > 0) {
    back += leafScatter(c, flatFrame(0, yGut + 1, 1, 1, 1), 0, 400, 0, 4, Math.round(30 + S.litter * 140), 2.4);
    back += leafScatter(c, flatFrame(0, ySw0, 1, 1, 1), 0, 400, 1, yCurb - ySw0 - 1, Math.round(8 + S.litter * 60), 2.2);
    back += leafScatter(c, flatFrame(0, yNear - 5, 1, 1, 1), 0, 400, 0, 5, Math.round(20 + S.litter * 110), 3.4);
  }
  // our curb and the edge of our sidewalk
  back += rect(-2, yNear, 404, svY(40.4) - yNear, S.snow ? SNOW : mix(P.gray, P.white, 0.3), { sw: 1 }) + rect(-2, svY(40.4), 404, 300 - svY(40.4) + 2, swCol, { sw: 0.9 });
  if (!S.snow) for (let x = -30; x < 430; x += 58) back += line(f1(x), svY(40.4), f1(200 + (x - 200) * 1.06), 302, { sw: 0.6, op: 0.32 });
  if (!S.snow && S.litter > 0) back += leafScatter(c, flatFrame(0, svY(40.4), 1, 1, 1), 0, 400, 1, 6, Math.round(6 + S.litter * 30), 3.6);

  // the far-side trees shade their own walk and the far parking lane
  if (sunny(c) && o.shade) back += shadeGround(c, -2, ySw0, 404, svY(66, ROADY) - ySw0, { flat: true });
  // ---- things standing on the far sidewalk and in the road, painted far to near -------------------------------------
  const items = [], veh = [];
  const add = (D, fn) => items.push({ D, fn });
  // after dark, a vehicle in front of a lit window puts the night tint back over itself (the window's hole is under it)
  const retint = (x0, x1, top, D) => (c.dark || c.dim ? c.hole(rect(f1(x0 + 3), f1(top + 3), f1(Math.max(0, x1 - x0 - 6)), f1(svY(D, ROADY) - top - 6), '#fff', { sw: 0 })) : '');
  const addVeh = (D, x0, x1, top, fn, o2 = {}) => { const v = { D, x0, x1, top, ...o2 }; veh.push(v); items.push({ D, fn: () => fn() + retint(x0, x1, top, D) }); return v; };
  const blocked = { near: [], lane: [], double: [], far: [] };
  const free = (ln, a, b) => !blocked[ln].some(([p, q]) => a < q && b > p);
  const addCar = (ln, x, o2 = {}) => {
    const D = LANE[ln], s = kS(D) * (o2.k || 1), y = wheelY(ln), kind = o2.kind || r.pick(['sedan', 'sedan', 'suv', 'sedan', 'van']), col = o2.col || r.pick(CARS), flip = o2.flip ?? (ln === 'near' || ln === 'lane' ? nearDir < 0 : true);
    const drv = o2.driver;
    return addVeh(D, x - 110 * s, x + 110 * s, y - (kind === 'van' ? 96 : 73) * s, () => car(c, x, y, s, col, { kind, flip, leaves: S.season === 'fall' && S.leaves < 0.9 && r.chance(0.6) }) + (drv ? carDriver(c, x, y, s, flip, drv) : ''), { kind: 'car' });
  };
  const addBig = (ln, name, x, o2 = {}) => {
    if (!has(name)) return null;
    const D = o2.D || LANE[ln], s = vS(D) * (o2.k || 1), y = svY(D, ROADY), d = PROPS[name], flip = o2.flip ?? (ln === 'near' || ln === 'lane' ? nearDir < 0 : true);
    return addVeh(D, x - d.w / 2 * s, x + d.w / 2 * s, y - d.h * s, () => fprop(name, x, y, s, flip) + (o2.extra ? o2.extra(x, y, s, flip) : ''), { kind: name });
  };
  // pack cars into each free stretch of curb, flush with one end or the other, p the chance each spot is taken
  const fillCars = (ln, from, to, p, o2 = {}) => {
    const s = kS(LANE[ln]) * (o2.k || 1), len = 220 * s, g0 = (o2.gap?.[0] ?? 8) * s * 2, g1 = (o2.gap?.[1] ?? 30) * s * 2;
    const segs = [];
    let x = from;
    for (const [a, b] of blocked[ln].filter(([a, b]) => b > from && a < to).sort((a, b) => a[0] - b[0])) { if (a > x) segs.push([x, a]); x = Math.max(x, b); }
    if (x < to) segs.push([x, to]);
    for (const [a, b] of segs) {
      const n = Math.floor((b - a + g0) / (len + g0));
      if (n < 1) continue;
      const spare = b - a - n * len, gap = n > 1 ? clamp(spare / (n - 1), g0, g1) : 0;
      let cx = a + Math.max(0, spare - gap * (n - 1)) * (r.chance(0.5) ? r.range(0, 0.25) : r.range(0.75, 1)) + len / 2;
      for (let i = 0; i < n; i++, cx += len + gap) if (r.chance(p)) (o2.each || (q => addCar(ln, q, o2)))(cx);
    }
  };
  // the far lane: no parking at the driveways, nor by the hydrant in the middle (unless that's the parking-practice gap)
  const farS = kS(LANE.far);
  for (const [a, b] of cuts) { const m = (svX(a, LANE.far) + svX(b, LANE.far)) / 2, hw = (svX(b, LANE.far) - svX(a, LANE.far)) * 0.36; blocked.far.push([m - hw, m + hw]); }
  const gapC = gapOpt ? 200 : null;
  // the hydrant stands just past the middle (or, on a parking-practice block, beside the gap)
  const hydX = gapOpt ? 262 : 246, hx = svX(hydX, LANE.far);
  if (gapOpt) blocked.far.push([200 - 75 * farS * 2, 200 + 75 * farS * 2]);
  else if (!buses && !trucks && !film) blocked.far.push([hx - 38, hx + 24]);

  // school buses: rows nose to tail across the far lane and the travel lane, a gap left at the school door
  if (buses) {
    const rows = [['far', -1, 152], ['far', 1, 248], ['double', -1, 128], ['double', 1, 272], ['lane', -1, 100], ['lane', 1, 300], ['near', -1, 62], ['near', 1, 338], ['far', -1, 152, 1], ['far', 1, 248, 1]];
    for (let i = 0; i < buses; i++) {
      const [ln, side, edge, second] = rows[i], s = vS(LANE[ln]), len = 122 * s, x = edge + side * (len / 2 + (second ? len + 8 * s : 0));
      addBig(ln, 'school-bus', x, { flip: true });
      blocked[ln].push([x - len / 2 - 6, x + len / 2 + 6]);
    }
    for (const ln of ['far', 'double']) blocked[ln].push([-999, 999]);
    // kids with backpacks and their grown-ups on the far sidewalk, heading for the school door
    if (ambient) {
      const spots = [[178, 79, 2], [196, 83.5, 2], [214, 77.5, 1], [230, 81, -1], [168, 85.5, 2], [244, 85, 0], [205, 76.4, 0], [186, 80.8, -1], [222, 86.4, 2]];
      spots.forEach(([x, D, f], i) => {
        const grown = i % 3 === 1, look = makeLook(r, { age: grown ? r.pick(['adult', 'middle', 'young']) : r.pick(['child', 'child', 'preteen']) }, grown ? undefined : 'backpack');
        add(D, () => smallPerson(look, svX(x, D) , svY(D), pS(D), { face: f, pose: f === 2 || r.chance(0.5) ? 'walk' : 'stand', arm: grown && r.chance(0.4) ? 'low' : undefined }));
      });
    }
  }
  // garbage trucks idling nose to tail along the far curb
  if (trucks) {
    const s = vS(LANE.far), len = 124 * s, gap = 44;
    // centred so the gap between two of them opens in front of the focus house's gate
    const mid = trucks % 2 ? gateX - 12 - (len + gap) / 2 : gateX - 12;
    for (let i = 0; i < trucks; i++) { const x = mid + (i - (trucks - 1) / 2) * (len + gap); addBig('far', 'garbage-truck', x, { flip: true }); blocked.far.push([x - len / 2 - 4, x + len / 2 + 4]); }
    blocked.far.push([-999, 999]);
  }
  // a film shoot: the far lane held with cones, a grip truck, lights on stands aimed at the focus house, chairs and crew
  const filmSlots = {};
  if (film) {
    const gx = 26, gs = vS(LANE.far);
    addBig('far', 'grip-truck', gx, { flip: true });
    blocked.far.push([-999, 999]);
    if (has('traffic-cone')) for (const x of [190, 252, 314, 376, 438]) add(70, () => prop('traffic-cone', x, svY(70, ROADY), pS(70)));
    // cable from the truck's tail up over the curb to each light
    const lights = [[132, 84.5, 1], [262, 83.5, -1], ...(r.chance(0.6) ? [[96, 78.5, 1]] : [])];
    const tail = [gx + 62 * gs, svY(69, ROADY) - 2];
    for (const [lx, D] of lights) {
      const fx = svX(lx, D), fy = svY(D), my = (yCurb + fy) / 2;
      back += path(`M${f1(tail[0])} ${f1(tail[1])}C${f1(tail[0] + 20)} ${f1(yCurb + 4)} ${f1(fx - 30)} ${f1(my + 3)} ${f1(fx - 6)} ${f1(fy + 0.6)}`, 'none', { sw: 1.3, stroke: '#1d1d1d' });
    }
    back += rect(f1(tail[0] + 6), f1(yCurb - 1), 22, 4, '#e8c23a', { sw: 0.8 }) + rect(f1(tail[0] + 6), f1(yCurb + 2.4), 22, 1.2, '#1d1d1d', { sw: 0 });
    // the house lit up: beams from each lamp head to the front
    const target = [gateX, yb - 30];
    let lit = '';
    for (const [lx, D, dir] of lights) {
      const s = pS(D) * 1.3, fx = svX(lx, D), fy = svY(D), head = [fx, fy - 105 * s];
      add(D + 0.01, () => {
        let q = prop('film-light', fx, fy, s);
        // aimed into the house: we see the back of the lamp housing, not its face
        q += scaled(fx, fy, s, () => rect(-12, -115, 24, 20, '#3d403d', { sw: 1.1, rx: 2 }) + line(-8, -110, 8, -110, { sw: 0.8, stroke: '#6a6d6a' }) + line(-8, -106, 8, -106, { sw: 0.8, stroke: '#6a6d6a' }) + line(-8, -102, 8, -102, { sw: 0.8, stroke: '#6a6d6a' }));
        if (has('sandbag')) q += prop('sandbag', fx - 12 * s, fy, s * 0.9) + prop('sandbag', fx + 13 * s, fy, s * 0.9, { flip: true });
        return q;
      });
      // the light itself mostly hides its beam from us: a faint cone, and a bright patch where it lands on the house
      const tx = target[0] - dir * 20 + r.range(-8, 8), ty = target[1] + r.range(-16, 4), [hx, hy] = head;
      const cone = (w, op) => poly([[f1(hx), f1(hy - 5 * s)], [f1(tx), f1(ty - w)], [f1(tx), f1(ty + w)], [f1(hx), f1(hy + 5 * s)]], '#fff6d8', { sw: 0, op });
      const beam = cone(30, 0.08) + cone(13, 0.1) + ellipse(f1(tx), f1(ty + 6), 44, 26, '#fff6d8', { sw: 0, op: 0.16 }) + ellipse(f1(tx), f1(ty + 6), 24, 14, '#fffbe8', { sw: 0, op: 0.2 });
      if (after(c)) c.glow(g(beam, { op: 0.6 })); else lit += beam;
    }
    back += g(lit, { style: 'mix-blend-mode:screen' });
    // the grip cart, a row of director's chairs with crew waiting, a crew member on the walk
    add(80, () => gripCart(svX(72, 80), svY(80), pS(80), false));
    const crew = () => makeLook(r, { top: r.pick(['#22262e', '#2b2b2b', '#3a3d44', P.navy]), outer: r.chance(0.4) ? 'denim-jacket' : 'none', headwear: r.pick(['cap', 'beanie', 'none']), bot: r.pick(['#2b2d31', '#3a3d44', '#5a5a52']), botKind: 'cargo', shoeKind: 'work-boots' });
    const chairs = [292, 316, 340, 364], cD = 80.5, cs = pS(cD);
    chairs.forEach((x, i) => {
      const sx = svX(x, cD), sy = svY(cD);
      add(cD + 0.02 - i * 0.001, () => (has('director-chair') ? prop('director-chair', sx, sy, cs * 1.88) : rect(sx - 8, sy - 30, 16, 30, '#22262e')));
      if (i === 1) { filmSlots['crew-chair'] = { x: sx, y: sy, s: cs, seat: true, face: -1 }; return; }
      if (ambient) { const L = crew(); add(cD - i * 0.001, () => smallPerson(L, sx, sy, cs, { pose: 'sit', face: r.pick([0, -1, -1, 1]), arm: r.pick(['lap', 'phone', 'crossed', 'lap']), expression: r.pick(['tired', 'neutral', 'neutral']) })); }
    });
    if (ambient) { const L = crew(); add(82.5, () => smallPerson(L, svX(188, 82.5), svY(82.5), pS(82.5), { face: 2, pose: 'stand', arm: 'hip' })); }
  }
  // the parked rows
  if (!buses && parked > 0) {
    fillCars('far', -150 + r.range(0, 60), 560, gapOpt ? Math.max(parked, 0.97) : parked);
  }
  // double-parked: a second row in the travel lane, two or three with a driver sitting and waiting
  if (dbl && !buses) {
    const placed = [];
    fillCars('double', -160 + r.range(0, 40), 560, 1, { gap: [6, 16], each: cx => placed.push(cx) });
    const vis = placed.filter(x => x > 10 && x < 390), drivers = new Set();
    for (let n = Math.min(vis.length, r.int(2, 3)), t = 0; drivers.size < n && t < 40; t++) drivers.add(r.pick(vis));
    let k = 0;
    for (const cx of placed) addCar('double', cx, { kind: r.pick(['sedan', 'suv', 'sedan']), driver: drivers.has(cx) ? [{ paper: true }, { cup: true }, { phone: true }][k++ % 3] : null });
  }
  // the near lane: kept clear in the middle so the far side reads (empty on a sweeping day: it's the side being swept)
  const nearP = clamp(o.nearParked ?? (dbl ? 0 : Math.min(1, parked + 0.15)), 0, 1);
  if (nearP > 0 && buses < 7) {
    const ns = kS(LANE.near), len = 220 * ns;
    for (const x of [128 - len / 2 - r.range(0, 30), 272 + len / 2 + r.range(0, 30)]) if (r.chance(nearP) && free('near', x - len / 2, x + len / 2)) addCar('near', x, { kind: r.pick(['sedan', 'suv', 'sedan']) });
  }
  // the street sweeper coming down the travel lane, broom down, dust at its brushes and a wet track behind it
  if (sweep && has('street-sweeper')) {
    const D = LANE.lane, s = vS(D), dir = oneWay ? -1 : 1, x = dir < 0 ? 338 : 62, y = svY(D, ROADY), k = svK(D);
    const bx = x + dir * 32 * s;
    // the wet track it leaves: darker asphalt with a sheen of sky in it
    const tx0 = dir < 0 ? x + 40 * s : -2, tx1 = dir < 0 ? 402 : x - 40 * s, ty0 = svY(D + 3, ROADY), ty1 = svY(D - 0.5, ROADY);
    back += rect(f1(tx0), ty0, f1(tx1 - tx0), f1(ty1 - ty0), mix(road, '#1c2733', 0.45), { sw: 0, op: 0.7 });
    for (let i = 0; i < 7; i++) { const sx = r.range(tx0, tx1), sy = r.range(ty0 + 2, ty1 - 2); back += line(f1(sx), f1(sy), f1(sx + r.range(10, 30)), f1(sy), { sw: 1.1, stroke: '#c9d4d8', op: 0.45 }); }
    addVeh(D, x - 48 * s, x + 48 * s, y - 56 * s, () => {
      let q = fprop('street-sweeper', x, y, s, dir < 0) + sweepDust(c, bx, y, k * 0.9, dir);
      const bp = [x + dir * 30 * s, y - 56 * s];
      if (after(c) || c.dim) c.glow(circle(f1(bp[0]), f1(bp[1]), f1(5 * s), P.orange, { sw: 0, op: 0.6 }));
      return q;
    }, { kind: 'street-sweeper' });
  }

  // far sidewalk furniture: trees, a lamp, the hydrant, the alternate-side sign, bins
  const fD = 77.2, treeXs = o.trees === false ? [] : (o.treeX || [-40, 52, 352, 448]);
  for (const tx of treeXs) {
    const x = svX(tx, fD), y = svY(fD), s = 0.46;
    if (x < -70 || x > 470) continue;
    add(fD + 0.4, () => {
      let q = poly([[x - 11, y - 2.4], [x + 11, y - 2.4], [x + 13, y + 1.6], [x - 13, y + 1.6]], S.snow ? SNOW : '#5f4a3a', { sw: 0.8 });
      const t = streetTree(c, x, y, s, S, { h: 150, minY: y - 55 });
      return q + t.trunk + t.crown;
    });
  }
  { const lx = svX(o.lampX ?? (film ? 66 : 300), 75.8), ly = svY(75.8), k = svK(75.8); add(75.8, () => lamp(c, lx, ly, 25 * k, -1, k / 5)); }
  add(75.9, () => hydrant(svX(hydX, 75.9), svY(75.9), pS(75.9) / 0.75));
  if (has('no-parking-sign')) {
    const sxp = svX(gapOpt ? 128 : 126, 76), syp = svY(76), ps = pS(76);
    add(76, () => prop('no-parking-sign', sxp, syp, ps) + (film ? filmSign(sxp, syp - 92 * ps, ps * 1.1) + crewArrow(sxp, syp - 60 * ps, ps * 1.1, 1) : ''));
  }
  if (oneWay && has('one-way-sign')) { const ox = svX(338, 76.2), oy = svY(76.2); add(76.2, () => scaled(ox, oy, pS(76.2), () => PROPS['one-way-sign'].draw({ flip: true }))); }
  if ((o.bins ?? r.chance(0.5)) && has('recycling-bin') && !film) { const bx = svX(r.pick([86, 318]), 77.5); add(77.5, () => prop('recycling-bin', bx, svY(77.5), pS(77.5)) + prop('recycling-bin', bx + 14 * pS(77.5), svY(77.5) + 0.6, pS(77.5), { color: P.green })); }

  items.sort((a, b) => b.D - a.D);
  for (const it of items) back += it.fn();

  // ---- front: weather ------------------------------------------------------------------------------------------------
  let front = '';
  front += precip(c);

  // ---- slots and crowd -----------------------------------------------------------------------------------------------
  // someone standing on the far side is hidden below the roof of any vehicle in front of them
  const cutFor = (x, y, s) => { const hw = 12 * s; let cut = null; for (const v of veh) if (v.x0 < x + hw && v.x1 > x - hw && v.top < y) cut = cut == null ? v.top : Math.min(cut, v.top); return cut; };
  const at = (x, D, o2 = {}) => { const s = o2.s ?? pS(D), y = o2.y ?? svY(D), sl = { x: f1(x), y: f1(y), s: +s.toFixed(2), ...o2.extra }; const cut = cutFor(x, y, s); if (cut != null) sl.cut = f1(cut); return sl; };
  // a far-side slot keeps its place if at least the head and shoulders show over what's parked in front,
  // otherwise it slides up to 45 px along the walk to where the most of the figure shows
  const atBest = (xf, D) => {
    let best = null;
    for (const dx of [0, -15, 15, -30, 30, -45, 45]) {
      const x = svX(xf, D) + dx;
      if (x < 24 || x > 376) continue;
      const sl = at(x, D), h = 100 * sl.s, shows = sl.cut == null ? 1 : clamp((sl.cut - (sl.y - h)) / h, 0, 1);
      const sc = gapOpt && Math.abs(sl.x - 200) < 88 ? -1 : shows;   // never behind the parking-practice gap
      if (sc >= 0.42) return sl;
      if (!best || sc > best.sc + 0.02) best = { sl, sc };
    }
    return best.sl;
  };
  const lane = (ln, x = 200) => ({ x, y: wheelY(ln), s: vS(LANE[ln]) });
  // the parking-practice gap: the opt's gap in the middle, otherwise the widest gap in the far lane near the middle
  let gapX = gapC;
  if (gapX == null) {
    const occ = veh.filter(v => v.D === LANE.far).map(v => [v.x0, v.x1]).sort((a, b) => a[0] - b[0]);
    let best = null, prev = -200;
    for (const [a, b] of [...occ, [600, 700]]) { if (a - prev > 60) { const m = (a + prev) / 2, sc = (a - prev) - Math.abs(m - 200) * 0.8; if (!best || sc > best.sc) best = { m, sc }; } prev = Math.max(prev, b); }
    gapX = best ? clamp(best.m, 40, 360) : 200;
  }
  const slots = {
    left: { x: 115, y: 298, s: 1.78 }, center: { x: 200, y: 299, s: 1.82 }, right: { x: 288, y: 298, s: 1.78 },
    // (beside a parking-practice gap the middle ones step off to either side of it)
    'back-left': atBest(118, 78), 'back-center': atBest(gapOpt ? 286 : 205, 78.4), 'back-right': atBest(gapOpt ? 336 : 292, 78),
    'far-sidewalk': atBest(gapOpt ? 262 : 218, 80.5), 'far-sidewalk-left': atBest(gapOpt ? 64 : 100, 80.5), 'far-sidewalk-right': atBest(gapOpt ? 318 : 305, 80.5),
    'at-gate': at(f1(gateX - 12), 86.4), 'on-stoop': { ...at(stoop[0], 90, { y: Math.min(stoop[1] - 1, svY(86.4) - 1), s: pS(92) }), seat: true },
    'in-street': at(150, 56.5, { y: svY(56.5, ROADY) }),
    'near-lane': lane('near'), lane: lane('lane'), 'double-parked': lane('double'), 'far-lane': lane('far'),
    'parking-gap': { x: f1(gapX), y: wheelY('far'), s: cS(LANE.far) },
    ...filmSlots,
  };
  delete slots['in-street'].cut;
  // extras: along the far sidewalk (behind whatever is parked), at the gates, then at the edges of our curb
  const crowd = [[30, 84], [330, 85.5], [150, 81], [262, 79.5], [372, 78.5], [72, 79], [235, 77], [345, 77.5]]
    .map(([x, D]) => at(svX(x, D), D)).filter(sp => sp.cut == null || sp.cut > sp.y - 100 * sp.s * 0.45)
    .concat([{ x: 14, y: 298, s: 1.85 }, { x: 390, y: 298, s: 1.85 }]);
  return { back, front, slots, crowd };
}
