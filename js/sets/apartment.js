// sets/apartment.js — set bases and named locations. Contract: dev/STUDIO.md §5; brief: dev/SETS.md.
//
// 'open-plan-apartment': one long prewar room seen side-on, read left to right as
// front door → kitchen → dining → living room. The room is drawn once in "world" units
// (a person standing against the back wall is s 1.45, the back-wall floor line is y 222),
// about 1000 wide; opts.focus picks the window onto it:
//   'all'      the whole apartment, camera pulled back (floor and ceiling planes show)
//   'kitchen'  door, coat hooks, fridge, sink under the window, stove
//   'dining'   the table under its pendant, the window and radiator behind it
//   'living'   the leather couch with the cat cushion, mustard armchairs, the upright piano
// Slots are given in world units and mapped through the same window.
import { INK, P, rect, circle, ellipse, path, poly, line, g, capsule, shade, mix, sky, scaled } from '../ink.js';
import { prop, PROPS } from '../props.js';

// ---- shared bits ------------------------------------------------------------
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const has = n => !!(n && PROPS[n]);
const pr = (n, x, y, s) => (has(n) ? prop(n, x, y, s) : '');
function def(c, d) {
  const o = { ...(c.opts || {}) };
  for (const k of Object.keys(d)) if (o[k] == null) o[k] = typeof d[k] === 'function' ? d[k](c.r) : d[k];
  return o;
}
const WALLS = {
  cream: mix(P.cream, P.white, 0.25), sage: mix(P.cream, P.sage, 0.45), terracotta: mix(P.cream, P.rust, 0.28),
  blue: mix(P.cream, P.sky, 0.55), butter: mix(P.cream, P.mustard, 0.22), plaster: mix(P.white, P.gray, 0.25), green: mix(P.cream, P.green, 0.3),
};
const HOUR = { late: 2.6, dawn: 6.2, morning: 8.1, midday: 12.4, afternoon: 15.8, dusk: 18.5, night: 22.2 };
const LEAVES = {
  fall: [P.mustard, P.orange, P.yellow, mix(P.olive, P.mustard, 0.4), P.rust],
  summer: [P.green, mix(P.green, P.olive, 0.4), mix(P.green, P.teal, 0.3)],
  spring: [mix(P.green, P.yellow, 0.35), mix(P.green, P.white, 0.25), P.pink],
  winter: [],
};

// world constants
const FY = 222;            // back-wall floor line
const CEIL = -30;          // where the back wall meets the ceiling
const sAt = y => 1.45 + (y - FY) * 0.0062;   // person scale on the floor at depth y
const kAt = y => sAt(y) / 1.45;              // furniture scale at depth y
const END = 992;           // right end of the room

// the windows in the world, the zones, and what each focus shows: [x, y, width]
const WIN = { kitchen: [190, 40, 66, 82], dining: [422, 34, 66, 96], living: [681, 34, 66, 84] };
const VIEW = { all: [-4, -150, 1000], kitchen: [0, 0, 400], dining: [255, 0, 400], living: [560, 0, 400] };

// ---- what the windows look onto ------------------------------------------------
// kind: brick (the building across the street), trees (tree tops and a rooftop), brownstones (a cornice row)
function outside(c, x, y, w, h, kind, season) {
  const r = c.r;
  let s = sky(c, x, y, w, h, { skyline: false });
  let b = '';
  const leaves = LEAVES[season] || LEAVES.fall;
  const win = (wx, wy, ww, wh, p = 0.45) => {
    const on = c.dark && r.chance(p);
    b += rect(wx, wy, ww, wh, on ? P.glow : c.dim ? '#56627a' : '#3d4656', { sw: 0 });
    if (!on && !c.dark && r.chance(0.35)) b += rect(wx + 0.5, wy + 0.5, ww - 1, wh * 0.4, r.pick([P.cream, P.white, P.rose]), { sw: 0 });
  };
  const crowns = (y0, n, rr) => {
    let t = '';
    for (let i = 0; i < n; i++) {
      const cx = x + r.range(-6, w + 6), cy = y0 + r.range(-6, 10), rad = r.range(rr * 0.7, rr * 1.2);
      if (!leaves.length) {
        // bare winter branches
        t += line(cx, y + h, cx + r.range(-4, 4), cy, { sw: 1.4, stroke: P.woodDark }) + rep(4, k => line(cx, cy + 6 + k * 5, cx + r.range(-12, 12), cy - r.range(0, 8) + k * 5, { sw: 0.7, stroke: P.woodDark }));
        continue;
      }
      const col = r.pick(leaves);
      t += circle(cx, cy, rad, col, { sw: 1 }) + circle(cx - rad * 0.3, cy - rad * 0.3, rad * 0.35, mix(col, P.white, 0.25), { sw: 0 });
      if (season === 'fall') t += rep(3, () => circle(cx + r.range(-rad, rad), cy + r.range(-rad, rad), 1.2, r.pick(leaves), { sw: 0.4 }));
    }
    return t;
  };
  if (kind === 'brick') {
    const top = y + h * r.range(0.08, 0.18), col = r.pick([P.brick, mix(P.brick, P.rust, 0.4), mix(P.brick, P.sand, 0.35)]);
    b += rect(x - 4, top, w + 8, h + 4, col, { sw: 1.1 }) + shade(x - 4, top, w + 8, h + 4, 'brick', 0.35) + rect(x - 4, top - 4, w + 8, 5, mix(col, P.sand, 0.5), { sw: 1 });
    const off = r.int(0, 8);
    for (let wy = top + 8; wy < y + h; wy += 26) for (let wx = x + 3 - off; wx < x + w; wx += 22) {
      win(wx, wy, 11, 15);
      b += rect(wx - 1.5, wy - 2.5, 14, 2.5, P.sand, { sw: 0.5 }) + rect(wx - 1, wy + 15, 13, 1.8, P.sand, { sw: 0 });
    }
    // a fire escape: platform, railing, ladder
    const fy = top + h * 0.42, fx = x + w * 0.42;
    b += rect(fx, fy, w * 0.7, 2.2, INK, { sw: 0 }) + line(fx, fy - 9, fx + w * 0.7, fy - 9, { sw: 0.8 }) + rep(6, i => line(fx + i * 6, fy - 9, fx + i * 6, fy, { sw: 0.5 })) + line(fx + 6, fy, fx + 16, fy + 26, { sw: 0.8 });
    b += crowns(y + h * 0.9, 3, 13);
  } else if (kind === 'brownstones') {
    const top = y + h * 0.3, col = mix(P.woodDark, P.rust, 0.35);
    b += rect(x - 4, top, w + 8, h, col, { sw: 1.1 }) + rect(x - 4, top - 6, w + 8, 6, mix(col, INK, 0.3), { sw: 1 }) + rep(Math.ceil(w / 8) + 1, i => rect(x - 2 + i * 8, top - 1, 3, 4, mix(col, INK, 0.4), { sw: 0 }));
    for (let wx = x + 4; wx < x + w; wx += 18) { win(wx, top + 8, 9, 22); b += rect(wx - 1.5, top + 5, 12, 3, mix(col, P.sand, 0.4), { sw: 0.5 }); }
    b += crowns(y + h * 0.84, 4, 12);
  } else {
    // trees: crowns filling the lower view, a rooftop with a water tower behind
    const ry = y + h * 0.36;
    b += rect(x + w * 0.1, ry, w, h, mix(P.sand, P.gray, 0.35), { sw: 1 }) + rect(x + w * 0.1, ry, w, 3, mix(P.gray, INK, 0.2), { sw: 0.6 });
    const tx = x + w * 0.62;
    b += line(tx, ry, tx, ry - 6, { sw: 0.8 }) + line(tx + 10, ry, tx + 10, ry - 6, { sw: 0.8 }) + rect(tx - 1, ry - 18, 12, 12, mix(P.wood, P.gray, 0.3), { sw: 0.9 }) + poly([[tx - 2, ry - 18], [tx + 5, ry - 23], [tx + 12, ry - 18]], P.dark, { sw: 0.8 });
    win(x + w * 0.25, ry + 8, 8, 10, 0.6);
    b += crowns(y + h * 0.66, 5, 15);
  }
  // weather on the glass
  if (c.wx === 'rain') b += rep(9, () => { const px = x + r.range(2, w - 2), py = y + r.range(2, h - 8); return line(px, py, px - 1, py + 6, { stroke: P.white, sw: 0.8, op: 0.7 }); });
  if (c.wx === 'snow') b += rep(14, () => circle(x + r.range(2, w - 2), y + r.range(2, h - 2), r.range(0.8, 1.6), '#fff', { sw: 0 }));
  return s + c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), b);
}

