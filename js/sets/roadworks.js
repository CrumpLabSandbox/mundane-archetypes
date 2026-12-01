// sets/roadworks.js — street works. Contract: dev/STUDIO.md §5; brief: dev/SETS.md.
// One base, `street-trench-works`: a quiet street of single-family houses in central Brooklyn, torn up
// down its length for flood-proofing (a trench dug, piped, filled with gravel, topped with porous
// concrete), drawn in one-point perspective looking down the block from the corner sidewalk.
// Everything upright is placed in metres in a little 3D world and painted far to near.
import { INK, P, rect, circle, ellipse, path, poly, line, text, capsule, shade, pat, mix, sky, precip, pool, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';
import { person, makeLook } from '../figure.js';

const has = n => !!PROPS[n];
const after = c => c.dark || c.dim;
const f = n => +(+n).toFixed(2);
const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
// something lit drawn in place (so people in front cover it) and cut out of the night tint
const shine = (c, svg) => { c.hole(svg.replace(/fill="[^"]*"/g, 'fill="#000"').replace(/stroke="[^"]*"/g, 'stroke="#000"')); return svg; };
const fit = (s, w, max) => Math.max(3, Math.min(max, w / (String(s).length * 0.58 + 0.6)));

const HIVIS = ['#d7e04b', '#f08a3a', '#d7e04b', '#e8e25a'];
const HATS = [P.yellow, P.white, P.orange, P.yellow, P.white, P.blue];
const CARS = [P.slate, P.navy, P.white, P.gray, P.brick, P.teal, '#3a3d44', P.sand, P.steel, P.plum, '#7a2f2a'];
const FRAME = [mix(P.sky, P.white, 0.35), P.cream, mix(P.sage, P.white, 0.25), mix(P.rose, P.white, 0.35), mix(P.mustard, P.white, 0.45), mix(P.teal, P.white, 0.5), mix(P.sand, P.white, 0.2), mix(P.plum, P.white, 0.55)];
const BRICK = [P.brick, mix(P.brick, P.sand, 0.35), mix(P.brick, P.dark, 0.2), mix(P.rust, P.sand, 0.3), mix(P.sand, P.brick, 0.25)];
const TRIM = [P.white, P.cream, P.green, P.navy, P.white, '#7a2f2a'];
const ASPHALT = '#67645f', SOIL = '#6e543c', SOIL2 = '#8a6a4a', GRAVEL = '#aaa396', WET = '#9b9a93', POROUS = '#d8d2c2';

// ---- the 3D world ------------------------------------------------------------------
// X across the street (metres, + right), Y up, Z away from the camera. Eye 2 m up on the corner sidewalk.
const VX = 200, HY = 84, EYE = 4.5, K = 332, RH = 4.3, SW = 3.2, XF = 11.5, ZC = 8.45;

export const bases = {
  'street-trench-works': {
    label: 'Residential street torn up for flood-proofing: trench, gravel, porous concrete, machines',
    draw(c) {
      const o = c.opts, r = c.r;
      const FL = o.flip ? -1 : 1;
      const stage = ['digging', 'gravel', 'pouring', 'mixed'].includes(o.stage) ? o.stage : 'mixed';
      const season = ['fall', 'winter', 'spring', 'summer'].includes(o.season) ? o.season : 'fall';
      const snow = c.wx === 'snow', wet = c.wx === 'rain';
      const bare = snow || season === 'winter';
      const leaves = bare ? 0 : Math.max(0, Math.min(1, o.leaves ?? (season === 'fall' ? 0.3 : 1)));
      const busy = Math.max(0, Math.min(1, o.busy ?? 0.85)) * (c.t === 'late' ? 0.55 : 1);
      const amb = o.ambient !== false;
      const lit = after(c);
      const contractor = String(o.contractor || 'KESTREL SITEWORK CO.').toUpperCase();

      // projection; FL mirrors the street (text stays readable)
      const pj = (X, Y, Z) => [f(VX + FL * X * K / Z), f(HY + (EYE - Y) * K / Z)];
      const ppx = Z => K / Z;                  // pixels per metre at depth Z
      const sAt = Z => 1.75 * K / Z / 100;     // figure scale (adult 100 = 1.75 m)
      const q = (pts, fill, op = {}) => poly(pts.map(p => pj(...p)), fill, op);
      const yOf = Z => HY + EYE * K / Z;
      // a box, faces seen from the eye; cols: [front (near Z), side, top/bottom]
      const box = (x0, x1, y0, y1, z0, z1, cols, op = {}) => {
        const [cf, cs, ct] = Array.isArray(cols) ? cols : [cols, mix(cols, INK, 0.18), mix(cols, P.white, 0.18)];
        let s = '';
        if (x1 < 0) s += q([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], cs, op);
        if (x0 > 0) s += q([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], cs, op);
        if (y1 < EYE) s += q([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], ct, op);
        if (y0 > EYE) s += q([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], ct, op);
        return s + q([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], cf, op);
      };
      const items = [];                          // [z, svg] uprights, painted far to near
      const put = (z, s) => { if (s) items.push([z, s]); };

      // ---- layout by stage: trench sections [kind, z0, z1] near to far ----
      const TA = -1.1, TB = 1.5;                 // the trench strip across X
      const Z0 = 10.2;
      const SEC = {
        mixed: [['porous', Z0, 14.4], ['pour', 14.4, 17.4], ['gravel', 17.4, 23], ['open', 23, 28.4]],
        pouring: [['porous', Z0, 12], ['pour', 12, 16.4], ['gravel', 16.4, 24], ['porous', 24, 33]],
        gravel: [['gravel', Z0, 17], ['open', 17, 27.4]],
        digging: [['open', Z0 + 0.4, 27.4]],
      }[stage];
      const ZEX = 29;                          // where the excavator sits (end of the dug trench)
      const zMarkEnd = stage === 'pouring' ? 30 : 62;

      // ---- sky and the far end of the block ----
      let back = sky(c, 0, 0, 400, HY + 4, { skyline: false });
      // far houses and trees at the end of the block, and a taller apartment house beyond
      {
        const zf = 96;
        back += rect(VX - 46 * FL - 15, HY - 26, 30, 28, mix(P.sand, P.slate, c.dark ? 0.7 : 0.4), { sw: 0.8 });
        for (let i = 0; i < 6; i++) if (c.dark && r.chance(0.5)) back += shine(c, rect(VX - 46 * FL - 11 + (i % 3) * 8, HY - 22 + Math.floor(i / 3) * 9, 3, 4, P.glow, { sw: 0 }));
        for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) {
          const z = zf + k * 9, x = VX + sd * 12 * K / z, w = 6 * K / z, h = 7 * K / z;
          back += rect(f(x - (sd < 0 ? w : 0)), f(HY + 2 * K / z - h), f(w), f(h), mix(r.pick(FRAME), P.slate, c.dark ? 0.6 : 0.25), { sw: 0.6 });
        }
        back += rect(VX - 60, HY - 3, 120, 4, mix(P.green, P.slate, 0.5), { sw: 0, op: 0.6 });
        for (let i = 0; i < 9; i++) back += circle(VX - 64 + i * 16 + r.range(-3, 3), HY - 4 + r.range(-2, 2), r.range(4, 7), bare ? mix(P.woodDark, P.gray, 0.5) : mix(leaves > 0.5 ? P.green : P.mustard, P.slate, 0.45), { sw: 0.6, op: 0.85 });
      }

      // ---- the ground: lawns, sidewalks, road ----
      const ZN = 4.1, ZF = 110;
      const lawn = snow ? '#eef1f1' : bare ? mix(P.olive, P.sand, 0.5) : season === 'fall' ? mix(P.green, P.olive, 0.55) : mix(P.green, P.sage, 0.3);
      back += rect(0, HY, 400, 300 - HY, lawn, { sw: 0 });
      const walk = snow ? '#e6eaea' : mix(P.concrete, P.white, 0.2);
      for (const sd of [-1, 1]) {
        back += q([[sd * RH, 0, ZN], [sd * (RH + SW), 0, ZN], [sd * (RH + SW), 0, ZF], [sd * RH, 0, ZF]], walk, { sw: 0.9 });
        for (let z = 8; z < 90; z += 1.6) back += line(...pj(sd * (RH + 0.2), 0, z), ...pj(sd * (RH + SW), 0, z), { sw: 0.5, op: 0.3 });
        // the curb face (the side toward the road)
        back += q([[sd * RH, 0, ZN], [sd * RH, 0.15, ZN], [sd * RH, 0.15, ZF], [sd * RH, 0, ZF]], mix(P.gray, P.white, 0.2), { sw: 0.7 });
        // driveway aprons and leaf litter on the lawn
        if (!snow && leaves < 1) for (let i = 0; i < 70 * (1 - leaves * 0.5); i++) {
          const z = r.range(8, 70), x = sd * r.range(RH + 0.3, XF + 2);
          const [px, py] = pj(x, 0, z), k = ppx(z) * 0.09;
          back += ellipse(px, py, f(Math.max(0.8, k * 1.8)), f(Math.max(0.5, k)), r.pick([P.mustard, P.yellow, P.orange, P.rust, P.mustard]), { sw: 0, op: 0.9 });
        }
      }
      const road = wet ? mix(ASPHALT, P.slate, 0.25) : ASPHALT;
      back += q([[-RH, 0, ZN], [RH, 0, ZN], [RH, 0, ZF], [-RH, 0, ZF]], road, { sw: 0 });
      back += c.clip(q([[-RH, 0, ZN], [RH, 0, ZN], [RH, 0, ZF], [-RH, 0, ZF]], '#fff', { sw: 0 }), shade(0, HY, 400, 190, 'dots', 0.25));
      // old patches and cracks in the asphalt
      for (const [x0, x1, z0, z1] of [[-3.6, -2.4, 30, 34], [2.2, 3.4, 40, 46], [-2.8, -1.6, 50, 53]]) back += q([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], mix(ASPHALT, INK, 0.2), { sw: 0.5 });
      // the cross street at the far end
      back += q([[-40, 0, 92], [40, 0, 92], [40, 0, 100], [-40, 0, 100]], road, { sw: 0.5 });
      // crosswalk at the near end
      for (let x = -3.9; x < 3.9; x += 1.1) back += q([[x, 0, 7.7], [x + 0.55, 0, 7.7], [x + 0.55, 0, 9.1], [x, 0, 9.1]], snow ? '#f4f6f6' : P.white, { sw: 0, op: 0.85 });
      // snow banked at the curbs, rain sheen on the road
      if (snow) for (const sd of [-1, 1]) back += q([[sd * RH, 0, ZN], [sd * (RH - 0.7), 0, ZN], [sd * (RH - 0.4), 0, ZF], [sd * RH, 0, ZF]], '#f4f6f6', { sw: 0 });
      if (wet) for (let i = 0; i < 12; i++) { const z = r.range(7, 40), x = r.range(-4, 4); back += q([[x, 0, z], [x + r.range(0.6, 1.6), 0, z], [x + 1.2, 0, z + r.range(0.3, 1)], [x + 0.2, 0, z + 0.6]], '#c9d4d8', { sw: 0, op: 0.45 }); }

      // ---- the trench, section by section ----
      const open = (z0, z1, D = 1.6) => {
        const hole = q([[TA, 0, z0], [TB, 0, z0], [TB, 0, z1], [TA, 0, z1]], '#fff', { sw: 0 });
        let s = q([[TA, -D, z0], [TB, -D, z0], [TB, -D, z1], [TA, -D, z1]], mix(SOIL, INK, 0.3), { sw: 0 });
        s += q([[TA, 0, z0], [TA, 0, z1], [TA, -D, z1], [TA, -D, z0]], mix(SOIL, INK, 0.12), { sw: 0.8 });
        s += q([[TB, 0, z0], [TB, 0, z1], [TB, -D, z1], [TB, -D, z0]], SOIL2, { sw: 0.8 });
        for (const k of [0.25, 0.55, 0.8]) for (const x of [TA, TB]) s += line(...pj(x, -D * k, z0), ...pj(x, -D * k, z1), { sw: 0.6, op: 0.4 });
        // asphalt and base course in section at the lip
        for (const x of [TA, TB]) s += q([[x, 0, z0], [x, 0, z1], [x, -0.25, z1], [x, -0.25, z0]], mix(ASPHALT, INK, 0.2), { sw: 0.5 });
        s += q([[TA, 0, z1], [TB, 0, z1], [TB, -D, z1], [TA, -D, z1]], mix(SOIL, P.wood, 0.3), { sw: 0.9 });
        s += q([[TA, 0, z1], [TB, 0, z1], [TB, -0.25, z1], [TA, -0.25, z1]], mix(ASPHALT, INK, 0.2), { sw: 0.6 });
        // the new perforated pipe along the bottom, a gas line crossing on a strap
        const pc = (TA + TB) / 2 - 0.2;
        s += q([[pc - 0.28, -D + 0.05, z0], [pc - 0.28, -D + 0.05, z1], [pc - 0.28, -D + 0.6, z1], [pc - 0.28, -D + 0.6, z0]], '#3a3836', { sw: 0.8 });
        s += q([[pc - 0.28, -D + 0.6, z0], [pc + 0.28, -D + 0.6, z0], [pc + 0.28, -D + 0.6, z1], [pc - 0.28, -D + 0.6, z1]], '#4a4744', { sw: 0.8 });
        for (let z = z0 + 0.4; z < z1; z += 0.5) s += line(...pj(pc - 0.28, -D + 0.6, z), ...pj(pc + 0.28, -D + 0.6, z), { sw: 0.5, op: 0.5 });
        if (wet) s += q([[TA, -D + 0.02, z0], [TB, -D + 0.02, z0], [TB, -D + 0.02, z1], [TA, -D + 0.02, z1]], '#8fa4ac', { sw: 0, op: 0.7 });
        const zg = z0 + (z1 - z0) * 0.55;
        s += capsule([pj(TA, -0.7, zg), pj(TB, -0.7, zg)], f(Math.max(1.4, 0.16 * ppx(zg))), P.yellow) + line(...pj(TA + 0.6, -0.1, zg), ...pj(TA + 0.6, -0.7, zg), { sw: 0.8 });
        // trench box shoring: steel side panels with spreader bars
        for (let z = z0 + 0.4; z < z1 - 1; z += 3.4) {
          const za = z, zb = Math.min(z + 2.8, z1 - 0.2);
          for (const x of [TA + 0.05, TB - 0.05]) {
            s += q([[x, -0.15, za], [x, -0.15, zb], [x, -D + 0.3, zb], [x, -D + 0.3, za]], mix(P.blue, P.slate, 0.5), { sw: 0.8 });
            for (let zz = za + 0.6; zz < zb; zz += 0.7) s += line(...pj(x, -0.15, zz), ...pj(x, -D + 0.3, zz), { sw: 0.5, op: 0.5 });
          }
          for (const y of [-0.45, -1.05]) s += capsule([pj(TA + 0.05, y, za + 0.3), pj(TB - 0.05, y, za + 0.3)], f(Math.max(1, 0.09 * ppx(za))), P.yellow);
        }
        return c.clip(hole, s);
      };
      const lip = (z0, z1, col) => q([[TA, 0, z0], [TB, 0, z0], [TB, 0, z1], [TA, 0, z1]], col, { sw: 0.9 });
      const gravelBed = (z0, z1) => {
        let s = lip(z0, z1, GRAVEL) + c.clip(q([[TA, 0, z0], [TB, 0, z0], [TB, 0, z1], [TA, 0, z1]], '#fff', { sw: 0 }), shade(0, HY, 400, 190, 'dots', 0.55));
        for (let i = 0; i < 40; i++) { const z = r.range(z0, z1), [px, py] = pj(r.range(TA, TB), 0, z), k = ppx(z) * 0.05; s += ellipse(px, py, f(Math.max(0.6, k)), f(Math.max(0.4, k * 0.6)), r.pick([mix(GRAVEL, P.white, 0.35), mix(GRAVEL, INK, 0.25), P.gray]), { sw: 0 }); }
        for (const x of [TA + 0.4, TA + 1.1, TB - 0.5]) s += line(...pj(x, 0, z0 + 0.3), ...pj(x + 0.1, 0, z1 - 0.3), { sw: 0.5, op: 0.35 });
        return s;
      };
      const porous = (z0, z1) => {
        let s = lip(z0, z1, snow ? '#eef1f1' : POROUS) + c.clip(q([[TA, 0, z0], [TB, 0, z0], [TB, 0, z1], [TA, 0, z1]], '#fff', { sw: 0 }), shade(0, HY, 400, 190, 'dots', 0.3));
        for (let z = z0 + 1.6; z < z1; z += 1.6) s += line(...pj(TA, 0, z), ...pj(TB, 0, z), { sw: 0.7, op: 0.5 });
        s += line(...pj((TA + TB) / 2, 0, z0), ...pj((TA + TB) / 2, 0, z1), { sw: 0.6, op: 0.4 });
        return s;
      };
      const pour = (z0, z1) => {
        const zp = z0 + (z1 - z0) * 0.55;
        let s = gravelBed(zp, z1) + lip(z0, zp, WET);
        s += c.clip(q([[TA, 0, z0], [TB, 0, z0], [TB, 0, zp], [TA, 0, zp]], '#fff', { sw: 0 }), rep(6, i => line(...pj(TA + 0.2, 0, z0 + 0.3 + i * (zp - z0) / 6), ...pj(TB - 0.2, 0, z0 + 0.2 + i * (zp - z0) / 6), { sw: 0.7, stroke: P.white, op: 0.35 })));
        // wooden forms along both edges
        for (const x of [TA, TB]) s += q([[x, 0, z0], [x, 0.16, z0], [x, 0.16, z1], [x, 0, z1]], P.wood, { sw: 0.7 });
        return s;
      };
      for (const [k, z0, z1] of SEC) back += k === 'open' ? open(z0, z1) : k === 'gravel' ? gravelBed(z0, z1) : k === 'pour' ? pour(z0, z1) : porous(z0, z1);
      // sawcut and paint marks where the trench will run next; utility mark-outs
      const zEnd = SEC.at(-1)[2];
      for (const x of [TA, TB]) back += line(...pj(x, 0, zEnd + 0.5), ...pj(x, 0, zMarkEnd), { sw: 0.8, stroke: P.white, op: 0.75, dash: '3 2' });
      for (const [x, z, col] of [[-2.2, 33, P.yellow], [2.4, 37, P.red], [-1.8, 45, P.blue], [2.8, 52, P.orange]]) back += line(...pj(x, 0, z), ...pj(x + 0.9, 0, z), { sw: 1.2, stroke: col }) + line(...pj(x + 0.9, 0, z), ...pj(x + 0.7, 0, z - 0.6), { sw: 1.2, stroke: col }) + line(...pj(x + 0.9, 0, z), ...pj(x + 0.7, 0, z + 0.6), { sw: 1.2, stroke: col });
      // steel road plates bridging the open trench (a driveway crossing)
      const plate = (z, w = 2.4) => q([[TA - 0.5, 0.03, z], [TB + 0.5, 0.03, z], [TB + 0.5, 0.03, z + w], [TA - 0.5, 0.03, z + w]], mix(P.steel, P.dark, 0.35), { sw: 0.9 })
        + c.clip(q([[TA - 0.5, 0.03, z], [TB + 0.5, 0.03, z], [TB + 0.5, 0.03, z + w], [TA - 0.5, 0.03, z + w]], '#fff', { sw: 0 }), shade(0, HY, 400, 190, 'cross', 0.5))
        + q([[TA - 0.5, 0, z], [TB + 0.5, 0, z], [TB + 0.5, 0.03, z], [TA - 0.5, 0.03, z]], INK, { sw: 0 });
      const openSec = SEC.find(s => s[0] === 'open');
      if (openSec) back += plate(openSec[1] + (openSec[2] - openSec[1]) * 0.62, 2.2);
      if (stage === 'digging') back += plate(15, 1.8);
      // a spare plate and the leaves in the gutters
      back += q([[-2.25, 0.03, 40], [-1.35, 0.03, 40], [-1.35, 0.03, 42.4], [-2.25, 0.03, 42.4]], mix(P.steel, P.dark, 0.35), { sw: 0.7 });
      if (!snow) for (let i = 0; i < 40; i++) { const sd = r.chance(0.5) ? -1 : 1, z = r.range(7, 60), [px, py] = pj(sd * r.range(RH - 0.6, RH), 0, z), k = ppx(z) * 0.08; back += ellipse(px, py, f(Math.max(0.7, k * 1.6)), f(Math.max(0.4, k)), r.pick([P.mustard, P.orange, P.rust, P.yellow]), { sw: 0 }); }

      // ---- houses on both sides ----
      const lots = { [-1]: [], [1]: [] };
      for (const sd of [-1, 1]) {
        let z = sd < 0 ? 18 : 21.5;
        let i = 0;
        while (z < 92) { const w = r.range(7, 8.6); lots[sd].push([z, z + w, i++]); z += w + r.range(2.4, 4.2); }
      }
      const win3 = (x, ya, yb, za, zb, o2 = {}) => {
        const on = (c.dark && r.chance(0.55)) || (c.dim && r.chance(0.25));
        const pts = [[x, ya, za], [x, ya, zb], [x, yb, zb], [x, yb, za]];
        let s = q(pts, on ? P.glow : o2.glass || '#3d4656', { sw: 0.8 });
        if (on) c.hole(q(pts, '#000', { sw: 0 }));
        else if (r.chance(0.4)) s += q([[x, yb - (yb - ya) * 0.35, za], [x, yb - (yb - ya) * 0.35, zb], [x, yb, zb], [x, yb, za]], r.pick([P.cream, P.white, P.rose]), { sw: 0 });
        s += line(...pj(x, (ya + yb) / 2, za), ...pj(x, (ya + yb) / 2, zb), { sw: 0.5 });
        if (o2.trim) s += q([[x, ya - 0.12, za - 0.1], [x, ya - 0.12, zb + 0.1], [x, ya, zb + 0.1], [x, ya, za - 0.1]], o2.trim, { sw: 0.5 });
        if (o2.shutter) for (const [a, b] of [[za - 0.35, za - 0.05], [zb + 0.05, zb + 0.35]]) s += q([[x, ya, a], [x, ya, b], [x, yb, b], [x, yb, a]], o2.shutter, { sw: 0.5 });
        return s;
      };
      const house = (sd, z0, z1, idx) => {
        const kind = (idx + (sd > 0 ? 1 : 0)) % 3 === 2 ? 'brick' : 'frame', X = sd * XF, D = sd * (XF + 9.5), zm = (z0 + z1) / 2;
        const col = kind === 'brick' ? r.pick(BRICK) : r.pick(FRAME), trim = r.pick(TRIM), roofC = r.pick([mix(P.slate, P.dark, 0.3), '#5a4a44', mix(P.dark, P.brick, 0.25), P.slate]);
        const Hw = kind === 'brick' ? 6 : 6.3, Hr = 9.6, sideC = mix(col, INK, 0.22);
        let s = '';
        // the side wall facing us (with a side-gable end on brick houses)
        const side = kind === 'brick' ? [[X, 0, z0], [D, 0, z0], [D, Hw, z0], [sd * (XF + 4.6), Hr - 0.6, z0], [X, Hw, z0]] : [[X, 0, z0], [D, 0, z0], [D, Hw, z0], [X, Hw, z0]];
        s += q(side, sideC, { sw: 1.1 }) + c.clip(q(side, '#fff', { sw: 0 }), shade(0, 0, 400, 300, kind === 'brick' ? 'brick' : 'hlines', 0.35));
        for (const [xa, xb, ya, yb] of [[XF + 2, XF + 3.2, 3.6, 5.2], [XF + 5.5, XF + 6.7, 3.6, 5.2], [XF + 3.5, XF + 4.6, 1.2, 2.6]]) {
          const on = (c.dark && r.chance(0.45));
          const pts = [[sd * xa, ya, z0], [sd * xb, ya, z0], [sd * xb, yb, z0], [sd * xa, yb, z0]];
          s += q(pts, on ? P.glow : '#3d4656', { sw: 0.7 });
          if (on) c.hole(q(pts, '#000', { sw: 0 }));
        }
        // the facade
        const fac = kind === 'brick' ? [[X, 0, z0], [X, 0, z1], [X, Hw, z1], [X, Hw, z0]] : [[X, 0, z0], [X, 0, z1], [X, Hw, z1], [X, Hr, zm], [X, Hw, z0]];
        s += q(fac, col, { sw: 1.2 }) + c.clip(q(fac, '#fff', { sw: 0 }), shade(0, 0, 400, 300, kind === 'brick' ? 'brick' : 'hlines', kind === 'brick' ? 0.4 : 0.3));
        const wz = [z0 + 0.9, zm - 0.7, z1 - 2.1];
        for (const za of wz) s += win3(X, 3.6, 5.3, za, za + 1.2, { trim: P.white, shutter: kind === 'frame' && r.chance(0.6) ? mix(trim, INK, 0.1) : null });
        if (kind === 'frame') s += win3(X, 7, 8.2, zm - 0.5, zm + 0.5, { trim: P.white });
        // ground floor: a window and the door
        const dz = r.chance(0.5) ? z0 + 1.2 : z1 - 2.3;
        s += q([[X, 0.6, dz], [X, 0.6, dz + 1.1], [X, 2.8, dz + 1.1], [X, 2.8, dz]], r.pick([P.red, P.navy, P.green, '#5b3a29', P.white]), { sw: 0.9 });
        s += win3(X, 1.1, 2.6, dz > zm ? z0 + 1.4 : z1 - 2.6, (dz > zm ? z0 + 1.4 : z1 - 2.6) + 1.3, { trim: P.white });
        // roof
        if (kind === 'brick') {
          s += q([[X - sd * 0.4, Hw - 0.1, z0 - 0.3], [X - sd * 0.4, Hw - 0.1, z1 + 0.3], [sd * (XF + 4.6), Hr - 0.6, z1 + 0.3], [sd * (XF + 4.6), Hr - 0.6, z0 - 0.3]], roofC, { sw: 1.2 });
          s += c.clip(q([[X - sd * 0.4, Hw - 0.1, z0 - 0.3], [X - sd * 0.4, Hw - 0.1, z1 + 0.3], [sd * (XF + 4.6), Hr - 0.6, z1 + 0.3], [sd * (XF + 4.6), Hr - 0.6, z0 - 0.3]], '#fff', { sw: 0 }), shade(0, 0, 400, 300, 'hlines', 0.4));
          if (snow) s += q([[X - sd * 0.2, Hw + 0.4, z0 - 0.3], [X - sd * 0.2, Hw + 0.4, z1 + 0.3], [sd * (XF + 4.6), Hr - 0.5, z1 + 0.3], [sd * (XF + 4.6), Hr - 0.5, z0 - 0.3]], '#f4f6f6', { sw: 0.6 });
          // a dormer and a chimney
          s += box(sd < 0 ? -(XF + 3.2) : XF + 2.2, sd < 0 ? -(XF + 2.2) : XF + 3.2, Hw + 1, Hw + 2.4, zm - 0.8, zm + 0.8, [col, sideC, roofC]);
          // stoop and awning over the door
          s += box(sd < 0 ? X + 0.01 : X - 1.6, sd < 0 ? X + 1.6 : X - 0.01, 0, 0.6, dz - 0.3, dz + 1.4, [mix(P.concrete, P.white, 0.1), P.gray, P.concrete]);
          s += q([[X, 3.1, dz - 0.3], [X, 3.1, dz + 1.4], [X - sd * 0.9, 2.8, dz + 1.4], [X - sd * 0.9, 2.8, dz - 0.3]], r.pick([P.green, P.red, P.navy, mix(P.mustard, P.dark, 0.2)]), { sw: 0.8 });
        } else {
          const roof = [[X - sd * 0.3, Hw - 0.1, z0 - 0.4], [X - sd * 0.3, Hr + 0.2, zm], [D, Hr + 0.2, zm], [D, Hw - 0.1, z0 - 0.4]];
          s += q(roof, roofC, { sw: 1.2 }) + c.clip(q(roof, '#fff', { sw: 0 }), shade(0, 0, 400, 300, 'hlines', 0.4));
          if (snow) s += q([[X - sd * 0.3, Hw + 0.6, z0 + 0.4], [X - sd * 0.3, Hr + 0.25, zm], [D, Hr + 0.25, zm], [D, Hw + 0.6, z0 + 0.4]], '#f4f6f6', { sw: 0.6 });
          // the gable trim
          s += capsule([pj(X - sd * 0.3, Hw - 0.1, z0 - 0.4), pj(X - sd * 0.3, Hr + 0.2, zm), pj(X - sd * 0.3, Hw - 0.1, z1 + 0.4)], f(Math.max(1, 0.18 * ppx(zm))), trim);
          // the porch: floor, posts, rail, roof (we see its underside)
          const pa = z0 + 0.3, pb = z1 - 0.3, PX = X - sd * 2.4;
          s += box(sd < 0 ? X : PX, sd < 0 ? PX : X, 0, 0.7, pa, pb, [mix(trim, INK, 0.1), mix(trim, INK, 0.25), mix(P.wood, P.white, 0.2)]);
          for (let z = pa; z <= pb + 0.01; z += (pb - pa) / 4) s += capsule([pj(PX, 0.7, z), pj(PX, 3, z)], f(Math.max(0.8, 0.14 * ppx(z))), trim);
          s += line(...pj(PX, 1.5, pa), ...pj(PX, 1.5, pb), { sw: 0.9 });
          s += box(sd < 0 ? X : PX - sd * 0.2, sd < 0 ? PX - sd * 0.2 : X, 3, 3.35, pa - 0.2, pb + 0.2, [trim, mix(trim, INK, 0.2), mix(trim, INK, 0.12)]);
          s += q([[PX - sd * 0.2, 3.35, pa - 0.2], [PX - sd * 0.2, 3.35, pb + 0.2], [X, 3.9, pb + 0.2], [X, 3.9, pa - 0.2]], roofC, { sw: 0.9 });
          if (lit && r.chance(0.6)) { const [lx, ly] = pj(X - sd * 0.3, 2.9, dz + 0.5); s += shine(c, circle(lx, ly, f(Math.max(1, 0.12 * ppx(dz))), P.glow, { sw: 0.5 })); pool(c, lx, ly + 4, f(0.9 * ppx(dz)), f(0.6 * ppx(dz)), P.glow, 0.3); }
          // porch steps out to the walk
          s += box(sd < 0 ? PX : PX - sd * 0.9, sd < 0 ? PX - sd * 0.9 : PX, 0, 0.35, zm - 0.6, zm + 0.6, [P.concrete, P.gray, mix(P.concrete, P.white, 0.2)]);
        }
        // hedges, a low fence along the walk, the front path
        const fx = sd * (RH + SW + 0.05);
        s += q([[fx, 0, z0 - 1.2], [fx, 0.9, z0 - 1.2], [fx, 0.9, z1 + 1.2], [fx, 0, z1 + 1.2]], 'none', { sw: 0 });
        s += q([[fx, 0, z0 - 1.2], [fx, 0.9, z0 - 1.2], [fx, 0.9, z1 + 1.2], [fx, 0, z1 + 1.2]], pat('cross'), { sw: 0, op: 0.7 }) + line(...pj(fx, 0.9, z0 - 1.2), ...pj(fx, 0.9, z1 + 1.2), { sw: 0.8, stroke: P.steel });
        if (r.chance(0.7)) s += q([[sd * (XF - 0.4), 0, z0 + 0.2], [sd * (XF - 0.4), 1, z0 + 0.4], [sd * (XF - 0.4), 1, z1 - 0.4], [sd * (XF - 0.4), 0, z1 - 0.2]], snow ? '#e8eeee' : bare ? mix(P.olive, P.dark, 0.3) : mix(P.green, P.dark, 0.25), { sw: 0.8 });
        // bins at the curb side of the lawn, a flag on a porch
        if (r.chance(0.35)) s += box(sd < 0 ? -(RH + SW - 0.7) : RH + SW - 1.3, sd < 0 ? -(RH + SW - 1.3) : RH + SW - 0.7, 0, 1.1, z0 - 0.8, z0 - 0.2, [r.pick([P.blue, P.dark, P.green]), mix(P.dark, INK, 0.2), P.dark]);
        if (kind === 'frame' && r.chance(0.3)) { const [a1, a2] = [pj(X - sd * 2.4, 2.8, z0 + 0.4), pj(X - sd * 3.4, 3.4, z0 + 0.4)]; s += line(...a1, ...a2, { sw: 0.8 }) + rect(Math.min(a2[0], a2[0] - FL * sd * 0), a2[1], f(0.9 * ppx(z0)), f(0.55 * ppx(z0)), r.pick([P.white, P.sky, P.orange]), { sw: 0.6 }); }
        return s;
      };
      for (const sd of [-1, 1]) for (const [z0, z1, i] of lots[sd]) put(z0 + 0.01, house(sd, z0, z1, i));

      // ---- street trees, lamps, hydrant ----
      const tree = (X, Z, h = 9) => {
        const k = ppx(Z), [bx, by] = pj(X, 0, Z), rr = rng2(r);
        let s = q([[X - 0.7, 0.02, Z - 0.7], [X + 0.7, 0.02, Z - 0.7], [X + 0.7, 0.02, Z + 0.7], [X - 0.7, 0.02, Z + 0.7]], snow ? '#e8eeee' : '#6b5a48', { sw: 0.6 });
        const trunkTop = pj(X, h * 0.38, Z), lean = FL * (X < 0 ? 1 : -1) * 0.4 * k;
        s += capsule([[bx, by], [trunkTop[0] + lean * 0.2, trunkTop[1]]], f(Math.max(1.2, 0.26 * k)), mix(P.woodDark, P.gray, 0.3));
        // branches: three orders of forks
        const tips = [];
        const fork = (x, y, a, len, w, d) => {
          const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
          s += capsule([[f(x), f(y)], [f(x2), f(y2)]], f(Math.max(0.5, w)), mix(P.woodDark, P.gray, 0.3));
          if (d > 0) for (const da of [-0.45, 0.4]) fork(x2, y2, a + da + rr.range(-0.15, 0.15), len * 0.68, w * 0.6, d - 1);
          else tips.push([x2, y2]);
        };
        for (const a of [-2.2, -1.65, -1.05]) fork(trunkTop[0] + lean * 0.2, trunkTop[1], a + rr.range(-0.1, 0.1), h * 0.22 * k, 0.15 * k, 2);
        const leafC = season === 'summer' || season === 'spring' ? [P.green, mix(P.green, P.sage, 0.4), mix(P.green, P.olive, 0.3)] : [P.yellow, P.mustard, mix(P.yellow, P.white, 0.2), P.yellow, mix(P.orange, P.yellow, 0.4)];
        for (const [tx, ty] of tips) {
          if (snow) s += ellipse(f(tx), f(ty), f(0.35 * k), f(0.12 * k), '#ffffff', { sw: 0 });
          const n = Math.round(leaves * (season === 'fall' ? 7 : 9) * rr.range(0.4, 1.3)), big = season === 'fall' ? 1 : 2.2;
          for (let j = 0; j < n * 1.6; j++) s += ellipse(f(tx + rr.range(-0.9, 0.9) * k), f(ty + rr.range(-0.7, 0.9) * k), f(Math.max(0.6, rr.range(0.08, 0.15) * big * k)), f(Math.max(0.45, rr.range(0.06, 0.11) * big * k)), rr.pick(leafC), { sw: k > 25 ? 0.5 : 0.3 });
        }
        return s;
      };
      const lamp = (X, Z) => {
        const k = ppx(Z), dir = X < 0 ? 1 : -1, H = 8.2;
        let s = capsule([pj(X, 0, Z), pj(X, H, Z)], f(Math.max(1, 0.18 * k)), P.slate) + capsule([pj(X, H, Z), pj(X + dir * 0.8, H + 0.4, Z), pj(X + dir * 1.8, H + 0.3, Z)], f(Math.max(0.8, 0.1 * k)), P.slate);
        const [hx, hy] = pj(X + dir * 1.9, H + 0.25, Z);
        s += ellipse(hx, hy, f(0.45 * k), f(0.16 * k), P.slate, { sw: 0.7 });
        if (lit) { s += shine(c, ellipse(hx, f(hy + 0.08 * k), f(0.32 * k), f(0.08 * k), P.glow, { sw: 0 })); pool(c, hx, f(yOf(Z)), f(2.6 * k), f(0.8 * k), P.glow, 0.16); pool(c, hx, hy, f(0.8 * k), f(0.6 * k), P.glow, 0.4); }
        return s;
      };
      for (const sd of [-1, 1]) {
        for (let z = sd < 0 ? 16 : 18.5; z < 88; z += r.range(8.5, 10.5)) put(z, tree(sd * (RH + 0.75), z, r.range(8.5, 10.5)));
        for (let z = sd < 0 ? 26 : 34; z < 88; z += 30) put(z + 0.2, lamp(sd * (RH + 0.35), z));
      }
      if (has('fire-hydrant')) put(24, prop('fire-hydrant', ...pj(-(RH + 0.5), 0, 24), sAt(24) * 1.6));

      // ---- parked cars (rear views), pushed to the left curb ----
      const carRear = (x0, Z, col) => {
        const x1 = x0 + 1.8, k = ppx(Z), glass = lit ? mix(P.navy, P.slate, 0.4) : '#9bb3bc', dk = mix(col, INK, 0.25);
        let s = ellipse(...pj((x0 + x1) / 2, 0, Z + 2.2), f(1.1 * k * 0.6), f(0.2 * k), INK, { sw: 0, op: 0.2 });
        s += box(x0, x1, 0.25, 0.95, Z, Z + 4.4, [col, dk, mix(col, P.white, 0.15)]);
        s += box(x0 + 0.12, x1 - 0.12, 0.95, 1.45, Z + 1.1, Z + 3.3, [col, dk, mix(col, P.white, 0.15)]);
        s += q([[x0 + 0.2, 1, Z + 1.1], [x1 - 0.2, 1, Z + 1.1], [x1 - 0.25, 1.4, Z + 1.1], [x0 + 0.25, 1.4, Z + 1.1]], glass, { sw: 0.7 });
        if (x1 < 0) s += q([[x1 - 0.12, 1, Z + 1.4], [x1 - 0.12, 1, Z + 3.1], [x1 - 0.12, 1.38, Z + 3], [x1 - 0.12, 1.38, Z + 1.5]], glass, { sw: 0.6 });
        for (const x of [x0 + 0.1, x1 - 0.45]) s += q([[x, 0.62, Z], [x + 0.35, 0.62, Z], [x + 0.35, 0.8, Z], [x, 0.8, Z]], P.red, { sw: 0.5 });
        s += q([[x0 + 0.65, 0.42, Z], [x1 - 0.65, 0.42, Z], [x1 - 0.65, 0.6, Z], [x0 + 0.65, 0.6, Z]], P.white, { sw: 0.5 });
        for (const x of [x0 + 0.05, x1 - 0.3]) s += q([[x, 0, Z + 0.3], [x + 0.25, 0, Z + 0.3], [x + 0.25, 0.35, Z + 0.3], [x, 0.35, Z + 0.3]], '#2b2a28', { sw: 0.5 });
        if (x1 < 0) for (const z of [Z + 0.8, Z + 3.6]) s += q([[x1, 0, z - 0.35], [x1, 0, z + 0.35], [x1, 0.6, z + 0.35], [x1, 0.6, z - 0.35]], '#2b2a28', { sw: 0.5 });
        if (snow) s += q([[x0 + 0.12, 1.47, Z + 1.1], [x1 - 0.12, 1.47, Z + 1.1], [x1 - 0.12, 1.47, Z + 3.3], [x0 + 0.12, 1.47, Z + 3.3]], '#ffffff', { sw: 0.5 });
        if (c.wx === 'rain' || snow) s += '';
        return s;
      };
      const carZs = stage === 'digging' ? [13.6, 28.5, 36, 42, 48, 56, 66] : [18, 38, 44, 50.5, 57, 66];
      for (const z of carZs) put(z, carRear(-4.15, z, r.pick(CARS)));
      // a car parked on the right, far up the block, beyond the works
      put(70, carRear(2.4, 70, r.pick(CARS)));

      // ---- cones, drums, tape, barricades, signs ----
      const cone = (X, Z, k = 1.5) => has('traffic-cone') ? prop('traffic-cone', ...pj(X, 0, Z), sAt(Z) * k) : poly([pj(X - 0.18, 0, Z), pj(X + 0.18, 0, Z), pj(X, 0.7, Z)], P.orange, { sw: 0.8 });
      const drum = (X, Z) => {
        let s = has('construction-barrel') ? prop('construction-barrel', ...pj(X, 0, Z), sAt(Z) * 1.05) : rect(...pj(X - 0.3, 1, Z), f(0.6 * ppx(Z)), f(ppx(Z)), P.orange, { sw: 0.8 });
        if (lit) { const [lx, ly] = pj(X, 1.02, Z); c.lit(circle(lx, ly, f(Math.max(1, 0.06 * ppx(Z))), P.yellow, { sw: 0.4 })); pool(c, lx, ly, f(0.18 * ppx(Z)), f(0.18 * ppx(Z)), P.orange, 0.35); }
        return s;
      };
      const tape = (pts) => {
        let s = '';
        for (let i = 0; i < pts.length - 1; i++) {
          const [a, b] = [pj(...pts[i]), pj(...pts[i + 1])], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + Math.abs(b[0] - a[0]) * 0.06;
          s += path(`M${a[0]} ${a[1]}Q${f(mx)} ${f(my)} ${b[0]} ${b[1]}`, 'none', { sw: 1.8, stroke: P.yellow }) + path(`M${a[0]} ${a[1]}Q${f(mx)} ${f(my)} ${b[0]} ${b[1]}`, 'none', { sw: 1.1, stroke: INK, dash: '2 3', op: 0.8 });
        }
        return s;
      };
      // rows and rows of cones down both edges of the works
      const zc = [];
      for (let z = 10.6; z < zMarkEnd + 4; z += z < 24 ? 2.2 : 3.4) zc.push(z);
      for (const z of zc) { put(z, cone(TA - 0.4, z)); put(z + 0.001, cone(TB + 0.45, z)); }
      for (const z of zc.filter((z, i) => i % 2 === 0 && z < 23)) put(z + 0.002, cone(RH - 0.45, z + 1));
      // drums along the left lane, a row of jersey barriers on the right
      for (const z of stage === 'digging' ? [11.8, 31, 40, 52] : [11.8, 18.8, 38, 46, 60]) put(z, drum(-2.15, z));
      for (const z of [24, 29, 34, 39, 45]) put(z, has('jersey-barrier') ? prop('jersey-barrier', ...pj(3.7, 0, z), sAt(z) * 1.3) : '');
      // caution tape between the first cones on each side
      put(10.61, tape(zc.slice(0, 5).map(z => [TA - 0.4, 0.62, z])));
      put(10.62, tape(zc.slice(0, 5).map(z => [TB + 0.45, 0.62, z])));
      // the road-closed line at the corner: cones across, a barricade each side, signs
      const ZB = 9.6;
      const barricade = (x0, x1, Z, sign) => {
        const k = ppx(Z);
        let s = '';
        for (const x of [x0 + 0.2, x1 - 0.2]) s += capsule([pj(x, 0, Z), pj(x, 1.5, Z)], f(0.07 * k), P.white) + line(...pj(x - 0.25, 0, Z), ...pj(x + 0.25, 0, Z), { sw: 1.2 });
        for (const y of [0.5, 0.95, 1.4]) {
          const pts = [[x0, y, Z], [x1, y, Z], [x1, y + 0.22, Z], [x0, y + 0.22, Z]];
          s += q(pts, P.white, { sw: 0.9 }) + c.clip(q(pts, '#fff', { sw: 0 }), rep(Math.ceil((x1 - x0) / 0.3) + 2, i => { const xa = x0 + i * 0.3 - 0.3; return q([[xa, y, Z], [xa + 0.15, y, Z], [xa + 0.37, y + 0.22, Z], [xa + 0.22, y + 0.22, Z]], P.orange, { sw: 0 }); }));
        }
        if (sign) {
          const [sx, sy] = pj((x0 + x1) / 2, 2.3, Z), w = f(1.7 * k), h = f(0.62 * k);
          s += capsule([pj((x0 + x1) / 2, 1.62, Z), pj((x0 + x1) / 2, 1.75, Z)], f(0.06 * k), P.steel) + rect(f(sx - w / 2), sy, w, h, P.white, { sw: 1, rx: 1 });
          s += text(sx, f(sy + h * 0.42), sign[0], { size: fit(sign[0], w * 0.9, h * 0.38), weight: 'bold', fill: INK }) + text(sx, f(sy + h * 0.82), sign[1], { size: fit(sign[1], w * 0.9, h * 0.32), weight: 'bold', fill: INK });
        }
        if (lit) { const [lx, ly] = pj(x0 + 0.2, 1.75, Z); c.lit(circle(lx, ly, f(0.08 * k), P.yellow, { sw: 0.6 })); pool(c, lx, ly, f(0.22 * k), f(0.22 * k), P.orange, 0.35); }
        else s += circle(...pj(x0 + 0.2, 1.75, Z), f(0.08 * k), P.orange, { sw: 0.6 });
        return s;
      };
      put(ZB + 0.3, barricade(-4.25, -2.75, ZB + 0.3, ['ROAD CLOSED', 'LOCAL TRAFFIC ONLY']));
      for (const x of [-2.2, -0.8, 0.6, 2.0]) put(ZB, cone(x, ZB, 1.35));
      put(ZB - 0.01, tape([[-2.75, 0.95, ZB + 0.3], [-2.2, 0.6, ZB], [-0.8, 0.6, ZB], [0.6, 0.6, ZB], [2.0, 0.6, ZB]]));
      // ROAD WORK AHEAD diamond, a NO PARKING sign, the contractor's board
      const diamond = (X, Z, l1, l2, h = 2.2, col = P.orange) => {
        const k = ppx(Z), [cx, cy] = pj(X, h, Z), rr2 = f(0.62 * k);
        let s = capsule([pj(X, 0, Z), pj(X, h - 0.6, Z)], f(Math.max(0.8, 0.06 * k)), P.steel) + line(...pj(X - 0.4, 0, Z), ...pj(X + 0.4, 0, Z), { sw: 1 });
        s += poly([[cx, f(cy - rr2)], [f(cx + rr2), cy], [cx, f(cy + rr2)], [f(cx - rr2), cy]], col, { sw: 1.1 }) + poly([[cx, f(cy - rr2 * 0.86)], [f(cx + rr2 * 0.86), cy], [cx, f(cy + rr2 * 0.86)], [f(cx - rr2 * 0.86), cy]], 'none', { sw: 0.6 });
        s += text(cx, f(cy - rr2 * 0.12), l1, { size: f(rr2 * 0.3), weight: 'bold' }) + text(cx, f(cy + rr2 * 0.28), l2, { size: f(rr2 * 0.3), weight: 'bold' });
        return s;
      };
      put(ZB - 0.2, diamond(RH + 0.5, ZB - 0.2, 'ROAD WORK', 'AHEAD', 2.1));
      put(20.5, diamond(RH + 0.5, 20.5, 'ROAD', 'CLOSED', 2.4));
      const noPark = (X, Z) => {
        const k = ppx(Z), [cx, cy] = pj(X, 2.2, Z);
        return capsule([pj(X, 0, Z), pj(X, 2.6, Z)], f(Math.max(0.8, 0.05 * k)), P.steel) + rect(f(cx - 0.25 * k), f(cy - 0.35 * k), f(0.5 * k), f(0.7 * k), P.white, { sw: 0.7 })
          + circle(cx, f(cy - 0.08 * k), f(0.16 * k), 'none', { sw: 1, stroke: P.red }) + line(f(cx - 0.11 * k), f(cy - 0.19 * k), f(cx + 0.11 * k), f(cy + 0.03 * k), { sw: 1, stroke: P.red }) + text(cx, f(cy + 0.24 * k), 'TOW', { size: f(Math.max(3, 0.14 * k)), fill: P.red, weight: 'bold' });
      };
      put(15.5, noPark(RH + 0.4, 15.5));
      put(31, noPark(RH + 0.4, 31));
      {
        const Z = 15, k = ppx(Z), X = -(RH + 1.9), [cx, cy] = pj(X, 2.1, Z), w = f(2.2 * k), h = f(1.2 * k);
        let s = capsule([pj(X - 0.8, 0, Z), pj(X - 0.8, 1.6, Z)], f(0.07 * k), P.steel) + capsule([pj(X + 0.8, 0, Z), pj(X + 0.8, 1.6, Z)], f(0.07 * k), P.steel);
        s += rect(f(cx - w / 2), f(cy - h / 2), w, h, P.white, { sw: 1.1, rx: 1 }) + rect(f(cx - w / 2), f(cy - h / 2), w, f(h * 0.3), P.navy, { sw: 0.8 });
        s += text(cx, f(cy - h * 0.27), 'STORMWATER UPGRADE', { size: fit('STORMWATER UPGRADE', w * 0.9, h * 0.2), fill: P.white, weight: 'bold' });
        s += text(cx, f(cy + h * 0.04), 'POROUS PAVEMENT IN PROGRESS', { size: fit('POROUS PAVEMENT IN PROGRESS', w * 0.9, h * 0.14), weight: 'bold' });
        s += text(cx, f(cy + h * 0.26), contractor, { size: fit(contractor, w * 0.85, h * 0.13), fill: P.blue, weight: 'bold' });
        s += text(cx, f(cy + h * 0.43), 'THANK YOU FOR YOUR PATIENCE', { size: fit('THANK YOU FOR YOUR PATIENCE', w * 0.8, h * 0.1) });
        put(Z, s);
      }

      // ---- machines ----
      const WHEEL = '#2b2a28';
      const tyre = (X, Y, Z, rad, side) => { // a wheel on a side face (X plane): an upright ellipse
        const [cx, cy] = pj(X, Y, Z), k = ppx(Z), sq = Math.min(0.7, Math.abs((pj(X, Y, Z + 1)[0] - cx)) / k + 0.15);
        return ellipse(cx, cy, f(rad * k * sq), f(rad * k), WHEEL, { sw: 0.8 }) + ellipse(cx, cy, f(rad * k * sq * 0.5), f(rad * k * 0.5), P.gray, { sw: 0.6 });
      };
      // the cement mixer, seen from behind, its chute swung over to the pour
      const mixerTruck = (x0, Z) => {
        const x1 = x0 + 2.4, L = 9, cab = o.cab || P.red, k = ppx(Z);
        let s = ellipse(...pj(x0 + 1.2, 0, Z + 3), f(1.6 * ppx(Z + 3)), f(0.35 * ppx(Z + 3)), INK, { sw: 0, op: 0.2 });
        // cab far ahead, chassis, tanks
        s += box(x0 + 0.05, x1 - 0.05, 0.9, 3.2, Z + L - 2.2, Z + L, [mix(cab, INK, 0.1), mix(cab, INK, 0.25), cab]);
        s += box(x0 + 0.2, x1 - 0.2, 0.6, 1.25, Z, Z + L - 2.2, [P.dark, mix(P.dark, INK, 0.2), P.dark]);
        for (const z of [Z + L - 1.2]) s += tyre(x0 + 0.1, 0.5, z, 0.5);
        for (const z of [Z + 0.9, Z + 2.3]) s += tyre(x0 + 0.1, 0.5, z, 0.5);
        s += box(x0 - 0.05, x0 + 0.35, 1.0, 1.7, Z + 4.5, Z + 5.6, [P.steel, mix(P.steel, INK, 0.2), P.steel]);
        // the drum: circles stacked far to near, banded
        const drumC = o.drum || P.white, band = o.stripe || P.orange;
        const N = 15, za = Z + 0.9, zb = Z + 6.6;
        for (let i = N; i >= 0; i--) {
          const t = i / N, z = za + (zb - za) * t, rad = 1.25 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.95)) + 0.15, yc = 3.25 - 0.85 * t;
          const [cx, cy] = pj(x0 + 1.2, yc, z);
          s += circle(cx, cy, f(rad * ppx(z)), i % 4 === 1 || i % 4 === 2 ? band : drumC, { sw: 1 });
        }
        const [ox, oy] = pj(x0 + 1.2, 3.25, za - 0.05);
        s += circle(ox, oy, f(0.42 * ppx(za)), P.dark, { sw: 1 }) + circle(ox, oy, f(0.26 * ppx(za)), mix(WET, INK, 0.2), { sw: 0.6 });
        // rear frame, ladder, hopper, lights
        s += box(x0 + 0.3, x0 + 0.5, 0.6, 3.6, Z + 0.3, Z + 0.5, P.dark) + box(x1 - 0.5, x1 - 0.3, 0.6, 3.6, Z + 0.3, Z + 0.5, P.dark);
        for (let y = 0.9; y < 3.4; y += 0.35) s += line(...pj(x0 + 0.5, y, Z + 0.3), ...pj(x0 + 0.85, y, Z + 0.3), { sw: 0.8 });
        const hop = [[x0 + 0.6, 4.4, Z + 0.4], [x1 - 0.6, 4.4, Z + 0.4], [x1 - 0.95, 3.6, Z + 0.4], [x0 + 0.95, 3.6, Z + 0.4]];
        s += q(hop, P.steel, { sw: 1 }) + line(...pj(x0 + 0.7, 4.3, Z + 0.4), ...pj(x1 - 0.7, 4.3, Z + 0.4), { sw: 0.6, stroke: P.white, op: 0.6 });
        for (const x of [x0 + 0.25, x1 - 0.55]) s += q([[x, 0.8, Z], [x + 0.3, 0.8, Z], [x + 0.3, 1.1, Z], [x, 1.1, Z]], P.red, { sw: 0.5 });
        for (const x of [x0 + 0.1, x1 - 0.65]) s += q([[x, 0, Z + 0.6], [x + 0.55, 0, Z + 0.6], [x + 0.55, 1, Z + 0.6], [x, 1, Z + 0.6]], WHEEL, { sw: 0.7 });
        s += q([[x0, 0.95, Z + 0.1], [x1, 0.95, Z + 0.1], [x1, 1.2, Z + 0.1], [x0, 1.2, Z + 0.1]], mix(P.yellow, P.dark, 0.1), { sw: 0.7 }) + c.clip(q([[x0, 0.95, Z + 0.1], [x1, 0.95, Z + 0.1], [x1, 1.2, Z + 0.1], [x0, 1.2, Z + 0.1]], '#fff', { sw: 0 }), shade(0, 0, 400, 300, 'hatch', 0.9));
        if (lit) for (const x of [x0 + 0.3, x1 - 0.3]) { const [lx, ly] = pj(x, 3.8, Z + 0.4); c.lit(circle(lx, ly, f(0.08 * k), P.orange, { sw: 0.5 })); pool(c, lx, ly, f(0.2 * k), f(0.2 * k), P.orange, 0.35); }
        // the chute: from under the drum, swung left across to the pour, concrete running down
        const cz = Z - 0.5;
        const ch = [pj(x0 + 1.0, 2.7, Z + 0.3), pj(x0 + 0.3, 2.1, cz + 0.3), pj(TB - 0.1, 1.3, cz), pj(TB - 0.45, 1.0, cz - 0.2)];
        s += capsule(ch, f(0.3 * k), mix(P.steel, P.dark, 0.25)) + capsule(ch.slice(1), f(0.12 * k), WET);
        const end = ch.at(-1), [gx, gy] = pj(TB - 0.5, 0, cz - 0.2);
        s += path(`M${f(end[0] - 0.12 * k)} ${end[1]}Q${f(end[0] - 0.2 * k)} ${f((end[1] + gy) / 2)} ${f(gx - 0.3 * k)} ${gy}L${f(gx + 0.4 * k)} ${gy}Q${f(end[0] + 0.1 * k)} ${f((end[1] + gy) / 2)} ${f(end[0] + 0.12 * k)} ${end[1]}Z`, WET, { sw: 0.8 });
        s += ellipse(gx, gy, f(0.7 * k), f(0.12 * k), mix(WET, INK, 0.1), { sw: 0.7 });
        return s;
      };
      // a dump truck from behind; tip 0..1 raises the body and gravel pours out the back
      const dumpTruck = (x0, Z, tip, load = 'gravel') => {
        const x1 = x0 + 2.3, L = 7.4, cab = o.truck || P.orange, body = tip > 0.05 ? mix(P.red, P.rust, 0.4) : mix(P.steel, P.slate, 0.35), lc = load === 'soil' ? SOIL : GRAVEL, k = ppx(Z);
        let s = ellipse(...pj(x0 + 1.15, 0, Z + 3), f(1.5 * ppx(Z + 3)), f(0.3 * ppx(Z + 3)), INK, { sw: 0, op: 0.2 });
        s += box(x0 + 0.05, x1 - 0.05, 0.9, 3.0, Z + L - 2, Z + L, [mix(cab, INK, 0.1), mix(cab, INK, 0.25), cab]);
        s += box(x0 + 0.25, x1 - 0.25, 0.55, 1.15, Z, Z + L - 2, [P.dark, mix(P.dark, INK, 0.2), P.dark]);
        for (const z of [Z + 0.9, Z + 2.2, Z + L - 1.1]) s += tyre(x0 + 0.1, 0.5, z, 0.5);
        const a = tip * 0.5, ca = Math.cos(a), sa = Math.sin(a), bl = 4.8, bh = 1.3;
        const P3 = (x, u, v) => [x, 1.2 + u * sa + v * ca, Z + u * ca - v * sa];      // (across, along, up) in the body -> world
        const face = (pts, fill, op2 = { sw: 1 }) => q(pts.map(p => P3(...p)), fill, op2);
        if (tip > 0.05) s += capsule([pj(x0 + 1.15, 1.1, Z + 2.4), pj(...P3(x0 + 1.15, 2.4, 0))], f(0.16 * k), P.steel);
        // the near side, ribbed, with a light rim along the top
        s += face([[x0, 0, 0], [x0, bl, 0], [x0, bl, bh], [x0, 0, bh]], mix(body, INK, 0.12));
        for (let u = 0.7; u < bl; u += 1) s += capsule([pj(...P3(x0, u, 0.05)), pj(...P3(x0, u, bh - 0.05))], f(Math.max(0.8, 0.07 * k)), mix(body, INK, 0.25));
        s += capsule([pj(...P3(x0, 0, bh)), pj(...P3(x0, bl, bh))], f(Math.max(0.8, 0.08 * k)), mix(body, P.white, 0.3));
        // the open top: the floor of the body, with the load (sliding out when tipped)
        const topQ = [[x0, 0, bh], [x1, 0, bh], [x1, bl, bh], [x0, bl, bh]];
        if (load === 'none') s += face(topQ, mix(body, INK, 0.4), { sw: 0.9 });
        else if (tip < 0.05) s += face(topQ, lc, { sw: 0.9 }) + c.clip(face(topQ, '#fff', { sw: 0 }), shade(0, 0, 400, 300, 'dots', 0.6));
        else {
          const gq = [[x0 + 0.08, 0, bh * 0.35], [x1 - 0.08, 0, bh * 0.35], [x1 - 0.08, bl * 0.6, bh], [x0 + 0.08, bl * 0.6, bh]];
          s += face(topQ, mix(body, INK, 0.45), { sw: 0.9 }) + face(gq, lc, { sw: 0.7 }) + c.clip(face(gq, '#fff', { sw: 0 }), shade(0, 0, 400, 300, 'dots', 0.7));
        }
        // the rear: a closed tailgate, or the open end with the tailgate swung out from its top hinge
        const rearQ = [[x0, 0, 0], [x1, 0, 0], [x1, 0, bh], [x0, 0, bh]];
        if (tip < 0.2) s += face(rearQ, body, { sw: 1.1 }) + line(...pj(...P3(x0 + 0.1, 0, bh * 0.5)), ...pj(...P3(x1 - 0.1, 0, bh * 0.5)), { sw: 0.6, op: 0.5 });
        else {
          s += face(rearQ, load === 'none' ? mix(body, INK, 0.5) : lc, { sw: 1 }) + (load === 'none' ? '' : c.clip(face(rearQ, '#fff', { sw: 0 }), shade(0, 0, 400, 300, 'dots', 0.7)));
          const [hx0, hy0, hz0] = P3(x0, 0, bh), [, , ] = [];
          s += q([[x0 - 0.05, hy0, hz0], [x1 + 0.05, hy0, hz0], [x1 + 0.05, hy0 - bh * 0.95, hz0 - 0.45], [x0 - 0.05, hy0 - bh * 0.95, hz0 - 0.45]], body, { sw: 1.1 });
          s += line(...pj(x0 + 0.1, hy0 - bh * 0.5, hz0 - 0.24), ...pj(x1 - 0.1, hy0 - bh * 0.5, hz0 - 0.24), { sw: 0.6, op: 0.5 });
        }
        s += box(x1 - 0.3, x1 - 0.05, 3.0, 3.1, Z + L - 2.2, Z + L - 1.95, P.orange);
        for (const x of [x0 + 0.25, x1 - 0.55]) s += q([[x, 0.75, Z], [x + 0.3, 0.75, Z], [x + 0.3, 1.0, Z], [x, 1.0, Z]], P.red, { sw: 0.5 });
        for (const x of [x0 + 0.1, x1 - 0.65]) s += q([[x, 0, Z + 0.7], [x + 0.55, 0, Z + 0.7], [x + 0.55, 1, Z + 0.7], [x, 1, Z + 0.7]], WHEEL, { sw: 0.7 });
        if (tip > 0.2 && load !== 'none') {
          const [ax, ay] = pj(...P3(x0 + 1.15, 0, 0.1)), [gx, gy] = pj(x0 + 0.9, 0, Z - 1.1);
          s += path(`M${f(ax - 0.8 * k)} ${ay}Q${f(ax - 0.9 * k)} ${f((ay + gy) / 2)} ${f(gx - 1.4 * k)} ${gy}L${f(gx + 1.5 * k)} ${gy}Q${f(ax + 0.7 * k)} ${f((ay + gy) / 2)} ${f(ax + 0.8 * k)} ${ay}Z`, lc, { sw: 0.9 });
          s += rep(14, i => circle(f(gx + (i / 14 - 0.5) * 2.4 * k), f(gy - ((i * 7) % 5) * 0.1 * k), f(0.05 * k), mix(lc, INK, 0.3), { sw: 0 }));
        }
        return s;
      };
      // the excavator straddling the line of the trench, house swung so the boom reaches out across the street
      const excavator = (xc, Z, dir, bucketX, bucketY = 3.6, load = 'soil') => {
        const col = o.machine || P.yellow, dk = mix(col, INK, 0.25), k = ppx(Z);
        let s = ellipse(...pj(xc, 0, Z + 2), f(1.8 * ppx(Z + 2)), f(0.3 * ppx(Z + 2)), INK, { sw: 0, op: 0.2 });
        for (const x of [xc - 1.3, xc + 0.7]) s += box(x, x + 0.6, 0, 0.85, Z, Z + 4, [WHEEL, mix(P.dark, INK, 0.1), P.dark]) + q([[x + 0.05, 0.1, Z], [x + 0.55, 0.1, Z], [x + 0.55, 0.75, Z], [x + 0.05, 0.75, Z]], 'none', { sw: 0.5, stroke: P.gray });
        s += box(xc - 0.6, xc + 0.6, 0.85, 1.05, Z + 1.4, Z + 2.6, P.dark);
        // house, rotated: its long side faces us
        const hx0 = xc - 1.4, hx1 = xc + 1.6;
        const cw = dir < 0 ? [hx1, hx1 + 0.6] : [hx0 - 0.6, hx0];
        s += box(Math.min(cw[0], cw[1]), Math.max(cw[0], cw[1]), 1.1, 2.2, Z + 0.9, Z + 3.1, [dk, mix(dk, INK, 0.2), dk]);
        s += box(hx0, hx1, 1.05, 2.25, Z + 0.8, Z + 3.2, [col, dk, mix(col, P.white, 0.2)]);
        for (let i = 0; i < 5; i++) s += line(...pj(hx0 + 1.2 + i * 0.25, 1.3, Z + 0.8), ...pj(hx0 + 1.2 + i * 0.25, 2.0, Z + 0.8), { sw: 0.5, op: 0.6 });
        s += capsule([pj(xc + 0.6 * -dir, 2.25, Z + 2), pj(xc + 0.6 * -dir, 2.9, Z + 2)], f(0.1 * k), WHEEL);
        // cab on the boom side
        const cx0 = dir < 0 ? hx0 + 0.05 : hx1 - 1.05;
        s += box(cx0, cx0 + 1, 2.25, 3.25, Z + 0.8, Z + 2, [col, dk, mix(col, P.white, 0.2)]);
        const gl = [[cx0 + 0.1, 2.4, Z + 0.8], [cx0 + 0.9, 2.4, Z + 0.8], [cx0 + 0.9, 3.15, Z + 0.8], [cx0 + 0.1, 3.15, Z + 0.8]];
        s += q(gl, lit ? P.glow : '#a9c3cc', { sw: 0.8 });
        if (lit) c.hole(q(gl, '#000', { sw: 0 }));
        { const [hx, hy] = pj(cx0 + 0.5, 2.7, Z + 0.85); s += circle(hx, hy, f(0.18 * k), '#b07a4f', { sw: 0.5 }) + path(`M${f(hx - 0.2 * k)} ${f(hy - 0.04 * k)}Q${hx} ${f(hy - 0.3 * k)} ${f(hx + 0.2 * k)} ${f(hy - 0.04 * k)}Z`, P.yellow, { sw: 0.4 }); }
        // boom, stick, bucket in the plane Z + 1.4
        const zb = Z + 1.4, piv = [xc + dir * 1.3, 1.7], elbow = [xc + dir * 3.3, 5.6], tipP = [bucketX + dir * 0.3, bucketY + 1.9];
        const B = (p) => pj(p[0], p[1], zb);
        s += capsule([B([xc + dir * 0.6, 1.4]), B([xc + dir * 2.2, 4.0])], f(0.22 * k), P.steel);
        s += capsule([B(piv), B(elbow), B(tipP)], f(0.42 * k), col) + line(...B([piv[0] + dir * 0.2, piv[1] + 0.3]), ...B([elbow[0], elbow[1] - 0.15]), { sw: 0.6, stroke: P.white, op: 0.5 });
        s += capsule([B([elbow[0] - dir * 0.2, elbow[1] + 0.25]), B([tipP[0] - dir * 0.4, tipP[1] + 0.5])], f(0.14 * k), P.steel);
        s += capsule([B(tipP), B([bucketX, bucketY + 0.5])], f(0.3 * k), col);
        const bk = [[bucketX - dir * 0.25, bucketY + 0.75], [bucketX + dir * 0.9, bucketY + 0.55], [bucketX + dir * 0.75, bucketY - 0.3], [bucketX - dir * 0.1, bucketY - 0.25]];
        if (load !== 'none') s += path(`M${B(bk[0]).join(' ')}Q${B([bucketX + dir * 0.35, bucketY + 1.2]).join(' ')} ${B(bk[1]).join(' ')}Z`, load === 'gravel' ? GRAVEL : SOIL, { sw: 0.8 });
        s += poly(bk.map(B), dk, { sw: 1 }) + rep(3, i => { const p = B([bucketX - dir * (0.05 - i * 0.28), bucketY - 0.28]); return poly([p, B([bucketX - dir * (0.0 - i * 0.28) + dir * 0.1, bucketY - 0.5]), B([bucketX - dir * (0.0 - i * 0.28) + dir * 0.2, bucketY - 0.26])], P.steel, { sw: 0.5 }); });
        if (load !== 'none' && r.chance(0.7)) s += rep(4, i => circle(...B([bucketX + dir * (0.1 + i * 0.2), bucketY - 0.7 - i * 0.35]), f(0.07 * k), load === 'gravel' ? GRAVEL : SOIL, { sw: 0.4 }));
        return s;
      };
      // a skid-steer, side on, hauling a bucket of gravel
      const skidSteer = (X, Z, face = 1) => {
        const k = ppx(Z), [x, y] = pj(X, 0, Z), col = o.machine || P.yellow;
        return scaled(x, y, k / 100, () => {
          let t = ellipse(0, -2, 140, 12, INK, { sw: 0, op: 0.2 });
          t += path('M-110 -50L-110 -150Q-110 -168 -90 -168L20 -168Q36 -168 40 -150L50 -60L50 -40L-110 -40Z', col, { sw: 3 });
          t += poly([[-80, -150], [10, -150], [26, -64], [-80, -64]], '#a9c3cc', { sw: 3 }) + shade(-80, -150, 106, 86, 'vlines', 0.6);
          t += path('M-120 -110L-120 -50Q-120 -40 -110 -40L-90 -40L-90 -110Z', mix(col, INK, 0.25), { sw: 3 });
          t += capsule([[-60, -120], [60, -110], [96, -60]], 14, mix(col, INK, 0.15));
          t += path('M80 -100L150 -96L156 -20L90 -18Q78 -40 80 -100Z', P.dark, { sw: 3 }) + path('M86 -96Q110 -130 146 -98Z', GRAVEL, { sw: 2.4 });
          for (const wx of [-70, 20]) t += circle(wx, -34, 34, WHEEL, { sw: 3 }) + circle(wx, -34, 15, P.gray, { sw: 2 });
          t += circle(-30, -110, 14, '#b07a4f', { sw: 2 }) + path('M-46 -114Q-30 -138 -14 -114Z', HATS[0], { sw: 2 });
          return t;
        }, face * FL < 0);
      };
      // a light tower on its trailer
      const lightTower = (X, Z) => {
        const k = ppx(Z);
        let s = box(X - 0.7, X + 0.7, 0.4, 1.6, Z, Z + 2.4, [mix(P.yellow, P.white, 0.1), mix(P.yellow, INK, 0.2), P.yellow]);
        s += tyre(X - 0.7, 0.35, Z + 1.2, 0.35) + capsule([pj(X, 1.6, Z + 1.2), pj(X, 8.2, Z + 1.2)], f(Math.max(1, 0.12 * k)), P.steel);
        const [cx, cy] = pj(X, 8.4, Z + 1.2), w = 1.1 * k, h = 0.55 * k;
        s += rect(f(cx - w), f(cy - h), f(2 * w), f(h * 2), P.dark, { sw: 0.9 });
        let lamps = '';
        for (const [dx, dy] of [[-0.55, -0.5], [0.55, -0.5], [-0.55, 0.5], [0.55, 0.5]]) lamps += rect(f(cx + dx * w - w * 0.4), f(cy + dy * h - h * 0.4), f(w * 0.8), f(h * 0.8), lit ? '#fffbe6' : P.gray, { sw: 0.6 });
        if (lit) { s += shine(c, lamps); pool(c, cx, cy, f(1.1 * k), f(0.8 * k), '#fffbe6', 0.3); const [px2, py2] = pj(X - 2.4, 0, Z - 2); pool(c, px2, py2, f(3 * k), f(0.8 * k), '#fffbe6', 0.1); }
        else s += lamps;
        return s;
      };
      // a generator and a stack of pipe and plates
      const pipeStack = (X, Z) => {
        let s = '';
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) {
          const [cx, cy] = pj(X + j * 0.55 + i * 0.27, 0.28 + i * 0.47, Z), rr2 = 0.27 * ppx(Z);
          s += box(X + j * 0.55 + i * 0.27 - 0.27, X + j * 0.55 + i * 0.27 + 0.27, i * 0.47, 0.54 + i * 0.47, Z, Z + 4, ['#3a3836', '#4a4744', '#4a4744']) + circle(cx, cy, f(rr2), '#3a3836', { sw: 0.8 }) + circle(cx, cy, f(rr2 * 0.65), '#1e1d1c', { sw: 0.5 });
        }
        return s;
      };

      // place the machines for this stage
      const nb = (t) => busy >= t;
      if (stage === 'mixed' || stage === 'pouring') {
        put(stage === 'mixed' ? 15.6 : 13.4, mixerTruck(1.85, stage === 'mixed' ? 15.6 : 13.4));
        if (nb(0.5)) put(30, dumpTruck(-4.05, 30, 0, 'soil'));
        if (stage === 'mixed') put(ZEX, excavator(0.2, ZEX, -1, -2.9, 4.0, 'soil'));
        else if (nb(0.4)) put(26, mixerTruck(1.9, 26));
      } else if (stage === 'gravel') {
        put(13.6, dumpTruck(1.9, 13.6, 0.55, 'gravel'));
        if (nb(0.4)) put(ZEX, excavator(0.2, ZEX, -1, -2.9, 4.0, 'soil'));
        if (nb(0.6)) put(29, dumpTruck(-4.05, 29, 0, 'soil'));
      } else {
        put(19, excavator(0.2, 19, -1, -2.8, 4.2, 'soil'));
        put(20, dumpTruck(-4.05, 20, 0, 'soil'));
        if (nb(0.5)) put(13.5, pipeStack(2.2, 13.5));
        if (nb(0.6)) put(33, excavator(0.2, 33, 1, 2.6, 2.4, 'none'));
      }
      if (nb(0.3)) put(stage === 'digging' ? 39 : 35, lightTower(2.9, stage === 'digging' ? 39 : 35));
      if (nb(0.55) && stage !== 'digging') put(13.4, skidSteer(-3.0, 13.4, 1));
      { const zg = stage === 'gravel' ? 16.2 : 16.4; if (nb(0.45) && has('gravel-pile')) put(zg, prop('gravel-pile', ...pj(-2.7, 0, zg), sAt(zg) * 2.6)); }
      if (nb(0.35) && has('wheelbarrow')) put(11.4, prop('wheelbarrow', ...pj(-2.9, 0, 11.4), sAt(11.4), { flip: FL < 0 }));

      // ---- the crew (ambient) ----
      if (amb) {
        const crew = [];
        const look = (i) => makeLook(r, { age: r.pick(['young', 'adult', 'adult', 'middle']), outer: 'hi-vis', outerC: HIVIS[i % HIVIS.length], headwear: 'hardhat', headC: HATS[i % HATS.length],
          shoeKind: 'work-boots', botKind: r.pick(['jeans', 'cargo', 'pants']), topKind: r.pick(['longsleeve', 'hoodie', 'sweatshirt', 'tee']), acc: r.chance(0.5) ? ['gloves'] : [] });
        // where: [X, Z, pose, arm, arm2, face, carry, priority, inTrench]
        const secOf = k => SEC.find(s => s[0] === k);
        const add = (X, Z, pose, arm, arm2, face, carry, pr = 0, extra = null) => crew.push({ X, Z, pose, arm, arm2, face, carry, pr, extra });
        // a flagger at the corner with the paddle
        add(2.9, 10.3, 'stand', 'fwd', 'down', -1, null, 0, 'paddle');
        // the foreman with the plans
        add(-2.15, 10.9, 'stand', 'fwd', 'fwd', 1, 'clipboard', 0.1, 'plans');
        const pr = secOf('pour'), gv = secOf('gravel'), op = secOf('open'), pc = SEC.filter(s => s[0] === 'porous');
        if (pr) {
          add(TB + 0.2, pr[1] + 0.2, 'stand', 'out', 'out', -1, null, 0.05);             // guiding the chute
          add(TA - 0.1, pr[1] + 0.7, 'bend', 'low', 'low', 1, 'rake', 0.2);
          add(TB + 0.15, pr[1] + 2.2, 'bend', 'low', 'low', -1, 'rake', 0.45);
          add(TA - 0.15, pr[2] - 0.4, 'bend', 'low', 'hang', 1, 'shovel', 0.7);
        }
        if (gv) {
          add(TA - 0.05, gv[1] + 1.2, 'bend', 'low', 'low', 1, 'rake', 0.15);
          add(TB - 0.5, gv[1] + (gv[2] - gv[1]) * 0.6, 'walk', 'low', 'low', -1, 'rake', 0.5, 'compactor');
          add(TB + 0.1, gv[1] + 2.4, 'bend', 'low', 'hang', -1, 'shovel', 0.8);
        }
        if (op) {
          add((TA + TB) / 2 - 0.2, op[1] + (op[2] - op[1]) * 0.35, 'bend', 'low', 'hang', 1, 'shovel', 0.1, 'trench');
          add((TA + TB) / 2 + 0.4, op[1] + (op[2] - op[1]) * 0.8, 'stand', 'down', 'down', -1, 'shovel', 0.6, 'trench');
          add(-1.75, op[1] + (op[2] - op[1]) * 0.7, 'stand', 'wave', 'down', -1, null, 0.4);  // signalling the operator
        }
        if (stage === 'pouring' && pc[1]) add(TA + 0.6, pc[1][1] + 2, 'stand', 'down', 'down', 1, 'broom', 0.6);
        // break with coffee, sitting on an upturned bucket
        add(RH + 0.9, 13.4, 'sit', 'mouth', 'lap', -1, 'coffee', 0.25, 'seat');
        // far crew
        add(-1.6, 36, 'stand', 'down', 'down', 1, 'shovel', 0.55);
        add(TB + 0.9, 42, 'walk', 'down', 'back', -1, null, 0.75);
        add(TA - 0.9, 50, 'stand', 'point', 'down', 1, null, 0.9);
        for (const w of crew) {
          if (w.pr > busy + 0.001) continue;
          const s = sAt(w.Z), [x, y] = pj(w.X, w.extra === 'trench' ? -1.5 : 0, w.Z);
          const face = w.face * FL;
          let fig = '';
          if (w.extra === 'seat') fig += box(w.X - 0.2, w.X + 0.2, 0, 0.55, w.Z - 0.1, w.Z + 0.3, [P.orange, mix(P.orange, INK, 0.2), mix(P.orange, P.white, 0.2)]);
          if (w.extra === 'compactor' && has('plate-compactor')) fig += prop('plate-compactor', f(x + face * 18 * s), y, s * 1.8, { flip: face < 0 });
          fig += person(look(crew.indexOf(w)), { x, y, s, pose: w.pose, arm: w.arm, arm2: w.arm2, face, carry: w.extra === 'compactor' ? undefined : w.carry || undefined });
          if (w.extra === 'paddle') {
            const hx = x + face * 15 * s, hy = y - 69 * s, rr2 = 9 * s;
            fig += capsule([[f(hx), f(hy + 12 * s)], [f(hx), f(hy - 26 * s)]], f(1.6 * s), P.steel);
            fig += poly(Array.from({ length: 8 }, (_, i) => { const a = (i * 45 + 22.5) * Math.PI / 180; return [f(hx + rr2 * Math.cos(a)), f(hy - 30 * s + rr2 * Math.sin(a))]; }), P.red, { sw: 1 });
            fig += text(f(hx), f(hy - 28.4 * s), 'STOP', { size: f(Math.max(3, 5.4 * s)), fill: P.white, weight: 'bold' });
          }
          if (w.extra === 'plans') fig += scaled(x, y, s, () => rect(face > 0 ? 6 : -30, -84, 24, 17, mix(P.blue, P.white, 0.6), { sw: 1.2, rx: 1 }) + rep(4, i => line(face > 0 ? 9 : -27, -80 + i * 3.4, face > 0 ? 26 : -9, -80 + i * 3.4, { sw: 0.8, stroke: P.white })));
          if (w.extra === 'trench') { const zt = op[1]; fig = c.clip(rect(0, 0, 400, f(yOf(zt)), '#fff', { sw: 0 }), fig); }
          put(w.Z - 0.02, fig);
        }
        // neighbours watching: on porches and at the fences
        const nbrs = [[1, 'f-elder', 24.4, RH + SW - 0.4, 'stand', 'crossed'], [-1, 'child', 25.2, -(RH + SW - 0.5), 'stand', 'point'], [-1, 'f', 26, -(RH + SW - 0.9), 'stand', 'hip'], [1, 'm-old', 41, RH + 1.2, 'walk', 'down']];
        nbrs.forEach(([sd, who, Z, X, pose, arm], i) => {
          if (i >= 2 + Math.round(busy * 2)) return;
          const [g, ...ag] = who.split('-'), L = makeLook(r, { g, age: ag[0] || (who === 'child' ? 'child' : 'adult') });
          if (who === 'child') Object.assign(L, makeLook(r, { age: 'child' }));
          put(Z, person(L, { x: pj(X, 0, Z)[0], y: pj(X, 0, Z)[1], s: sAt(Z), pose, arm, face: X * FL < 0 ? 1 : -1 }));
        });
      }

      // ---- paint uprights far to near ----
      items.sort((a, b) => b[0] - a[0]);
      back += items.map(i => i[1]).join('');

      // ---- the corner sidewalk we stand on ----
      const yc = HY + (EYE - 0.15) * K / ZC;
      back += rect(-2, f(yc), 404, f(302 - yc), snow ? '#edf0f0' : mix(P.concrete, P.white, 0.25), { sw: 0 }) + rect(-2, f(yc), 404, 5, mix(P.gray, P.white, 0.35), { sw: 1.2 });
      for (let x = -40; x < 440; x += 64) back += line(x, f(yc + 5), x + (x - VX) * 0.35, 300, { sw: 0.7, op: 0.35 });
      back += line(-2, 287, 402, 287, { sw: 0.6, op: 0.3 });
      // the curb ramp with its yellow tactile pad
      {
        const rx = VX - 6 * FL;
        back += poly([[rx - 46, f(yc + 5)], [rx + 46, f(yc + 5)], [rx + 52, f(yc + 20)], [rx - 52, f(yc + 20)]], mix(P.yellow, P.mustard, 0.3), { sw: 0.9 }) + c.clip(poly([[rx - 46, f(yc + 5)], [rx + 46, f(yc + 5)], [rx + 52, f(yc + 20)], [rx - 52, f(yc + 20)]], '#fff', { sw: 0 }), shade(rx - 60, yc, 120, 24, 'dots', 0.8));
      }
      if (!snow) for (let i = 0; i < 16 * (1 - leaves * 0.4); i++) back += ellipse(r.range(0, 400), r.range(yc + 8, 298), r.range(2, 3.4), r.range(1.1, 1.8), r.pick([P.mustard, P.yellow, P.orange, P.rust]), { sw: 0.4 });
      if (wet) for (let i = 0; i < 4; i++) back += ellipse(r.range(30, 370), r.range(yc + 10, 294), r.range(12, 24), 2, '#c9d4d8', { sw: 0, op: 0.7 });
      if (snow) back += rect(-2, f(yc + 1), 404, 4, '#ffffff', { sw: 0 }) + rect(-2, 294, 404, 6, '#ffffff', { sw: 0 });
      // a hydrant and a tree pit at the corner
      const cx = FL > 0 ? 24 : 376;
      back += rect(cx - 22, 268, 44, 8, snow ? '#e8eeee' : '#6b5a48', { sw: 1 });
      if (has('fire-hydrant')) back += prop('fire-hydrant', FL > 0 ? 372 : 28, 290, 0.9);

      const front = precip(c);
      const s1 = (y) => +(1.75 * (y - HY) / (EYE * 100)).toFixed(2);
      const crowd = [
        { x: pj(-(RH + 1.6), 0, 30)[0], y: pj(0, 0, 30)[1], s: sAt(30) },
        { x: pj(RH + 1.4, 0, 24)[0], y: pj(0, 0, 24)[1], s: sAt(24) },
        { x: pj(-(RH + 2.2), 0, 19)[0], y: pj(0, 0, 19)[1], s: sAt(19) },
        { x: FL > 0 ? 40 : 360, y: 257, s: 1.38, face: FL },
        { x: FL > 0 ? 350 : 50, y: 258, s: 1.4 },
        { x: FL > 0 ? 150 : 250, y: 258, s: 1.4, face: 2 },
        { x: FL > 0 ? 30 : 370, y: 282, s: 1.8 },
        { x: FL > 0 ? 380 : 20, y: 286, s: 1.85 },
        { x: FL > 0 ? 250 : 150, y: 292, s: 1.92 },
      ];
      void s1;
      const fx = x => (FL > 0 ? x : 400 - x);
      return {
        back, front,
        slots: {
          left: { x: 112, y: 276, s: 1.78 }, center: { x: 200, y: 282, s: 1.86 }, right: { x: 290, y: 276, s: 1.78 },
          'back-left': { x: 84, y: 259, s: 1.42 }, 'back-center': { x: 196, y: 258, s: 1.4 }, 'back-right': { x: 322, y: 259, s: 1.42 },
          'at-barrier': { x: fx(252), y: 256, s: 1.38, face: 2 },
          'sidewalk-walk': { x: fx(52), y: 286, s: 1.84, face: FL },
          'work-zone': { x: pj(-2.4, 0, 11.2)[0], y: pj(0, 0, 11.2)[1], s: 1.05, face: FL },
          'far-sidewalk': { x: pj(RH + 1.6, 0, 20)[0], y: pj(0, 0, 20)[1], s: 0.55, face: -FL },
        },
        crowd,
      };
    },
  },
};

// a second seeded random from the first, so tree shapes don't shift the rest of the layout
function rng2(r) {
  let a = r.int(1, 1e9);
  const n = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  n.range = (lo, hi) => lo + n() * (hi - lo);
  n.pick = arr => arr[Math.floor(n() * arr.length)];
  return n;
}

export const locations = [
  { id: 'flood-proofing-works', name: 'Flood-proofing works on a residential street', hood: 'Brooklyn', borough: 'Brooklyn', base: 'street-trench-works',
    opts: { stage: 'mixed', season: 'fall', leaves: 0.3 }, tags: ['street', 'construction'] },
  { id: 'flood-proofing-trench-dig', name: 'Flood-proofing works: the trench going in', hood: 'Brooklyn', borough: 'Brooklyn', base: 'street-trench-works',
    opts: { stage: 'digging', flip: true, season: 'fall', leaves: 0.45, contractor: 'BLUE HERON CIVIL INC.' }, tags: ['street', 'construction'] },
];