// a prewar double-hung window: wide trim, sill, a cream roller shade half down
function windowAt(c, x, y, w, h, o) {
  let s = rect(x - 9, y - 9, w + 18, h + 15, o.trim, { sw: 1.2 }) + rect(x - 5, y - 5, w + 10, h + 8, 'none', { sw: 0.6, op: 0.5 });
  s += outside(c, x, y, w, h, o.view, o.season);
  const mid = y + h * 0.48;
  s += rect(x, y, w, h, 'none', { sw: 4, stroke: o.trim }) + rect(x, y, w, h, 'none', { sw: 1.1 }) + rect(x + 2.5, y + 2.5, w - 5, h - 5, 'none', { sw: 0.7 });
  s += rect(x, mid - 2.5, w, 5, o.trim, { sw: 1 }) + line(x + w / 2, mid + 2.5, x + w / 2, y + h - 2, { sw: 0.8 }) + line(x + w / 2, y + 2, x + w / 2, mid - 2.5, { sw: 0.8 });
  // sash lifts
  s += rect(x + w * 0.25 - 2, mid + 4, 4, 2, P.steel, { sw: 0.5 }) + rect(x + w * 0.75 - 2, mid + 4, 4, 2, P.steel, { sw: 0.5 });
  if (o.shade) s += rect(x + 1, y + 1, w - 2, h * o.shade, mix(P.cream, P.sand, 0.3), { sw: 0.9 }) + line(x + 2, y + h * o.shade - 2, x + w - 2, y + h * o.shade - 2, { sw: 0.6 }) + capsule([[x + w / 2, y + h * o.shade], [x + w / 2, y + h * o.shade + 5]], 1, P.cream) + circle(x + w / 2, y + h * o.shade + 6, 1.6, P.cream, { sw: 0.6 });
  // the sill, deep and white
  s += rect(x - 12, y + h + 5, w + 24, 5, o.trim, { sw: 1.1 }) + rect(x - 8, y + h + 10, w + 16, 3, mix(o.trim, INK, 0.12), { sw: 0.8 });
  if (c.wx === 'snow') s += rect(x - 2, y + h - 4, w + 4, 3, '#fff', { sw: 0, rx: 1.5 });
  return s;
}
// a cast-iron radiator, feet at y, painted over many times
function radiator(x, y, w, h, col) {
  let s = rect(x + 3, y - 4, w - 6, 4, P.dark, { sw: 1 });
  const n = Math.max(4, Math.round(w / 6)), cw = w / n;
  for (let i = 0; i < n; i++) s += rect(x + i * cw, y - h, cw, h - 3, col, { rx: cw / 2, sw: 1 }) + line(x + i * cw + cw / 2, y - h + 5, x + i * cw + cw / 2, y - 8, { sw: 0.5, op: 0.4 });
  s += rect(x - 2, y - h * 0.82, w + 4, 3.5, col, { rx: 1.5, sw: 0.9 }) + capsule([[x + w, y - 9], [x + w + 6, y - 9]], 2.6, P.steel) + circle(x + w + 8, y - 9, 3, mix(P.steel, INK, 0.2), { sw: 0.9 });
  return s;
}
const frame = (x, y, w, h, inner, col = P.woodDark, mat = P.white) => rect(x, y, w, h, col, { sw: 1.1 }) + rect(x + 2.5, y + 2.5, w - 5, h - 5, mat, { sw: 0.6 }) + rect(x + 5, y + 5, w - 10, h - 10, inner, { sw: 0.7 });
function wallClock(c, x, y, rr) {
  const h = HOUR[c.t], ma = (h % 1) * 2 * Math.PI, ha = ((h % 12) / 12) * 2 * Math.PI;
  let s = circle(x, y, rr + 2.2, P.dark, { sw: 1.1 }) + circle(x, y, rr, P.white, { sw: 0.8 });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += line(x + Math.sin(a) * rr * 0.76, y - Math.cos(a) * rr * 0.76, x + Math.sin(a) * rr * 0.9, y - Math.cos(a) * rr * 0.9, { sw: i % 3 ? 0.5 : 0.9 }); }
  return s + line(x, y, x + Math.sin(ha) * rr * 0.5, y - Math.cos(ha) * rr * 0.5, { sw: 1.5 }) + line(x, y, x + Math.sin(ma) * rr * 0.78, y - Math.cos(ma) * rr * 0.78, { sw: 0.9 }) + circle(x, y, 0.9, P.red, { sw: 0 });
}
const outlet = (x, y) => rect(x - 3, y - 4.5, 6, 9, P.white, { rx: 1, sw: 0.8 }) + circle(x, y - 1.8, 0.7, INK, { sw: 0 }) + circle(x, y + 1.8, 0.7, INK, { sw: 0 });

// ---- the kitchen end ------------------------------------------------------------------
// the front door: a painted kalamein door with a peephole, deadbolt, chain and a police-lock bar
function door(c, o) {
  const x = 10, w = 54, top = FY - 168, col = o.doorCol, trim = o.trim;
  let s = rect(x - 8, top - 10, w + 16, FY - top + 10, trim, { sw: 1.2 }) + rect(x - 4, top - 6, w + 8, FY - top + 6, 'none', { sw: 0.6, op: 0.5 });
  s += rect(x, top, w, FY - top, col, { sw: 1.3 });
  // two recessed panels
  s += rect(x + 7, top + 10, w - 14, 62, mix(col, INK, 0.08), { sw: 0.9 }) + rect(x + 10, top + 13, w - 20, 56, 'none', { sw: 0.5, op: 0.5 });
  s += rect(x + 7, top + 84, w - 14, 74, mix(col, INK, 0.08), { sw: 0.9 }) + rect(x + 10, top + 87, w - 20, 68, 'none', { sw: 0.5, op: 0.5 });
  // hinges on the left, knob and locks on the right
  s += rep(3, i => rect(x - 1, top + 14 + i * 64, 4, 12, P.mustard, { sw: 0.6 }));
  const kx = x + w - 9;
  s += circle(kx, FY - 72, 4.2, P.mustard, { sw: 0.9 }) + circle(kx, FY - 72, 2, mix(P.mustard, P.white, 0.4), { sw: 0 }) + rect(kx - 3, FY - 84, 6, 6, P.mustard, { sw: 0.7, rx: 1 }) + rect(kx - 0.7, FY - 86, 1.4, 10, mix(P.mustard, INK, 0.3), { sw: 0 });
  s += rect(kx - 3.5, FY - 100, 7, 9, P.steel, { sw: 0.8, rx: 1 }) + rect(kx - 0.8, FY - 99, 1.6, 7, P.dark, { sw: 0 });
  // chain lock: the track on the door, the chain swagged to the frame
  s += rect(kx - 8, FY - 114, 10, 3, P.steel, { sw: 0.6 }) + path(`M${kx + 1} ${FY - 112.5}Q${kx + 6} ${FY - 102} ${x + w + 4} ${FY - 110}`, 'none', { sw: 1.1, stroke: P.steel, dash: '1.6 1' }) + rect(x + w + 2, FY - 113, 4, 6, P.steel, { sw: 0.5 });
  // the peephole, and a police lock: a steel bar braced from a floor plate into a box mid-door
  s += circle(x + w / 2, FY - 124, 2, P.mustard, { sw: 0.8 }) + circle(x + w / 2, FY - 124, 0.8, INK, { sw: 0 });
  s += rect(x + w / 2 - 7, FY - 96, 14, 11, P.steel, { sw: 0.9, rx: 1.5 }) + circle(x + w / 2, FY - 90.5, 1.6, P.dark, { sw: 0 }) + capsule([[x + w / 2, FY - 88], [x + w / 2 - 16, FY + 3]], 2, P.steel) + rect(x + w / 2 - 21, FY + 2, 10, 3, P.dark, { sw: 0.7 });
  // a doormat, a pair of shoes on it, the menus slipped under the door
  s += poly([[x - 6, FY + 2], [x + w + 6, FY + 2], [x + w + 10, FY + 12], [x - 10, FY + 12]], mix(P.rust, P.wood, 0.4), { sw: 1 }) + shade(x - 8, FY + 3, w + 16, 8, 'vlines', 0.6);
  s += pr('shoes', x + w / 2 + 8, FY + 10, 1.25);
  s += poly([[x + 6, FY + 1], [x + 22, FY - 1], [x + 25, FY + 4], [x + 9, FY + 6]], P.white, { sw: 0.7 }) + rect(x + 11, FY + 1, 9, 2, P.red, { sw: 0, op: 0.7 });
  return s;
}
// coat hooks by the door: a tweed overcoat, a scarf, a canvas tote; an umbrella leaning under them
function hooks(c, o) {
  const x0 = 70, y = FY - 150;
  let s = rect(x0, y - 3, 34, 7, mix(P.wood, P.woodDark, 0.4), { sw: 1 }) + rep(3, i => path(`M${x0 + 6 + i * 11} ${y + 1}v6q0 3 3 3`, 'none', { sw: 1.3, stroke: P.dark }));
  // the overcoat on the first hook
  const cx = x0 + 6, tw = o.coat;
  s += path(`M${cx} ${y + 6}l-9 6q-4 30 -3 74l26 0q2 -44 -3 -74z`, tw, { sw: 1.2 }) + shade(cx - 12, y + 10, 26, 76, 'cross', 0.3) + path(`M${cx} ${y + 6}l-3 18l3 30M${cx} ${y + 6}l4 16`, 'none', { sw: 0.8 }) + circle(cx + 2, y + 40, 1, P.dark, { sw: 0 }) + circle(cx + 2, y + 52, 1, P.dark, { sw: 0 });
  // a striped scarf on the second hook
  const sx = x0 + 17;
  s += path(`M${sx - 3} ${y + 8}q3 -4 6 0l2 52h-5l-1 -40l-2 42h-5z`, P.red, { sw: 1 }) + rep(3, i => line(sx - 6, y + 46 + i * 4, sx + 5, y + 46 + i * 4, { sw: 1.2, stroke: P.cream })) + rep(3, i => line(sx - 6 + i * 2, y + 60, sx - 6 + i * 2, y + 64, { sw: 0.6 }));
  // the tote on the third
  s += pr('tote', x0 + 30, y + 40, 1.4);
  // the umbrella leaning against the wall, boots under the coats
  s += capsule([[x0 + 2, FY - 4], [x0 + 12, FY - 70]], 3.5, P.navy) + path(`M${x0 + 12} ${FY - 70}l1 -6q2 -4 5 0`, 'none', { sw: 1.5 }) + line(x0 + 2, FY - 4, x0 + 1, FY, { sw: 1.4 });
  s += pr('boots', x0 + 22, FY + 4, 1.2);
  return s;
}
// a fridge from the sixties, rounded, chrome handles, a few magnets
function fridge(c, o) {
  const x = 106, w = 56, top = FY - 138, col = mix(P.white, P.cream, 0.3);
  let s = rect(x - 2, 18, w + 4, 44, o.cab, { sw: 1.2 }) + rect(x + 2, 22, w / 2 - 3, 36, 'none', { sw: 0.8 }) + rect(x + w / 2 + 1, 22, w / 2 - 3, 36, 'none', { sw: 0.8 });
  s += pr('cereal-box', x + 14, top - 1, 1.05) + pr('bread-loaf', x + 40, top - 1, 1.6);
  s += rect(x, top, w, FY - top, col, { rx: 9, sw: 1.4 }) + line(x, top + 44, x + w, top + 44, { sw: 1.1 }) + rect(x + 6, FY - 7, w - 12, 7, P.dark, { sw: 0.8 }) + shade(x + 8, FY - 6, w - 16, 5, 'vlines', 0.8);
  s += capsule([[x + w - 7, top + 14], [x + w - 7, top + 34]], 3, P.steel) + capsule([[x + w - 7, top + 54], [x + w - 7, top + 90]], 3, P.steel);
  s += line(x + 5, top + 6, x + 5, top + 36, { stroke: P.white, sw: 1.6, op: 0.9 });
  // magnets: a takeout menu, a postcard, a photo, a child's drawing, round magnets
  s += rect(x + 7, top + 52, 16, 24, P.white, { sw: 0.7 }) + rect(x + 7, top + 52, 16, 5, P.red, { sw: 0.5 }) + rep(4, i => line(x + 9, top + 61 + i * 3.6, x + 21, top + 61 + i * 3.6, { sw: 0.5, op: 0.5 })) + circle(x + 15, top + 52, 1.6, P.yellow, { sw: 0.5 });
  s += rect(x + 26, top + 56, 18, 13, mix(P.sky, P.white, 0.2), { sw: 0.7 }) + path(`M${x + 26} ${top + 66}l5 -4l4 3l4 -5l5 6v3h-18z`, P.green, { sw: 0 }) + circle(x + 38, top + 59, 1.8, P.yellow, { sw: 0 }) + circle(x + 35, top + 56, 1.4, P.blue, { sw: 0.5 });
  s += rect(x + 12, top + 82, 14, 17, P.white, { sw: 0.7 }) + rect(x + 14, top + 84, 10, 10, mix(P.sky, P.white, 0.3), { sw: 0 }) + circle(x + 19, top + 88, 2.4, P.woodDark, { sw: 0 }) + circle(x + 19, top + 82, 1.4, P.red, { sw: 0.5 });
  s += rect(x + 29, top + 78, 16, 14, P.white, { sw: 0.7 }) + circle(x + 34, top + 83, 2.6, P.yellow, { sw: 0.5 }) + path(`M${x + 31} ${top + 90}h12M${x + 38} ${top + 86}l3 4l-6 0z`, P.red, { sw: 0.5 }) + circle(x + 44, top + 78, 1.4, P.green, { sw: 0.5 });
  s += rect(x + 8, top + 12, 12, 9, P.white, { sw: 0.6 }) + rep(2, i => line(x + 10, top + 15 + i * 3, x + 18, top + 15 + i * 3, { sw: 0.45, op: 0.5 })) + circle(x + 14, top + 12, 1.3, P.orange, { sw: 0.5 });
  return s;
}
// base cabinets with a counter top between x0 and x1
function base(x0, x1, ct, cabCol, top) {
  let s = rect(x0, ct + 3, x1 - x0, FY - ct - 9, cabCol, { sw: 1.2 }) + rect(x0 + 2, FY - 7, x1 - x0 - 4, 7, P.dark, { sw: 0.8 });
  const n = Math.max(1, Math.round((x1 - x0) / 34));
  for (let i = 0; i < n; i++) {
    const dx = x0 + i * (x1 - x0) / n, dw = (x1 - x0) / n;
    s += rect(dx + 3, ct + 8, dw - 6, 12, 'none', { sw: 0.8 }) + rect(dx + 3, ct + 24, dw - 6, FY - ct - 36, 'none', { sw: 0.8 }) + rect(dx + 5, ct + 26, dw - 10, FY - ct - 40, 'none', { sw: 0.5, op: 0.5 });
    s += capsule([[dx + dw / 2 - 4, ct + 14], [dx + dw / 2 + 4, ct + 14]], 1.4, P.steel) + circle(dx + (i % 2 ? 7 : dw - 7), ct + 30, 1.5, P.steel, { sw: 0.6 });
  }
  return s + rect(x0 - 2, ct - 2, x1 - x0 + 4, 6, top, { sw: 1.2, rx: 1 });
}
// glass-fronted upper cabinets with dishes inside
function upper(x0, x1, y0, y1, col, c) {
  let s = rect(x0, y0, x1 - x0, y1 - y0, col, { sw: 1.2 });
  const n = Math.max(1, Math.round((x1 - x0) / 30)), dw = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const dx = x0 + i * dw, gx = dx + 4, gw = dw - 8, gh = y1 - y0 - 10;
    s += rect(gx, y0 + 5, gw, gh, mix(P.sky, P.white, 0.6), { sw: 0.8 });
    const mid = y0 + 5 + gh / 2;
    s += line(gx, mid, gx + gw, mid, { sw: 0.8 });
    s += rep(Math.floor(gw / 5), k => rect(gx + 1 + k * 5, mid - 9, 4, 9, c.r.pick([P.white, P.white, mix(P.sky, P.blue, 0.3), P.cream]), { sw: 0.4, rx: 1 }));
    s += rep(Math.floor(gw / 7), k => rect(gx + 1.5 + k * 7, y0 + 5 + gh - 7, 5, 7, c.r.pick([P.white, P.mustard, P.teal, P.rose]), { sw: 0.4, rx: 1 }));
    s += line(gx + 3, y0 + 8, gx + 7, y0 + 16, { stroke: P.white, sw: 1.2, op: 0.9 });
    s += circle(dx + (i % 2 ? 2 : dw - 2), y1 - 10, 1.3, P.steel, { sw: 0.5 });
  }
  return s;
}
function kitchen(c, o) {
  const CT = FY - 74, cab = o.cab, top = o.counterTop;
  let s = '';
  // subway tile backsplash
  s += rect(160, 100, 192, CT - 100, P.white, { sw: 0 }) + shade(160, 100, 192, CT - 100, 'smalltile', 0.55) + line(160, 100, 352, 100, { sw: 0.8 });
  s += upper(160, 184, 18, 96, cab, c) + upper(262, 298, 18, 96, cab, c);
  s += windowAt(c, ...WIN.kitchen, { view: o.view, season: o.season, trim: o.trim, shade: 0.22 });
  s += pr('herb-pots', 223, WIN.kitchen[1] + WIN.kitchen[3] + 5, 1.3);
  s += fridge(c, o);
  // the counter with a deep double porcelain sink
  s += base(162, 296, CT, cab, top);
  const sx = 223;
  s += rect(sx - 30, CT - 3, 60, 30, P.white, { sw: 1.3, rx: 2 }) + line(sx, CT, sx, CT + 26, { sw: 1 }) + rect(sx - 30, CT - 3, 60, 4, mix(P.white, P.gray, 0.3), { sw: 1 });
  s += line(sx - 26, CT + 6, sx - 4, CT + 6, { sw: 0.5, op: 0.4 }) + line(sx + 4, CT + 6, sx + 26, CT + 6, { sw: 0.5, op: 0.4 });
  // bridge faucet with cross handles
  s += capsule([[sx - 9, CT - 3], [sx - 9, CT - 12], [sx + 9, CT - 12], [sx + 9, CT - 3]], 2, P.steel) + capsule([[sx, CT - 12], [sx, CT - 26], [sx + 8, CT - 26], [sx + 10, CT - 20]], 2.2, P.steel);
  s += line(sx - 12, CT - 15, sx - 6, CT - 15, { sw: 1.4, stroke: P.steel }) + line(sx + 6, CT - 15, sx + 12, CT - 15, { sw: 1.4, stroke: P.steel }) + circle(sx - 9, CT - 15, 1.2, P.white, { sw: 0.5 }) + circle(sx + 9, CT - 15, 1.2, P.red, { sw: 0.5 });
  // the radio, the soap, the dish rack on the drainboard
  s += pr('portable-radio', 176, CT - 2, 1.15) + pr('dish-soap', 189, CT - 2, 1.2) + pr('sponge', 198, CT - 2.5, 0.7);
  s += pr('dish-rack', 276, CT - 2, 1.4);
  s += outlet(254, 112);
  // the range: white enamel, a clock in the backguard, the kettle on, a moka pot
  const x = 298, w = 54;
  s += rect(x + 2, 18, w - 4, 38, cab, { sw: 1.2 }) + rect(x + 6, 22, w / 2 - 8, 30, 'none', { sw: 0.8 }) + rect(x + w / 2 + 2, 22, w / 2 - 8, 30, 'none', { sw: 0.8 });
  s += poly([[x + 4, 56], [x + w - 4, 56], [x + w + 4, 74], [x - 4, 74]], mix(P.steel, P.white, 0.35), { sw: 1.2 }) + rect(x - 4, 74, w + 8, 4, P.dark, { sw: 0.9 });
  const en = mix(P.white, P.cream, 0.35);
  s += rect(x, CT - 26, w, 24, en, { sw: 1.2, rx: 2 }) + rect(x + 18, CT - 22, 18, 11, P.white, { sw: 0.7 }) + rep(4, i => circle(x + 6 + i * 3 + (i > 1 ? 34 : 0), CT - 8, 1.7, P.dark, { sw: 0.5 }));
  s += circle(x + 27, CT - 16.5, 4.5, P.white, { sw: 0.6 }) + line(x + 27, CT - 16.5, x + 27 + Math.sin(HOUR[c.t] / 12 * 6.28) * 2.6, CT - 16.5 - Math.cos(HOUR[c.t] / 12 * 6.28) * 2.6, { sw: 0.8 });
  s += rect(x, CT - 2, w, FY - CT + 2, en, { sw: 1.3, rx: 2 }) + rect(x - 1, CT - 3, w + 2, 4, P.dark, { sw: 0.9 });
  s += rep(2, i => path(`M${x + 4 + i * 26} ${CT - 3}l3 -3h16l3 3`, 'none', { sw: 1.1 }));
  s += rect(x + 5, CT + 8, w - 10, 6, en, { sw: 0.8 }) + rep(4, i => circle(x + 11 + i * 10.5, CT + 11, 2, P.dark, { sw: 0.5 }));
  s += rect(x + 4, CT + 18, w - 8, 44, en, { sw: 1.1, rx: 2 }) + rect(x + 12, CT + 28, w - 24, 20, P.dark, { sw: 0.9, rx: 2 }) + line(x + 15, CT + 31, x + 21, CT + 40, { stroke: P.steel, sw: 1, op: 0.6 }) + capsule([[x + 8, CT + 22], [x + w - 8, CT + 22]], 2.2, P.steel);
  s += rect(x + 4, FY - 13, w - 8, 10, en, { sw: 1 }) + line(x + w / 2 - 7, FY - 8, x + w / 2 + 7, FY - 8, { sw: 1.4 });
  // the dish towel over the oven handle
  s += path(`M${x + 30} ${CT + 20}h13l1 26h-15z`, o.towel, { sw: 1 }) + rep(2, i => line(x + 30, CT + 34 + i * 4, x + 43.5, CT + 34 + i * 4, { sw: 1.3, stroke: P.white })) + path(`M${x + 29} ${CT + 21}q7 -4 15 0`, 'none', { sw: 1.2 });
  s += pr('kettle', x + 15, CT - 3, 1.15) + pr('cafetera', x + 40, CT - 3, 1.05);
  // a short run of counter past the stove, the toaster, the clock
  s += base(352, 374, CT, cab, top) + pr('toaster', 363, CT - 2, 1.05);
  s += wallClock(c, 363, 62, 8);
  return s;
}

// ---- dining --------------------------------------------------------------------------
const TX = 455, TY = 248, TL = 140;  // table centre, feet line, length
const TT = TY - 72 * kAt(TY);         // table top
// a bentwood café chair seen side-on; sitter's feet at (x, fy) with scale s, facing dir
function bentwood(x, fy, s, dir, col) {
  const k = s / 1.6, sy = fy - 32 * s, bx = x - dir * 16 * k;
  let o = path(`M${bx} ${fy}Q${bx - dir * 2 * k} ${sy} ${bx} ${sy - 4 * k}L${bx - dir * 3 * k} ${sy - 46 * k}Q${bx + dir * 4 * k} ${sy - 56 * k} ${bx + dir * 6 * k} ${sy - 44 * k}L${bx + dir * 4 * k} ${sy - 6 * k}`, 'none', { sw: 4.6 * k, stroke: INK });
  o += path(`M${bx} ${fy}Q${bx - dir * 2 * k} ${sy} ${bx} ${sy - 4 * k}L${bx - dir * 3 * k} ${sy - 46 * k}Q${bx + dir * 4 * k} ${sy - 56 * k} ${bx + dir * 6 * k} ${sy - 44 * k}L${bx + dir * 4 * k} ${sy - 6 * k}`, 'none', { sw: 2.4 * k, stroke: col });
  o += path(`M${bx - dir * 1 * k} ${sy - 30 * k}q${dir * 4 * k} -8 ${dir * 6 * k} -2`, 'none', { sw: 1.4 * k, stroke: col });
  o += capsule([[x + dir * 14 * k, sy + 3 * k], [x + dir * 17 * k, fy]], 2.4 * k, col) + capsule([[x + dir * 6 * k, sy + 3 * k], [x + dir * 4 * k, fy - 1]], 2, mix(col, INK, 0.25));
  o += ellipse(x + dir * 1 * k, sy + 24 * k, 17 * k, 2.4 * k, 'none', { sw: 1.6 * k, stroke: col });
  o += rect(Math.min(bx, x + dir * 20 * k), sy - 1, 22 * k + Math.abs(x - bx), 5 * k, col, { sw: 1.2, rx: 2 });
  return o;
}
function dining(c, o) {
  const k = kAt(TY);
  let s = '';
  // the window and radiator behind the table, a print and a small shelf beside it
  s += windowAt(c, ...WIN.dining, { view: o.view, season: o.season, trim: o.trim, shade: 0.16 });
  s += radiator(426, FY, 58, 44, o.radiatorCol);
  s += pr('plant', 438, WIN.dining[1] + WIN.dining[3] + 5, 0.75) + pr('vase', 476, WIN.dining[1] + WIN.dining[3] + 5, 1.2);
  s += frame(380, 50, 28, 36, mix(P.sea, P.white, 0.2), P.dark) + path('M386 80l7 -12l5 6l4 -4l4 10z', P.olive, { sw: 0.6 }) + circle(398, 62, 2.4, P.mustard, { sw: 0.5 });
  s += frame(504, 46, 30, 22, mix(P.rose, P.white, 0.3), P.mustard) + rect(509, 51, 20, 12, mix(P.rose, P.plum, 0.3), { sw: 0 }) + circle(514, 56, 3, P.cream, { sw: 0 });
  s += frame(506, 74, 26, 30, P.white, P.dark) + rep(4, i => line(511, 82 + i * 4, 527, 82 + i * 4, { sw: 0.6, op: 0.6 }));
  s += outlet(500, 196);
  // a rug under the table
  s += path(`M350 ${TY - 10}H560L572 ${TY + 18}H338Z`, o.rug, { sw: 1.2 }) + path(`M358 ${TY - 6}H552L561 ${TY + 14}H349Z`, 'none', { sw: 1.4, stroke: P.cream, dash: '3 2' }) + path(`M366 ${TY - 2}H544L550 ${TY + 10}H360Z`, mix(o.rug, P.navy, 0.35), { sw: 0.8 });
  s += rep(16, i => line(340 + i * 14.5, TY + 18, 340 + i * 14.5, TY + 22, { sw: 0.8 }));
  // the pendant: an enamel schoolhouse shade on a long cord
  s += pendant(c, TX, 82, o.lampCol);
  // the table, side-on: legs, apron, top; chairs at both ends
  s += bentwood(372, TY + 4, sAt(TY + 4), 1, o.chairCol) + bentwood(538, TY + 4, sAt(TY + 4), -1, o.chairCol);
  s += scaled(TX, TY, k, () => table(o.tableCol));
  // on the table: a plate and a mug at each end, a little dish and whatever the panel asks for in the middle
  s += pr('plate', TX - 52, TT, 1.3) + pr('mug', TX - 30, TT, 1.3) + pr('plate', TX + 52, TT, 1.3) + pr('mug', TX + 31, TT, 1.25);
  s += ellipse(TX - 9, TT - 1.5, 7, 2, P.white, { sw: 0.9 }) + path(`M${TX - 15} ${TT - 2}q6 4 12 0`, mix(P.sky, P.blue, 0.4), { sw: 0.6 }) + rect(TX - 12, TT - 6, 6, 3.5, P.yellow, { sw: 0.6 });
  let mx = TX + 6;
  for (const n of o.table || []) {
    if (!has(n)) continue;
    const ps = Math.min(1.4, 16 / PROPS[n].h);
    s += prop(n, mx + PROPS[n].w * ps / 2, TT, ps);
    mx += PROPS[n].w * ps + 3;
  }
  return s;
}
function table(col) {
  // local units: feet at 0, top at -72, ends at ±70
  const dk = mix(col, INK, 0.2);
  let s = rep(2, i => {
    const lx = i ? 58 : -58;
    return capsule([[lx + (i ? -6 : 6), -64], [lx + (i ? -6 : 6), -3]], 5, dk);
  });
  s += rep(2, i => {
    const lx = i ? 62 : -62;
    return capsule([[lx, -64], [lx, -46], [lx + (i ? -1 : 1), -40], [lx, -30], [lx, -2]], 6, col) + ellipse(lx, -40, 4.2, 2.4, col, { sw: 1 }) + ellipse(lx, -24, 3.6, 2, col, { sw: 0.9 });
  });
  s += rect(-66, -66, 132, 9, col, { sw: 1.2 }) + rect(-62, -60, 124, 3, 'none', { sw: 0.5, op: 0.5 });
  s += rect(-71, -74, 142, 8, mix(col, P.white, 0.08), { sw: 1.3, rx: 1.5 }) + line(-68, -72, 30, -72, { stroke: P.white, sw: 1, op: 0.45 });
  return s;
}
// the two near table legs, drawn over the sitters' shins
function tableEnds(c, o) {
  const k = kAt(TY), col = o.tableCol;
  return scaled(TX, TY, k, () => rep(2, i => {
    const lx = i ? 62 : -62;
    return capsule([[lx, -57], [lx, -46], [lx + (i ? -1 : 1), -40], [lx, -30], [lx, -2]], 6, col) + ellipse(lx, -40, 4.2, 2.4, col, { sw: 1 }) + ellipse(lx, -24, 3.6, 2, col, { sw: 0.9 });
  }));
}
function pendant(c, x, y, col) {
  const w = 18;
  let s = line(x, CEIL, x, y - 22, { sw: 1.1 }) + rect(x - 3.5, y - 24, 7, 6, P.mustard, { sw: 0.9 });
  const d = `M${x - 5} ${y - 18}Q${x - 6} ${y - 8} ${x - w} ${y}H${x + w}Q${x + 6} ${y - 8} ${x + 5} ${y - 18}Z`;
  s += path(d, col, { sw: 1.3 }) + path(`M${x - w} ${y}H${x + w}`, 'none', { sw: 2.2, stroke: mix(col, INK, 0.4) }) + ellipse(x, y + 1, 7, 2.2, c.dark || c.dim ? '#fffbe6' : P.white, { sw: 0.8 });
  return s;
}

// ---- living -------------------------------------------------------------------------
const CX0 = 640, CX1 = 792, CFY = 240; // couch arms and its feet line
const CS = sAt(CFY), CST = CFY - 32 * CS; // seat scale and seat-top y
function couch(c, o) {
  const col = o.couch, lo = mix(col, INK, 0.22), hi = mix(col, P.white, 0.22);
  const x0 = CX0, x1 = CX1, bt = CST - 52;
  let s = '';
  // the back, button-tufted
  s += path(`M${x0 + 8} ${CST}V${bt + 8}Q${x0 + 8} ${bt} ${x0 + 18} ${bt}H${x1 - 18}Q${x1 - 8} ${bt} ${x1 - 8} ${bt + 8}V${CST}Z`, col, { sw: 1.4 });
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const bx = x0 + 22 + i * 14 + (row % 2 ? 7 : 0), by = bt + 10 + row * 12;
    if (bx > x1 - 18) continue;
    s += circle(bx, by, 1.2, lo, { sw: 0.5 });
    if (row < 2) s += line(bx, by, bx + 7, by + 12, { sw: 0.5, op: 0.5 }) + line(bx, by, bx - 7, by + 12, { sw: 0.5, op: 0.5 });
  }
  s += path(`M${x0 + 16} ${bt + 4}Q${(x0 + x1) / 2} ${bt - 2} ${x1 - 16} ${bt + 4}`, 'none', { sw: 1.2, stroke: hi, op: 0.8 });
  // two seat cushions with piped seams
  const mid = (x0 + x1) / 2;
  for (const [a, b] of [[x0 + 18, mid], [mid, x1 - 18]]) {
    s += rect(a, CST - 6, b - a, 16, col, { sw: 1.3, rx: 5 }) + line(a + 4, CST + 5, b - 4, CST + 5, { sw: 0.6, op: 0.55 }) + path(`M${a + 6} ${CST - 4}Q${(a + b) / 2} ${CST - 7} ${b - 6} ${CST - 4}`, 'none', { sw: 1, stroke: hi, op: 0.8 });
  }
  // the base rail and turned feet
  s += rect(x0 + 12, CST + 10, x1 - x0 - 24, CFY - CST - 18, lo, { sw: 1.3 }) + rep(10, i => circle(x0 + 18 + i * 13, CST + 13, 0.9, P.mustard, { sw: 0.3 }));
  for (const fx of [x0 + 16, x1 - 22]) s += path(`M${fx} ${CFY - 8}h6l-1 8h-4z`, P.woodDark, { sw: 0.9 });
  // rolled arms, each with a scroll face
  for (const [ax, dir] of [[x0, 1], [x1, -1]]) {
    const ox = dir > 0 ? ax - 4 : ax - 20;
    s += rect(ox, CST - 22, 24, CFY - CST + 14, col, { sw: 1.4, rx: 7 }) + rect(ox - 3, CST - 28, 30, 14, hi, { sw: 1.3, rx: 7 });
    s += ellipse(ox + 12, CST - 21, 9, 4.5, 'none', { sw: 0.8, op: 0.6 }) + line(ox + 3, CST - 8, ox + 3, CFY - 12, { sw: 0.6, op: 0.5 }) + line(ox + 21, CST - 8, ox + 21, CFY - 12, { sw: 0.6, op: 0.5 });
    s += rep(6, i => circle(ox + 2 + i * 4, CST - 14, 0.8, P.mustard, { sw: 0.3 }));
  }
  // a folded wool throw over the left arm, a cushion in the right corner
  s += path(`M${x0 - 6} ${CST - 26}h30l2 34h-30z`, o.throwCol, { sw: 1.1 }) + rep(3, i => line(x0 - 5, CST - 20 + i * 9, x0 + 25, CST - 20 + i * 9, { sw: 0.8, op: 0.6 })) + rep(4, i => line(x0 - 4 + i * 8, CST + 8, x0 - 4 + i * 8, CST + 12, { sw: 0.7 }));
  s += path(`M${x1 - 46} ${CST - 6}q-3 -22 4 -30q15 -3 22 3q2 16 -3 27z`, o.cushion, { sw: 1.1 }) + path(`M${x1 - 40} ${CST - 18}l12 -8`, 'none', { sw: 0.6, op: 0.5 });
  return s;
}
// an armchair seen side-on: sitter's feet at (x, fy), scale s, facing dir
function armchair(x, fy, s, dir, col) {
  const k = s / 1.6, sy = fy - 32 * s, lo = mix(col, INK, 0.2), hi = mix(col, P.white, 0.25);
  const back = x - dir * 22 * k, front = x + dir * 30 * k;
  const X = v => x + dir * v * k;
  let o = '';
  // the back, leaning a little, with a rolled top
  o += path(`M${X(-26)} ${fy - 8 * k}L${X(-30)} ${sy - 46 * k}Q${X(-28)} ${sy - 58 * k} ${X(-16)} ${sy - 56 * k}Q${X(-12)} ${sy - 44 * k} ${X(-12)} ${sy}Z`, col, { sw: 1.4 });
  o += path(`M${X(-25)} ${sy - 50 * k}Q${X(-20)} ${sy - 54 * k} ${X(-16)} ${sy - 52 * k}`, 'none', { sw: 1, stroke: hi });
  // seat cushion and skirt
  o += rect(Math.min(X(-14), X(30)), sy - 4 * k, 44 * k, 11 * k, hi, { sw: 1.3, rx: 4 * k });
  o += rect(Math.min(X(-26), X(30)), sy + 6 * k, 56 * k, fy - sy - 12 * k, col, { sw: 1.3, rx: 3 * k }) + line(Math.min(X(-24), X(28)), fy - 12 * k, Math.max(X(-24), X(28)), fy - 12 * k, { sw: 0.7, op: 0.5 });
  // the near arm, rolled at the front
  o += path(`M${X(-14)} ${sy - 18 * k}H${X(26)}Q${X(34)} ${sy - 18 * k} ${X(34)} ${sy - 10 * k}Q${X(34)} ${sy - 2 * k} ${X(26)} ${sy - 2 * k}H${X(-14)}Z`, col, { sw: 1.3 }) + circle(X(28), sy - 10 * k, 4 * k, hi, { sw: 0.9 }) + circle(X(28), sy - 10 * k, 1.6 * k, lo, { sw: 0 });
  // short tapered legs
  o += path(`M${X(-22)} ${fy - 7 * k}l${dir * -1 * k} ${7 * k}h${dir * 3 * k}l${dir * 1 * k} ${-7 * k}z`, P.woodDark, { sw: 0.9 }) + path(`M${X(24)} ${fy - 7 * k}l${dir * 1 * k} ${7 * k}h${dir * 3 * k}l${dir * -1 * k} ${-7 * k}z`, P.woodDark, { sw: 0.9 });
  return o;
}
function floorLamp(c, x, col) {
  const top = 64;
  let s = ellipse(x, FY + 1, 11, 3, P.dark, { sw: 1 }) + capsule([[x, FY], [x, top + 10]], 2, P.mustard) + rect(x - 3, top + 8, 6, 4, P.mustard, { sw: 0.7 });
  const d = `M${x - 11} ${top - 14}H${x + 11}L${x + 16} ${top + 10}H${x - 16}Z`;
  s += path(d, c.dark || c.dim ? P.glow : col, { sw: 1.2 }) + line(x - 15, top + 7, x + 15, top + 7, { sw: 0.6, op: 0.5 }) + capsule([[x + 6, top + 10], [x + 6, top + 22]], 0.6, P.mustard) + circle(x + 6, top + 23, 1.3, P.mustard, { sw: 0.5 });
  return s;
}
// an upright piano against the wall, fallboard open, music on the desk, three brass pedals
const PX0 = 852, PX1 = 954;
function piano(c, o) {
  const x0 = PX0, x1 = PX1, w = x1 - x0, top = FY - 108, kb = FY - 60, col = o.piano, lo = mix(col, INK, 0.3), hi = mix(col, P.white, 0.2);
  let s = '';
  // the case: top lid, upper panel with a recessed frame, music desk
  s += rect(x0 - 2, top - 4, w + 4, 6, hi, { sw: 1.2, rx: 1 }) + rect(x0, top + 2, w, kb - top - 12, col, { sw: 1.3 });
  s += rect(x0 + 8, top + 8, w - 16, 26, lo, { sw: 0.9 }) + rect(x0 + 12, top + 12, w - 24, 18, 'none', { sw: 0.6, stroke: hi });
  s += path(`M${x0 + w / 2 - 10} ${top + 21}q10 -8 20 0q-10 8 -20 0z`, 'none', { sw: 0.7, stroke: P.mustard });
  // the sheet music on its ledge
  s += rect(x0 + 18, top + 22, 30, 24, P.white, { sw: 0.8 }) + rect(x0 + 48, top + 22, 30, 24, P.white, { sw: 0.8 }) + rep(4, i => line(x0 + 20, top + 27 + i * 5, x0 + 76, top + 27 + i * 5, { sw: 0.4, op: 0.6 }));
  s += rep(10, i => circle(x0 + 22 + i * 5.6, top + 27 + ((i * 7) % 4) * 5 - 1, 0.7, INK, { sw: 0 }));
  s += rect(x0 + 12, top + 45, w - 24, 4, hi, { sw: 0.9 });
  // cheeks, fallboard, keys
  s += rect(x0 + 4, kb - 12, w - 8, 6, lo, { sw: 1 }) + rect(x0 - 4, kb - 14, 10, 22, col, { sw: 1.2, rx: 2 }) + rect(x1 - 6, kb - 14, 10, 22, col, { sw: 1.2, rx: 2 });
  s += rect(x0 + 6, kb - 6, w - 12, 8, P.white, { sw: 0.9 }) + rep(Math.floor((w - 12) / 2.9), i => line(x0 + 6 + i * 2.9, kb - 6, x0 + 6 + i * 2.9, kb + 2, { sw: 0.3, op: 0.6 }));
  const pat = [1, 1, 0, 1, 1, 1, 0];
  for (let i = 0, kx = x0 + 8; kx < x1 - 9; i++, kx += 2.9) if (pat[i % 7]) s += rect(kx + 1.6, kb - 6, 1.7, 5, INK, { sw: 0 });
  s += rect(x0 + 4, kb + 2, w - 8, 6, col, { sw: 1.1 });
  // the legs under the key bed and the lower panel with pedals
  s += rect(x0 + 4, kb + 8, w - 8, FY - kb - 14, lo, { sw: 1.2 }) + rect(x0 + 12, kb + 14, w - 24, FY - kb - 30, 'none', { sw: 0.6, stroke: hi });
  for (const lx of [x0 + 2, x1 - 10]) s += path(`M${lx} ${kb + 8}h8v6q-2 6 0 12q2 6 -1 12v${FY - kb - 44}h-6v${-(FY - kb - 44)}q-3 -6 -1 -12q2 -6 0 -12z`, col, { sw: 1.1 });
  s += rect(x0 - 2, FY - 6, w + 4, 6, col, { sw: 1.1 });
  s += rep(3, i => rect(x0 + w / 2 - 10 + i * 8, FY - 10, 4, 4, P.mustard, { sw: 0.7, rx: 1 }));
  // on top: a metronome, a framed photo, a stack of music, a small plant
  s += poly([[x0 + 12, top - 4], [x0 + 22, top - 4], [x0 + 19, top - 22], [x0 + 15, top - 22]], P.woodDark, { sw: 1 }) + line(x0 + 17, top - 8, x0 + 20, top - 20, { sw: 0.8, stroke: P.steel });
  s += pr('framed-photo', x0 + 40, top - 4, 1.4) + rect(x0 + 54, top - 9, 22, 5, P.cream, { sw: 0.8 }) + rect(x0 + 56, top - 12, 20, 3, mix(P.sky, P.white, 0.3), { sw: 0.7 }) + pr('plant', x0 + 88, top - 4, 0.7);
  // the bench
  const bs = sAt(236), by = 236 - 32 * bs, bx = (x0 + x1) / 2;
  s += rect(bx - 24, by - 2, 48, 7, col, { sw: 1.2, rx: 1.5 }) + rect(bx - 22, by + 5, 44, 7, lo, { sw: 1 }) + capsule([[bx - 19, by + 10], [bx - 20, 236]], 3, col) + capsule([[bx + 19, by + 10], [bx + 20, 236]], 3, col);
  return s;
}
function living(c, o) {
  let s = '';
  // the window above the couch, framed pictures either side, prints above the piano
  s += windowAt(c, ...WIN.living, { view: o.view, season: o.season, trim: o.trim, shade: 0.3 });
  s += pr('plant', 694, WIN.living[1] + WIN.living[3] + 5, 0.7) + pr('herb-pots', 734, WIN.living[1] + WIN.living[3] + 5, 1.0);
  s += frame(642, 40, 24, 30, mix(P.sky, P.white, 0.3), P.dark) + path('M647 64q6 -16 14 0z', P.blue, { sw: 0.6 }) + circle(654, 52, 3, P.rose, { sw: 0.5 });
  s += frame(645, 76, 18, 22, P.mustard, P.woodDark);
  s += frame(760, 46, 30, 22, mix(P.sea, P.white, 0.2), P.mustard) + path('M765 63l6 -8l5 5l5 -7l5 10z', P.green, { sw: 0.5 });
  s += frame(767, 74, 18, 26, P.white, P.dark) + circle(776, 84, 3, P.woodDark, { sw: 0.5 });
  s += frame(868, 26, 40, 30, mix(P.rose, P.cream, 0.4), P.dark) + path('M873 52q8 -20 16 -6q8 -14 14 6z', P.plum, { sw: 0.5 });
  s += frame(914, 30, 22, 26, mix(P.sky, P.white, 0.2), P.woodDark) + circle(925, 42, 4, P.yellow, { sw: 0.5 });
  // a bookcase between the dining and living ends, books and a few things
  s += bookcase(c, 564, 616, 4);
  s += outlet(828, 200);
  // a kilim under the living room
  s += path(`M600 ${CFY + 2}H880L900 ${CFY + 42}H584Z`, o.rug2, { sw: 1.2 }) + c.clip(path(`M600 ${CFY + 2}H880L900 ${CFY + 42}H584Z`, '#fff', { sw: 0 }), rep(14, i => path(`M${604 + i * 22} ${CFY + 22}l9 -12l9 12l-9 12z`, mix(o.rug2, P.cream, 0.45), { sw: 0.8 })) + rect(580, CFY + 2, 340, 4, mix(o.rug2, INK, 0.3), { sw: 0 }) + rect(580, CFY + 38, 340, 4, mix(o.rug2, INK, 0.3), { sw: 0 }));
  s += couch(c, o);
  s += floorLamp(c, 826, o.lampShade);
  s += piano(c, o);
  s += pr('plant', 976, FY + 4, 2.4);
  s += armchair(612, 262, sAt(262), 1, o.armchair) + armchair(826, 262, sAt(262), -1, o.armchair);
  return s;
}
function bookcase(c, x0, x1, y0) {
  const col = mix(P.woodDark, P.wood, 0.3);
  let s = rect(x0, y0, x1 - x0, FY - y0, col, { sw: 1.3 }) + rect(x0 + 4, y0 + 4, x1 - x0 - 8, FY - y0 - 12, mix(col, INK, 0.35), { sw: 0.8 });
  const rows = 6, rh = (FY - y0 - 14) / rows;
  for (let i = 0; i < rows; i++) {
    const sy = y0 + 4 + (i + 1) * rh;
    s += rect(x0 + 3, sy - 2, x1 - x0 - 6, 3, col, { sw: 0.8 });
    let bx = x0 + 5;
    while (bx < x1 - 8) {
      const bw = c.r.range(2.6, 4.4), bh = c.r.range(rh * 0.62, rh * 0.9);
      if (c.r.chance(0.08) && bx < x1 - 16) { s += rect(bx, sy - 2 - bh * 0.35, bh * 0.9, bh * 0.35, c.r.pick([P.red, P.navy, P.cream]), { sw: 0.5 }); bx += bh * 0.9 + 1; continue; }
      s += rect(bx, sy - 2 - bh, bw, bh, c.r.pick([P.red, P.navy, P.green, P.mustard, P.cream, P.rust, P.slate, P.plum, P.teal, P.white]), { sw: 0.5 });
      bx += bw + 0.3;
    }
  }
  return s;
}

// ---- the room shell -----------------------------------------------------------------
const FRONT = 400;   // the cut edge of the floor, seen only when the camera pulls back (focus 'all')
const SLAB = 24;
// the tile/wood threshold and other floor seams recede toward a vanishing point
const VPX = 500, VPY = 60;
const recede = (x, y) => x + (y - FY) * (x - VPX) / (FY - VPY);
function shell(c, o) {
  const wall = o.wall, trim = o.trim;
  let s = '';
  // the wall, crown moulding, picture rail
  s += rect(-60, CEIL, END + 120, FY - CEIL, wall, { sw: 0 });
  s += rect(-60, CEIL - 2, END + 120, 8, trim, { sw: 1.1 }) + rect(-60, CEIL + 6, END + 120, 4, trim, { sw: 0.9 }) + line(-60, CEIL + 2, END + 60, CEIL + 2, { sw: 0.5, op: 0.5 });
  s += rect(-60, 12, END + 120, 3.5, trim, { sw: 0.9 });
  // the floor: hex tile in the kitchen, oak strip everywhere else
  const floorW = mix(P.wood, P.mustard, 0.22), x2 = recede(378, FRONT);
  s += rect(-60, FY, END + 120, FRONT - FY, floorW, { sw: 0 }) + shade(-60, FY, END + 120, FRONT - FY, 'planks', 0.5);
  const tileP = `M-60 ${FY}H378L${x2.toFixed(1)} ${FRONT}H-60Z`;
  s += path(tileP, mix(P.white, P.gray, 0.32), { sw: 0 }) + c.clip(path(tileP, '#fff', { sw: 0 }), shade(-60, FY, 460, FRONT - FY, 'smalltile', 0.5));
  s += path(`M376 ${FY}L${(x2 - 3).toFixed(1)} ${FRONT}H${(x2 + 3).toFixed(1)}L380 ${FY}Z`, mix(P.wood, P.white, 0.3), { sw: 0.8 });
  // a runner in front of the sink
  s += path(`M176 ${FY + 16}H286L292 ${FY + 40}H170Z`, mix(P.navy, P.slate, 0.3), { sw: 1.1 }) + path(`M182 ${FY + 20}H280L284 ${FY + 36}H178Z`, 'none', { sw: 0.8, stroke: P.cream, dash: '2 2' });
  s += rect(-60, FY - 10, END + 120, 10, trim, { sw: 1.1 }) + line(-60, FY, END + 60, FY, { sw: 1.4 });
  // the far end of the room: the side wall in section
  s += rect(END, CEIL - 300, 80, 1000, mix(P.concrete, P.gray, 0.3), { sw: 1.3 }) + shade(END, CEIL - 300, 80, 1000, 'cross', 0.6);
  return s;
}
// what the pulled-back camera sees beyond the room: the cut floor, the slabs, a slice of the
// neighbours upstairs (their floor and the feet of their furniture) and downstairs (their ceiling)
function section(c, o) {
  const r = c.r, mute = (s, x, y, w, h) => s + rect(x, y, w, h, '#f4ecd8', { sw: 0, op: 0.45 });
  let s = '';
  // upstairs
  const uf = CEIL - SLAB, uw = mix(P.sky, P.white, 0.35);
  let u = rect(-60, uf - 140, END + 120, 140, uw, { sw: 0 }) + rect(-60, uf - 8, END + 120, 8, P.white, { sw: 1 });
  u += rect(90, uf - 70, 70, 70, mix(P.wood, P.sand, 0.2), { sw: 1.2 }) + rep(3, i => rect(96, uf - 66 + i * 21, 58, 18, 'none', { sw: 0.8 }) + circle(125, uf - 57 + i * 21, 1.6, P.mustard, { sw: 0.5 }));
  u += radiator(420, uf, 70, 40, mix(P.white, P.gray, 0.2));
  u += rect(560, uf - 60, 260, 30, mix(P.rose, P.white, 0.2), { sw: 1.2 }) + rep(9, i => line(570 + i * 29, uf - 58, 566 + i * 29, uf - 32, { sw: 0.6, op: 0.4 })) + rect(566, uf - 30, 6, 30, P.woodDark, { sw: 0.9 }) + rect(808, uf - 30, 6, 30, P.woodDark, { sw: 0.9 });
  u += pr('slippers', 640, uf, 1.6) + pr('laundry-hamper', 880, uf, 1.6) + pr('dog-bed', 300, uf, 1.7);
  s += mute(u, -60, uf - 140, END + 120, 140);
  s += rect(-60, uf, END + 120, SLAB, mix(P.concrete, P.gray, 0.3), { sw: 1.3 }) + shade(-60, uf, END + 120, SLAB, 'cross', 0.6) + rep(26, i => rect(-40 + i * 40, uf + 6, 8, 12, mix(P.wood, P.sand, 0.3), { sw: 0.7 }));
  // downstairs
  const dc = FRONT + SLAB, dw = mix(P.rose, P.white, 0.45);
  let d = rect(-60, dc, END + 120, 260, dw, { sw: 0 }) + rect(-60, dc, END + 120, 8, P.white, { sw: 1 }) + rect(-60, dc + 8, END + 120, 3, P.white, { sw: 0.8 });
  for (const [x, , w] of Object.values(WIN)) d += rect(x - 8, dc + 40, w + 16, 200, P.white, { sw: 1.1 }) + c.clip(rect(x, dc + 48, w, 200, '#fff', { sw: 0 }), rect(x, dc + 48, w, 200, c.dark ? '#2d3a5a' : c.T.sky[0], { sw: 0 })) + rect(x, dc + 48, w, 200, 'none', { sw: 1 }) + path(`M${x - 12} ${dc + 34}h${w * 0.4}q-4 60 2 200h${-w * 0.4 - 2}z`, mix(P.plum, P.rose, 0.4), { sw: 1 }) + path(`M${x + w + 12} ${dc + 34}h${-w * 0.4}q4 60 -2 200h${w * 0.4 + 2}z`, mix(P.plum, P.rose, 0.4), { sw: 1 }) + line(x - 16, dc + 34, x + w + 16, dc + 34, { sw: 1.6 });
  d += line(300, dc, 300, dc + 70, { sw: 1 }) + path(`M286 ${dc + 84}Q300 ${dc + 62} 314 ${dc + 84}Z`, c.dark ? P.glow : P.white, { sw: 1.1 });
  d += line(860, dc, 860, dc + 40, { sw: 0.8 }) + pr('hanging-plant', 860, dc + 92, 1.4);
  d += rect(560, dc + 60, 80, 200, mix(P.woodDark, P.wood, 0.3), { sw: 1.2 }) + rep(3, i => rect(566, dc + 66 + i * 34, 68, 30, mix(P.woodDark, INK, 0.3), { sw: 0.7 }) + rep(12, k => rect(568 + k * 5.4, dc + 74 + i * 34, 4, 21, r.pick([P.red, P.navy, P.cream, P.green, P.mustard]), { sw: 0.4 })));
  d += rect(40, dc + 30, 110, 60, P.white, { sw: 1.2 }) + rep(3, i => rect(44 + i * 36, dc + 34, 32, 52, 'none', { sw: 0.8 }));
  s += mute(d, -60, dc, END + 120, 260);
  s += rect(-60, FRONT, END + 120, SLAB, mix(P.concrete, P.gray, 0.3), { sw: 1.3 }) + shade(-60, FRONT, END + 120, SLAB, 'cross', 0.6) + rep(26, i => rect(-40 + i * 40, FRONT + 6, 8, 12, mix(P.wood, P.sand, 0.3), { sw: 0.7 }));
  s += rect(-60, FRONT - 3, END + 120, 4, mix(P.wood, P.woodDark, 0.4), { sw: 1.1 });
  return s;
}
// the front of the room, between the camera and the furniture: seen only when the camera pulls back
function foreground(c, o) {
  let s = '';
  // a low coffee table before the couch with books, a mug and the paper
  const ky = 334, kk = kAt(ky), col = mix(P.woodDark, P.wood, 0.35);
  s += scaled(716, ky, kk, () => rect(-52, -30, 104, 6, col, { sw: 1.2, rx: 1.5 }) + capsule([[-46, -24], [-46, 0]], 3.4, col) + capsule([[46, -24], [46, 0]], 3.4, col) + rect(-44, -12, 88, 3, col, { sw: 0.8 })
    + pr('book', -30, -30, 0.9) + pr('mug', -8, -30, 0.9) + pr('newspaper', 24, -30, 1.2) + rect(-40, -16, 30, 4, P.navy, { sw: 0.6 }) + rect(-36, -20, 24, 4, P.red, { sw: 0.6 }));
  // the cat's bowls by the fridge, a pouf, a guitar laid by the piano, slippers by the couch
  s += pr('cat-bowl', 150, 262, 2.2) + pr('cat-bowl', 168, 263, 2.2);
  // a leather pouf, slippers by the couch, a stack of books on the floor by the piano
  const pk = kAt(352);
  s += scaled(566, 352, pk, () => ellipse(0, -4, 22, 5, mix(o.couch, INK, 0.25), { sw: 1.1 }) + path('M-22 -4V-20Q0 -26 22 -20V-4Z', o.couch, { sw: 1.2 }) + ellipse(0, -21, 22, 5, mix(o.couch, P.white, 0.18), { sw: 1.2 }) + rep(5, i => line(-18 + i * 9, -17, -18 + i * 9, -6, { sw: 0.6, op: 0.5 })));
  s += pr('slippers', 640, 300, 1.9);
  s += scaled(920, 344, kAt(344), () => rep(6, i => rect(-15 + (i % 2) * 3 - (i % 3), -6 - i * 6, 30 - (i % 3) * 3, 6, [P.navy, P.cream, P.red, P.green, P.mustard, P.slate][i], { sw: 0.9 })) + pr('mug', 2, -36, 0.9));
  return s;
}
// light: morning shafts from the windows onto the floor, lamps after dark
function light(c, o) {
  let s = '';
  const sun = { dawn: 0.6, morning: 1, afternoon: 0.7 }[c.t];
  if (sun && c.wx !== 'rain' && c.wx !== 'gray' && c.wx !== 'snow') {
    const sk = c.t === 'afternoon' ? -1 : 1;
    for (const [x, y, w, h] of Object.values(WIN)) {
      const f0 = FY + 8, f1 = FY + 70;
      s += poly([[x, y + h], [x + w, y + h], [x + w + sk * 70, f1], [x + sk * 70, f1]], '#fff4c8', { sw: 0, op: 0.12 * sun });
      s += poly([[x + sk * 26, f0], [x + w + sk * 26, f0], [x + w + sk * 74, f1], [x + sk * 74, f1]], '#fff2b8', { sw: 0, op: 0.4 * sun });
    }
  }
  return s;
}

// ---- the base --------------------------------------------------------------------
function draw(c) {
  c.noTint = true;
  const o = def(c, {
    focus: 'all', flip: false, palette: 'cream', view: 'brick', season: 'fall',
    couch: mix(P.rust, P.woodDark, 0.38), armchair: P.mustard, piano: mix(P.woodDark, INK, 0.35),
    doorCol: mix(P.green, P.dark, 0.45), cab: P.white, counterTop: mix(P.wood, P.sand, 0.35),
    tableCol: P.wood, chairCol: mix(P.woodDark, INK, 0.25), lampCol: mix(P.green, P.dark, 0.1),
    rug: mix(P.red, P.plum, 0.35), rug2: mix(P.rust, P.mustard, 0.3), throwCol: mix(P.cream, P.sand, 0.4), cushion: P.teal,
    lampShade: P.cream, coat: mix(P.olive, P.wood, 0.45), towel: P.red, radiatorCol: mix(P.white, P.cream, 0.5),
    table: ['salt-and-pepper'],
  });
  o.wall = WALLS[o.palette] || (typeof o.palette === 'string' && o.palette[0] === '#' ? o.palette : WALLS.cream);
  o.trim = P.white;
  const [vx, vy, vw] = VIEW[o.focus] || VIEW.all, k = 400 / vw;
  const map = (x, y) => [+((x - vx) * k).toFixed(1), +((y - vy) * k).toFixed(1)];
  // lights after dark go above everything, through the same window (and mirror)
  const tf = (s) => g(g(s, { tf: `translate(${(-vx * k).toFixed(2)} ${(-vy * k).toFixed(2)}) scale(${k.toFixed(4)})` }), { tf: o.flip ? 'translate(400 0) scale(-1 1)' : null });
  if (c.dark || c.dim) {
    c.glow(tf(ellipse(TX, 150, 90, 90, P.glow, { sw: 0, op: 0.18 }) + ellipse(TX, TT, 70, 14, P.glow, { sw: 0, op: 0.35 }) + ellipse(826, 120, 60, 80, P.glow, { sw: 0, op: 0.2 })));
    c.lit(tf(path(`M${TX - 18} 82H${TX + 18}L${TX + 10} 86H${TX - 10}Z`, '#fffbe6', { sw: 0 })));
  }
  const world = () => (o.focus === 'all' ? section(c, o) : '') + shell(c, o) + light(c, o) + door(c, o) + hooks(c, o) + kitchen(c, o) + dining(c, o) + living(c, o) + (o.focus === 'all' ? foreground(c, o) : '');
  const front = () => tableEnds(c, o);
  const wrap = fn => {
    const s = scaled(-vx * k, -vy * k, k, fn);
    return o.flip ? g(s, { tf: 'translate(400 0) scale(-1 1)' }) : s;
  };
  // slots in world units, then mapped through the window
  const W = {
    'at-door': { x: 40, y: 232, s: sAt(232), face: 2 },
    'at-hooks': { x: 92, y: 236, s: sAt(236), face: -1 },
    'at-fridge': { x: 184, y: 236, s: sAt(236), face: -1 },
    'at-sink': { x: 223, y: 230, s: sAt(230), face: 2 },
    'at-stove': { x: 325, y: 230, s: sAt(230), face: 2 },
    'table-left': { x: 372, y: TY + 4, s: sAt(TY + 4), seat: true, face: 1 },
    'table-right': { x: 538, y: TY + 4, s: sAt(TY + 4), seat: true, face: -1 },
    'at-window': { x: 455, y: 232, s: sAt(232), face: 2 },
    'at-bookcase': { x: 600, y: 236, s: sAt(236), face: 2 },
    'couch-left': { x: 686, y: CFY, s: CS, seat: true, face: 0 },
    'couch-right': { x: 748, y: CFY, s: CS, seat: true, face: 0 },
    // an animal lies on the right-hand cushion (the stage draws animals 26 left of the slot)
    'on-couch': { x: 768, y: CST - 4, s: CS, face: 0 },
    'armchair-left': { x: 612, y: 262, s: sAt(262), seat: true, face: 1 },
    'armchair-right': { x: 826, y: 262, s: sAt(262), seat: true, face: -1 },
    'at-piano': { x: (PX0 + PX1) / 2, y: 236, s: sAt(236), seat: true, face: 2, cut: 236 - 32 * sAt(236) + 3 },
  };
  // the standard slots sit across the window, near and back
  const fy = o.focus === 'all' ? 372 : 284, by = o.focus === 'all' ? 290 : 240;
  const std = {
    left: { x: vx + vw * 0.28, y: fy }, center: { x: vx + vw * 0.5, y: fy + 4 }, right: { x: vx + vw * 0.72, y: fy },
    'back-left': { x: vx + vw * 0.24, y: by }, 'back-center': { x: vx + vw * 0.52, y: by + 2 }, 'back-right': { x: vx + vw * 0.78, y: by },
  };
  if (o.focus === 'living') { std.center.x = vx + 210; std['back-center'].x = vx + 214; }
  if (o.focus === 'kitchen') { std['back-left'] = { x: 92, y: 238 }; std['back-center'] = { x: 184, y: 240 }; std['back-right'] = { x: 270, y: 238 }; }
  if (o.focus === 'dining') { std.left.x = 318; std.right.x = 596; std['back-left'] = { x: 330, y: 236 }; std['back-center'] = { x: 600, y: 238 }; std['back-right'] = { x: 640, y: 290 }; }
  for (const v of Object.values(std)) v.s = sAt(v.y);
  const slots = {};
  const put = (name, v) => {
    const [x, y] = map(v.x, v.y), out = { ...v, x, y, s: +(v.s * k).toFixed(3) };
    if (v.cut != null) out.cut = map(0, v.cut)[1];
    if (o.flip) { out.x = 400 - x; if (out.face === 1 || out.face === -1) out.face = -out.face; }
    slots[name] = out;
  };
  for (const [n, v] of Object.entries(std)) put(n, v);
  for (const [n, v] of Object.entries(W)) { const [x] = map(v.x, v.y); if (o.focus === 'all' || (x > -10 && x < 410)) put(n, v); }
  // a few spots for visitors (it is a home): far to near
  const crowd = [];
  for (const p of [{ x: 150, y: 238 }, { x: 600, y: 240 }, { x: 340, y: 250 }, { x: 880, y: 262 }, { x: 260, y: 282 }, { x: 700, y: 290 }]) {
    const [x, y] = map(p.x, p.y);
    if (x < -10 || x > 410 || y > 310) continue;
    crowd.push({ x: o.flip ? 400 - x : x, y, s: +(sAt(p.y) * k).toFixed(3) });
  }
  return { back: wrap(world), front: wrap(front), slots, crowd };
}

export const bases = {
  'open-plan-apartment': { label: 'Open-plan prewar apartment (kitchen, dining, living)', draw },
};

export const locations = [
  { id: 'prewar-open-plan', name: 'Open-plan prewar apartment', hood: 'Brooklyn', borough: 'Brooklyn', base: 'open-plan-apartment',
    opts: { palette: 'cream', view: 'brick', season: 'fall', table: ['cream-cheese-tub', 'salt-and-pepper'] }, tags: ['home'] },
  { id: 'prewar-open-plan-sage', name: 'Prewar walk-up, sage walls, tree view', hood: 'Brooklyn', borough: 'Brooklyn', base: 'open-plan-apartment',
    opts: { palette: 'sage', view: 'trees', flip: true, doorCol: mix(P.red, P.woodDark, 0.4), cab: mix(P.sage, P.white, 0.35), lampCol: P.mustard, rug: mix(P.navy, P.teal, 0.3), cushion: P.mustard, towel: P.blue }, tags: ['home'] },
  { id: 'prewar-open-plan-terracotta', name: 'Parlor-floor apartment across from the brownstones', hood: 'Brooklyn', borough: 'Brooklyn', base: 'open-plan-apartment',
    opts: { palette: 'terracotta', view: 'brownstones', doorCol: P.navy, cab: mix(P.navy, P.slate, 0.3), counterTop: P.white, tableCol: mix(P.woodDark, P.wood, 0.4), lampCol: P.white, rug2: mix(P.teal, P.sea, 0.3), cushion: P.rose, throwCol: P.olive, piano: P.dark }, tags: ['home'] },
];
