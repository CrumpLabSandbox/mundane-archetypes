// home.js — inside the apartment: bedroom, kitchen, table, couch, bathroom. See dev/SCENES.md.
import { P, INK, rect, circle, ellipse, path, poly, line, text, g, capsule, shade, pat, mix, sky, pool, scaled } from '../ink.js';
import { person, head, baby, animal } from '../figure.js';
import { prop, PROPS } from '../props.js';

// ---- shared bits ----------------------------------------------------------
const kindOf = (c, list) => (list.includes(c.o.kind) ? c.o.kind : c.r.pick(list));
const rot = (deg, x, y, inner) => g(inner, { tf: `rotate(${deg} ${x} ${y})` });
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
// draw it, and after dark draw it again above the tint at full brightness
const lite = (c, svg) => { if (c.dark) c.lit(svg); return svg; };
const folks = c => c.comp.filter(k => k.look && k.kind !== 'baby');
const pets = c => c.comp.filter(k => !k.look);
const infantOf = c => c.comp.find(k => k.kind === 'baby');
const has = name => !!(name && PROPS[name]);
const small = name => has(name) && PROPS[name].h < 20 && !PROPS[name].ground;
const WALLS = [mix(P.cream, P.sage, 0.35), mix(P.cream, P.rose, 0.35), mix(P.cream, P.sky, 0.45), P.cream, mix(P.sand, P.mustard, 0.25), mix(P.cream, P.sea, 0.3)];
const steam = (x, y, n = 3, h = 22) => rep(n, i => path(`M${x + i * 7} ${y}q-4 ${-h / 4} 0 ${-h / 2}t0 ${-h / 2}`, 'none', { sw: 1, stroke: P.white, op: 0.9 }));
const flame = (x, y, k = 1) => path(`M${x - 4 * k} ${y}Q${x - 5 * k} ${y - 6 * k} ${x} ${y - 11 * k}Q${x + 5 * k} ${y - 6 * k} ${x + 4 * k} ${y}Z`, P.sky, { sw: 1 }) + path(`M${x - 1.8 * k} ${y}Q${x - 2 * k} ${y - 3 * k} ${x} ${y - 6 * k}Q${x + 2 * k} ${y - 3 * k} ${x + 1.8 * k} ${y}Z`, P.blue, { sw: 0 });

// wood floor from y down, with a baseboard
function floor(c, y, col = P.wood, o = {}) {
  let s = rect(0, y, 400, 300 - y, col, { sw: 0 }) + shade(0, y, 400, 300 - y, o.pat || 'planks', 0.55);
  s += rect(0, y - 7, 400, 7, o.base || P.white, { sw: 1.2 }) + line(0, y, 400, y, { sw: 1.4 });
  return s;
}
// a cast-iron radiator, feet at y
function radiator(x, y, w, h, col = mix(P.steel, P.white, 0.3)) {
  let s = rect(x + 3, y - 4, w - 6, 4, P.dark, { sw: 1 });
  const n = Math.max(4, Math.round(w / 7)), cw = w / n;
  for (let i = 0; i < n; i++) s += rect(x + i * cw, y - h, cw, h - 3, col, { rx: cw / 2, sw: 1.1 }) + line(x + i * cw + cw / 2, y - h + 5, x + i * cw + cw / 2, y - 8, { sw: 0.6, op: 0.4 });
  s += rect(x - 2, y - h * 0.82, w + 4, 4, col, { rx: 2, sw: 1 });
  s += capsule([[x + w, y - 10], [x + w + 8, y - 10]], 3, P.steel) + circle(x + w + 10, y - 10, 3.4, P.red, { sw: 1 });
  return s;
}
// a double-hung window with sky, a child window guard, optional shade, curtains or AC
// sky through a window, with our own rooftops so lit windows can skip the x ranges in `avoid`
// (figures standing in front of the glass), since lit things are drawn above everything.
function view(c, x, y, w, h, avoid = []) {
  const r = c.r;
  let s = sky(c, x, y, w, h, { skyline: false }), b = '';
  const base = mix(c.T.sky[1], P.slate, c.dark ? 0.75 : 0.45);
  for (let bx = x - r.int(2, 14); bx < x + w;) {
    const bw = r.range(18, 34), bh = r.range(h * 0.14, h * 0.48), by = y + h - bh, col = mix(base, r.pick([P.brick, P.sand, P.slate]), 0.25);
    b += rect(bx, by, bw, bh + 2, col, { sw: 1.2 });
    if (bh > h * 0.3 && r.chance(0.3)) { const tx = bx + bw * 0.3; b += line(tx, by, tx, by - 4, { sw: 1 }) + line(tx + 7, by, tx + 7, by - 4, { sw: 1 }) + rect(tx - 1, by - 11, 9, 7, mix(col, P.wood, 0.5), { sw: 1 }) + poly([[tx - 2, by - 11], [tx + 3.5, by - 15], [tx + 9, by - 11]], mix(col, P.dark, 0.4), { sw: 1 }); }
    for (let wy = by + 4; wy < y + h - 4; wy += 7) for (let wx = bx + 3; wx < bx + bw - 4; wx += 6) {
      const on = r.chance(c.dark ? 0.42 : 0.1), hid = avoid.some(([a, z]) => wx + 3 > a && wx < z) || wx < x + 1 || wx + 3 > x + w - 1;
      if (c.dark && on && !hid) c.lit(rect(wx, wy, 3, 4, P.glow, { sw: 0 }));
      else b += rect(wx, wy, 3, 4, on && c.dark ? mix(P.glow, col, 0.4) : mix(col, INK, 0.3), { sw: 0 });
    }
    bx += bw;
  }
  return s + c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), b);
}
// soft lamplight after dark: three stacked pools
const lamplight = (c, x, y, k = 1, col = P.glow) => { pool(c, x, y, 22 * k, 18 * k, col, 0.2); pool(c, x, y + 6 * k, 50 * k, 38 * k, col, 0.1); pool(c, x, y + 12 * k, 84 * k, 56 * k, col, 0.05); };
// a double-hung window with sky, a child window guard, optional shade, curtains or AC
function homeWindow(c, x, y, w, h, o = {}) {
  const { r } = c;
  const avoid = [...(o.avoid || []), ...(o.curtain ? [[x - 20, x + w * 0.24], [x + w * 0.76, x + w + 20]] : []), ...(o.ac ? [[x + w / 2 - 34, x + w / 2 + 34]] : [])];
  let s = view(c, x, y, w, h, avoid);
  const mid = y + h * 0.5;
  s += rect(x - 6, y - 6, w + 12, h + 12, 'none', { sw: 0 });
  s += rect(x, y, w, h, 'none', { sw: 5, stroke: o.trim || P.white }) + rect(x - 3, y - 3, w + 6, h + 6, 'none', { sw: 1.3 }) + rect(x + 3, y + 3, w - 6, h - 6, 'none', { sw: 1 });
  s += rect(x, mid - 3, w, 6, o.trim || P.white, { sw: 1.1 });
  if (o.shade !== false && r.chance(0.6)) {
    const d = h * r.range(0.15, 0.45);
    s += rect(x + 2, y + 2, w - 4, d, o.shadeCol || P.cream, { sw: 1 }) + line(x + 2, y + d - 2, x + w - 2, y + d - 2, { sw: 0.7, op: 0.5 }) + circle(x + w / 2, y + d + 5, 2, P.white, { sw: 0.8 }) + line(x + w / 2, y + d + 2, x + w / 2, y + d, { sw: 0.7 });
  }
  if (o.ac) s += prop('ac', x + w / 2, mid + 3 + 14.6 * Math.min(2.6, w / 30), Math.min(2.6, w / 30));
  else if (o.guard !== false) {
    // child window guard across the lower sash
    const gy = mid + 6, gh = h * 0.5 - 10;
    s += line(x + 4, gy + 4, x + w - 4, gy + 4, { sw: 1.6, stroke: P.dark });
    for (let gx = x + 8; gx < x + w - 4; gx += 9) s += line(gx, gy + 4, gx, gy + gh, { sw: 1.4, stroke: P.dark });
  }
  s += rect(x - 9, y + h + 1, w + 18, 6, o.trim || P.white, { sw: 1.3 });
  if (o.curtain) {
    const cc = o.curtain;
    s += line(x - 16, y - 12, x + w + 16, y - 12, { sw: 2.2 });
    s += path(`M${x - 14} ${y - 12}h${w * 0.24}q-6 ${h * 0.5} 4 ${h + 14}h${-w * 0.24 - 6}Z`, cc, { sw: 1.3 }) + path(`M${x + w + 14} ${y - 12}h${-w * 0.24}q6 ${h * 0.5} -4 ${h + 14}h${w * 0.24 + 6}Z`, cc, { sw: 1.3 });
    s += line(x - 6, y - 8, x - 8, y + h, { sw: 0.6, op: 0.4 }) + line(x + w + 6, y - 8, x + w + 8, y + h, { sw: 0.6, op: 0.4 });
  }
  return s;
}
const outlet = (x, y) => rect(x - 3.5, y - 5, 7, 10, P.white, { rx: 1, sw: 0.9 }) + line(x - 1.2, y - 3, x - 1.2, y - 1, { sw: 0.7 }) + line(x + 1.2, y - 3, x + 1.2, y - 1, { sw: 0.7 }) + line(x - 1.2, y + 1.5, x - 1.2, y + 3.5, { sw: 0.7 }) + line(x + 1.2, y + 1.5, x + 1.2, y + 3.5, { sw: 0.7 });
const frame = (x, y, w, h, inner = P.sky, col = P.woodDark) => rect(x, y, w, h, col, { sw: 1.2 }) + rect(x + 3, y + 3, w - 6, h - 6, inner, { sw: 0.8 });
// a framed photo with two heads in it
const photo = (c, x, y, w, h) => {
  const a = c.extra(), b = c.extra();
  return frame(x, y, w, h, mix(P.sky, P.white, 0.4), c.r.pick([P.woodDark, P.mustard, P.dark]))
    + scaled(x + w * 0.36, y + h * 0.55, h / 42, () => head(a, 0, 0, 'front')) + scaled(x + w * 0.66, y + h * 0.58, h / 46, () => head(b, 0, 0, 'front'))
    + rect(x + 3, y + h - 8, w - 6, 5, mix(c.r.pick([P.olive, P.teal, P.rust]), P.white, 0.2), { sw: 0 }) + rect(x + 3, y + 3, w - 6, h - 6, 'none', { sw: 0.8 });
};
// a wall calendar from the corner business, month grid and a picture
const calendar = (c, x, y, w = 26, h = 36) => {
  const top = c.r.pick([P.red, P.green, P.blue, P.mustard]);
  let s = line(x + w / 2, y - 4, x + w / 2, y, { sw: 0.8 }) + rect(x, y, w, h, P.white, { sw: 1 }) + rect(x + 2, y + 2, w - 4, h * 0.42, top, { sw: 0.7 });
  s += text(x + w / 2, y + h * 0.42 + 6, c.r.pick(['GOLDEN WOK', 'LA ISLA', 'SUNRISE DELI', 'LUCKY PHARMACY', 'NEW CHINA', 'ACE HARDWARE']), { size: 4, weight: 'bold' });
  for (let i = 0; i < 4; i++) s += line(x + 3, y + h * 0.42 + 10 + i * 4.5, x + w - 3, y + h * 0.42 + 10 + i * 4.5, { sw: 0.5, op: 0.45 });
  return s;
};
// a little bedside or table lamp. Lit after dark when on.
function tableLamp(c, x, y, s, col, on) {
  const shadeP = [[x - 7 * s, y - 30 * s], [x + 7 * s, y - 30 * s], [x + 11 * s, y - 17 * s], [x - 11 * s, y - 17 * s]];
  let o = ellipse(x, y - 1.5 * s, 7 * s, 1.8 * s, P.dark, { sw: 1 }) + capsule([[x, y - 2 * s], [x, y - 18 * s]], 1.6 * s, P.mustard);
  o += path(`M${x - 5 * s} ${y - 2 * s}Q${x - 9 * s} ${y - 10 * s} ${x} ${y - 12 * s}Q${x + 9 * s} ${y - 10 * s} ${x + 5 * s} ${y - 2 * s}Z`, col, { sw: 1.2 });
  o += poly(shadeP, on && c.dark ? P.glow : P.cream, { sw: 1.2 }) + line(x - 10 * s, y - 19 * s, x + 10 * s, y - 19 * s, { sw: 0.6, op: 0.4 });
  if (on && c.dark) { c.lit(poly(shadeP, P.glow, { sw: 1.2 })); lamplight(c, x, y - 20 * s, s * 0.9); }
  return o;
}
// a head lying on a pillow, face up (view 'side') or toward us on its side ('front'). Top of the head points left.
const lyingHead = (L, x, y, s, view = 'side') => rot(view === 'side' ? -90 : -72, x, y, scaled(x, y, s, () => head(L, 0, 0, view)));
// a bare arm from a to b to hand c, in a sleeve colour
const arm = (pts, w, col, L) => capsule(pts, w, col) + circle(pts[pts.length - 1][0], pts[pts.length - 1][1], w * 0.55, L.skin, { sw: 1.2 });

// ---- bedroom --------------------------------------------------------------
// pose lie | sit | stand | reach; prop on the nightstand (default alarm); with child = bedtime
function bedroom(c) {
  const { r, o, hero } = c;
  const pose = ['lie', 'sit', 'stand', 'reach'].includes(o.pose) ? o.pose : o.pose === 'crouch' || o.pose === 'bend' || o.pose === 'lean' ? 'stand' : r.pick(['lie', 'lie', 'sit']);
  const wall = r.pick(WALLS), quilt = r.pick([P.plum, P.teal, P.rust, P.navy, P.olive, P.rose, P.blue]);
  const kid = c.comp.find(k => k.kind === 'child'), infant = infantOf(c), others = folks(c).filter(k => k !== kid);
  const thing = o.prop || 'alarm';
  const MT = 202, bx0 = 112, bx1 = 334; // mattress top, bed left/right
  const reach = pose === 'reach', sitFace = kid ? 0 : r.pick([0, 1, -1]), standFace = reach ? -1 : r.pick([1, -1, 0]);
  const heroX = pose === 'sit' ? (kid ? 236 : r.int(200, 236)) : reach ? 132 : r.int(200, 250);
  const avoid = pose === 'lie' ? [[heroX - 0, heroX - 0]] : [[heroX - 40, heroX + 40], ...folks(c).map((k, i) => [heroX - 110, heroX + 110])];
  let s = rect(0, 0, 400, 250, wall, { sw: 0 });
  s += line(0, 28, 400, 28, { sw: 1.2 }) + line(0, 32, 400, 32, { sw: 0.7, op: 0.5 });
  // a crack in the plaster
  s += path(`M${r.int(290, 360)} 0l-6 8l4 6l-8 10`, 'none', { sw: 0.7, op: 0.5 });
  const ac = c.wx === 'heat' || (c.t !== 'late' && r.chance(0.15));
  s += homeWindow(c, 172, 44, 100, 104, { ac, avoid: pose === 'lie' ? [[150, 200]] : avoid, curtain: r.chance(0.6) ? r.pick([P.cream, P.rose, P.sage, P.sky]) : null });
  s += photo(c, 290, 78, 34, 28);
  if (r.chance(0.5)) s += frame(126, 60, 24, 32, r.pick([P.rose, P.sea, P.mustard]), P.dark) + path('M130 86l6-10l4 6l3-4l4 8z', P.white, { sw: 0.6 });
  s += floor(c, 246, r.pick([P.wood, mix(P.wood, P.sand, 0.35), P.woodDark]));
  // rug by the bed
  s += ellipse(220, 272, 110, 13, r.pick([P.rose, P.sage, P.sand, P.sky]), { sw: 1.2 }) + ellipse(220, 272, 96, 9, 'none', { sw: 0.7, op: 0.5, dash: '3 2' });
  // radiator by the foot of the bed, with socks drying
  s += radiator(340, 246, 50, 50);
  if (r.chance(0.6)) s += path('M352 200v14q0 4 5 4h4v-6h-3v-12z', r.pick([P.white, P.gray, P.red]), { sw: 1 }) + path('M366 200v12q0 4 5 4h4v-5h-3v-11z', r.pick([P.white, P.navy]), { sw: 1 });
  s += outlet(38, 226);
  // nightstand
  const ns = 62, nw = 46, nt = 206;
  s += rect(ns, nt, nw, 40, r.pick([P.woodDark, P.white, P.wood]), { sw: 1.4 }) + rect(ns - 2, nt - 3, nw + 4, 5, P.woodDark, { rx: 1, sw: 1.2 });
  s += rect(ns + 5, nt + 7, nw - 10, 12, 'none', { sw: 1 }) + circle(ns + nw / 2, nt + 13, 1.8, P.mustard, { sw: 0.8 }) + rect(ns + 3, nt + 38, 4, 4, P.dark, { sw: 0.8 }) + rect(ns + nw - 7, nt + 38, 4, 4, P.dark, { sw: 0.8 });
  // lamp on or off: off when the only light is a phone in bed
  const phoneLight = pose === 'lie' && thing === 'phone';
  const lampOn = c.dark && (!phoneLight || r.chance(0.25)) && !(c.t === 'late' && pose === 'lie' && r.chance(0.6));
  s += tableLamp(c, ns + 13, nt - 2, 1.5, r.pick([P.teal, P.rose, P.mustard, P.white]), lampOn);
  // charger cord from the outlet up to the nightstand
  s += path(`M38 230Q46 250 ${ns + 4} 236`, 'none', { sw: 1, stroke: P.white });
  s += rect(ns + 18, nt - 8, 6, 8, mix(P.sky, P.white, 0.5), { sw: 0.9, op: 0.9 }) + line(ns + 19, nt - 4, ns + 23, nt - 4, { sw: 0.5, op: 0.5 });
  // the prop on the nightstand, unless it is in the hero's hands
  const inHand = pose === 'stand' || (pose === 'sit' && thing !== 'alarm') || (pose === 'lie' && ['phone', 'book', 'remote', 'glasses', 'laptop', 'notebook', 'towel'].includes(thing));
  const onStand = !inHand && small(thing), onFloor = !inHand && has(thing) && !small(thing);
  if (onStand) {
    const ps = Math.min(2.4, 22 / PROPS[thing].w);
    const pd = prop(thing, ns + 34, nt - 0.5, ps);
    s += thing === 'alarm' && c.dark ? lite(c, pd) : pd;
    if (thing === 'alarm' && c.dark) pool(c, ns + 34, nt - 7, 18, 10, '#ff8a70', 0.35);
  }
  if (!onStand && thing !== 'alarm') s += prop('alarm', ns + 36, nt - 0.5, 1.8);
  // bed: headboard, frame, mattress
  const head0 = r.pick(['wood', 'metal']);
  if (head0 === 'wood') s += rect(bx0 - 6, MT - 64, 14, 112, P.woodDark, { rx: 5, sw: 1.4 }) + rect(bx0 - 3, MT - 58, 8, 50, 'none', { sw: 0.7, op: 0.5 });
  else s += capsule([[bx0 - 2, MT + 46], [bx0 - 2, MT - 58]], 4, P.dark) + capsule([[bx0 + 6, MT + 46], [bx0 + 6, MT - 50]], 3, P.dark) + capsule([[bx0 - 2, MT - 40], [bx0 + 6, MT - 36]], 2, P.dark) + capsule([[bx0 - 2, MT - 20], [bx0 + 6, MT - 18]], 2, P.dark);
  s += rect(bx0, MT + 22, bx1 - bx0, 14, P.woodDark, { sw: 1.4 }) + rect(bx0 + 4, MT + 36, 6, 9, P.woodDark, { sw: 1.2 }) + rect(bx1 - 10, MT + 36, 6, 9, P.woodDark, { sw: 1.2 });
  s += rect(bx0, MT, bx1 - bx0, 24, P.white, { rx: 4, sw: 1.4 }) + line(bx0 + 4, MT + 12, bx1 - 4, MT + 12, { sw: 0.6, op: 0.35, dash: '2 3' });
  s += rect(bx1 - 2, MT - 30, 10, 76, head0 === 'wood' ? P.woodDark : 'none', { rx: 4, sw: head0 === 'wood' ? 1.4 : 0 });
  if (head0 === 'metal') s += capsule([[bx1 + 2, MT + 46], [bx1 + 2, MT - 26]], 4, P.dark);
  // under the bed: a storage bin, a shoe
  s += rect(bx0 + 30, MT + 36, 50, 9, mix(P.sky, P.white, 0.4), { sw: 1, op: 0.9 }) + ellipse(bx0 + 120, MT + 42, 9, 3, P.dark, { sw: 1 });

  // who is in the bed
  const pillow = (x, y) => ellipse(x, y, 26, 9, P.white, { sw: 1.4 }) + path(`M${x - 18} ${y - 2}q8 4 16 0`, 'none', { sw: 0.6, op: 0.4 });
  const blanket = (x0, x1, lift, col, hem = 24) => {
    const t = MT - lift;
    let b = path(`M${x0} ${MT + hem}L${x0} ${t + 6}Q${x0 + 6} ${t - 4} ${x0 + 24} ${t - 2}Q${x0 + 60} ${t - 10} ${x0 + 84} ${t - 4}Q${x0 + 110} ${t + 2} ${x0 + 130} ${t - 6}Q${x0 + 150} ${t - 10} ${x1 - 8} ${t + 2}Q${x1 + 4} ${t + 6} ${x1 + 4} ${MT + 10}L${x1 + 4} ${MT + hem}Q${(x0 + x1) / 2} ${MT + hem + 5} ${x0} ${MT + hem}Z`, col, { sw: 1.4 });
    b += '';
    b += path(`M${x0} ${t + 6}Q${x0 + 6} ${t - 4} ${x0 + 24} ${t - 2}L${x0 + 26} ${t + 8}Q${x0 + 12} ${t + 8} ${x0 + 2} ${t + 14}Z`, P.white, { sw: 1.1 });
    b += path(`M${x0 + 40} ${MT + 4}q30 6 60 -2M${x0 + 110} ${MT + 8}q24 6 50 0`, 'none', { sw: 0.7, op: 0.45 });
    return b;
  };
  const sleeper = (L, hx, hy, hs, lift, col, view) => pillow(hx - 4, hy + 9) + lyingHead(L, hx, hy, hs, view) + blanket(hx + 14, bx1, lift, col);
  let bed = '';
  const heroLies = pose === 'lie';
  const hs = 2.0, hx = 152, hy = MT - 12;
  if (heroLies) {
    // someone sleeping beside, further back
    const mate = others[0] || kid;
    if (mate) bed += pillow(hx + 6, hy + 1) + lyingHead(mate.look, hx + 10, hy - 9, mate.kind === 'child' ? 1.5 : 1.8, 'front') + blanket(hx + 24, bx1, 30, mix(quilt, P.white, 0.25), 10);
    bed += sleeper(hero, hx, hy, hs, 22, quilt, r.chance(0.55) ? 'side' : 'front');
  } else if (kid) {
    bed += sleeper(kid.look, hx, hy + 2, 1.5, 16, mix(r.pick([P.sky, P.mustard, P.rose]), P.white, 0.2), 'side');
    bed += rect(hx + 50, MT - 18, 16, 14, P.mustard, { rx: 5, sw: 1.1 }) + circle(hx + 52, MT - 20, 4, P.mustard, { sw: 1.1 }) + circle(hx + 64, MT - 20, 4, P.mustard, { sw: 1.1 }) + circle(hx + 58, MT - 15, 1, INK, { sw: 0 });
  } else {
    // a made-ish bed: pillows and the quilt pulled up
    bed += pillow(hx - 4, hy + 9) + pillow(hx + 8, hy + 4) + blanket(hx + 6, bx1, 6, quilt);
  }
  s += bed;
  // pets curled at the foot of the bed
  pets(c).forEach((p, i) => { s += animal(p.kind, 290 - i * 34, MT - (heroLies ? 18 : 6), p.kind === 'cat' ? 1.3 : 1.2, p.color, true); });
  if (infant && heroLies) s += baby(infant.look, hx + 44, MT - 28, 1.7);

  // the hero, out of bed
  const L = hero;
  if (heroLies) {
    const sx = hx + 24, sy = MT - 18; // shoulder under the blanket edge
    if (thing === 'phone' || thing === 'book' || thing === 'remote' || thing === 'glasses' || thing === 'notebook') {
      const hand = [hx + 26, MT - 66];
      s += arm([[sx, sy], [sx + 22, MT - 40], hand], 9, L.top, L);
      const pd = prop(thing, hand[0] - 2, hand[1] + 10, thing === 'book' || thing === 'notebook' ? 2.2 : 2.4);
      if (thing === 'phone' && c.dark) { s += lite(c, pd); pool(c, hand[0] - 10, hand[1] + 30, 34, 28, '#cdeef2', 0.28); pool(c, hand[0] - 10, hand[1] + 30, 16, 14, '#cdeef2', 0.2); }
      else s += pd;
      s += circle(hand[0], hand[1], 5, L.skin, { sw: 1.2 });
    } else if (thing === 'alarm' || thing === 'charger' || onStand) {
      // the snooze reach: arm over the head to the nightstand
      s += arm([[sx, sy], [hx + 4, MT - 50], [ns + 36, nt - 16]], 9, L.top, L);
    } else if (thing === 'towel') {
      s += prop('towel', hx + 4, hy - 8, 2);
    } else if (thing === 'laptop') {
      s += prop('laptop', hx + 70, MT - 34, 2.4);
    }
    if (onFloor) s += prop(thing, 360, 292, Math.min(2.4, 60 / PROPS[thing].h));
  } else if (pose === 'sit') {
    const kids = others.slice(0, 2);
    const x = heroX, face = sitFace;
    kids.forEach((k, i) => { s += person(k.look, { x: x + (i ? -1 : 1) * 46, y: 270, s: 1.85, pose: 'sit', face: 0, arm: 'lap', carry: i ? null : r.pick([null, 'phone']) }); });
    const carry = thing === 'alarm' ? null : has(thing) && !PROPS[thing].ground ? thing : null;
    s += person(L, { x, y: 270, s: 1.9, pose: 'sit', face, arm: carry ? 'fwd' : 'lap', arm2: face ? 'lap' : 'lap', carry });
    if (infant) s += baby(infant.look, x + (face === 0 ? 0 : face * 12), 270 - 46 * 1.9, 1.8);
    if (onFloor || (has(thing) && PROPS[thing].ground)) s += prop(thing, x + 70, 292, Math.min(2.2, 60 / PROPS[thing].h));
    if (!onFloor && !(has(thing) && PROPS[thing].ground)) s += ellipse(x - 34, 286, 9, 3.4, r.pick([P.rose, P.navy, P.sky]), { sw: 1.1 }) + ellipse(x - 14, 288, 9, 3.4, r.pick([P.rose, P.navy, P.sky]), { sw: 1.1 });
  } else {
    // stand: up and dressing, phone or the thing in hand; reach: to the nightstand
    const x = heroX, face = standFace;
    others.forEach((k, i) => { s += person(k.look, { x: x + (face === -1 ? 1 : -1) * (60 + i * 40), y: 284, s: 1.9, face: face === 0 ? 0 : face, arm: 'down' }); });
    const carry = reach ? null : has(thing) && thing !== 'alarm' ? thing : null;
    s += person(L, { x, y: 290, s: 1.95, pose: 'stand', face, arm: reach ? 'low' : carry ? 'fwd' : 'down', carry });
    if (infant) s += baby(infant.look, x + (face === 0 ? 0 : face * 12), 290 - 62 * 1.95, 1.8);
  }
  // a blue wash of streetlight through the window when the lamp is off
  if (c.dark && !lampOn) pool(c, 222, 150, 80, 60, '#b9c9ff', 0.12);
  return s;
}

// ---- kitchen --------------------------------------------------------------
// kind stove | sink | fridge | counter | microwave; prop steers the business
const FOODS = ['tupperware', 'takeout', 'pizza', 'plate', 'sandwich', 'bottle', 'mug', 'coffee', 'thermos', 'pot', 'kettle', 'dishes', 'lunchbox'];
const PAPERS = ['form', 'mail', 'envelope', 'notebook', 'receipt', 'newspaper', 'book'];
const CT = 160, FY = 250; // counter top, back floor line
// a run of counter with cabinets under it and tiles behind
function counterRun(c, x, w, o) {
  let s = rect(x, 104, w, CT - 104, o.tile, { sw: 0 }) + shade(x, 104, w, CT - 104, 'smalltile', 0.7);
  s += rect(x, CT + 4, w, FY - CT - 12, o.cab, { sw: 1.3 }) + rect(x, FY - 8, w, 8, P.dark, { sw: 1 });
  const n = Math.max(1, Math.round(w / 44));
  for (let i = 0; i < n; i++) {
    const dx = x + i * w / n;
    s += rect(dx + 4, CT + 18, w / n - 8, FY - CT - 34, 'none', { sw: 1 }) + line(dx + w / n - 12, CT + 26, dx + w / n - 12, CT + 40, { sw: 2.4, stroke: P.steel });
  }
  s += rect(x, CT + 4, w, 10, 'none', { sw: 0.9 });
  s += rect(x - 2, CT - 4, w + 4, 8, o.top, { sw: 1.4, rx: 1.5 });
  return s;
}
function upperCab(c, x, w, o) {
  let s = rect(x, 34, w, 70, o.cab, { sw: 1.3 });
  const n = Math.max(1, Math.round(w / 36));
  for (let i = 0; i < n; i++) { const dx = x + i * w / n; s += rect(dx + 3, 38, w / n - 6, 62, 'none', { sw: 0.9 }) + line(dx + (i % 2 ? 7 : w / n - 7), 82, dx + (i % 2 ? 7 : w / n - 7), 94, { sw: 2.2, stroke: P.steel }); }
  return s;
}
function ceilingLight(c, x, on) {
  const dome = path(`M${x - 18} 6Q${x} 26 ${x + 18} 6Z`, on && c.dark ? P.glow : P.white, { sw: 1.3 });
  let s = rect(x - 22, 0, 44, 7, P.white, { sw: 1.2 }) + dome + circle(x, 18, 1.6, P.mustard, { sw: 0.7 });
  if (on && c.dark) { c.lit(dome); lamplight(c, x, 40, 1.7); }
  return s;
}
const bagOfBags = (x, y) => circle(x, y - 3, 1.6, P.steel, { sw: 0.8 }) + path(`M${x - 4} ${y + 2}L${x} ${y - 3}L${x + 4} ${y + 2}`, 'none', { sw: 1.4, stroke: P.white }) + path(`M${x - 5} ${y + 2}q-8 6 -7 16q-1 8 3 12l3 -3l2 4l3 -3l3 3l3 -4q4 -6 2 -14q0 -8 -7 -11z`, P.white, { sw: 1.1 }) + path(`M${x - 6} ${y + 9}l4 3l5 -2M${x - 4} ${y + 19}l5 2`, 'none', { sw: 0.6, op: 0.5 }) + text(x - 1, y + 17, 'THANK', { size: 4, fill: P.red, weight: 'bold' }) + text(x - 1, y + 22, 'YOU', { size: 4, fill: P.red, weight: 'bold' });

function kitchen(c) {
  const { r, o, hero } = c;
  const kind = kindOf(c, ['stove', 'sink', 'fridge', 'counter', 'microwave']);
  const thing = o.prop;
  const wall = r.pick(WALLS);
  const pal = { cab: r.pick([P.white, mix(P.sage, P.white, 0.3), mix(P.wood, P.sand, 0.3), mix(P.sky, P.white, 0.4), P.cream]), top: r.pick([mix(P.gray, P.white, 0.3), P.wood, mix(P.red, P.white, 0.4), P.dark]), tile: r.pick([P.white, mix(P.sea, P.white, 0.5), mix(P.yellow, P.white, 0.55), mix(P.rose, P.white, 0.5)]) };
  const enamel = r.pick([P.white, P.cream, mix(P.white, P.gray, 0.25)]);
  // the run, left to right, placed so the business sits mid-panel
  const W = { fridge: 76, counterA: 66, stove: 64, counterB: 64, sink: 78, counterC: 220 };
  const order = ['fridge', 'counterA', 'stove', 'counterB', 'sink', 'counterC'];
  const focus = { fridge: 'fridge', stove: 'stove', sink: 'sink', counter: 'counterB', microwave: 'counterA' }[kind];
  const target = { fridge: 178, stove: 236, sink: 200, counter: 238, microwave: 236 }[kind];
  const X = {};
  let acc = 0;
  for (const k of order) { X[k] = acc; acc += W[k]; }
  const shift = target - (X[focus] + W[focus] / 2);
  for (const k of order) X[k] += shift;
  const cx = k => X[k] + W[k] / 2;
  // hero placement decided up front
  const face = kind === 'sink' ? 2 : kind === 'fridge' ? -1 : 1;
  const hx = kind === 'sink' ? cx('sink') - 20 : kind === 'fridge' ? X.fridge + W.fridge + 30 : kind === 'counter' ? cx('counterB') - 44 : kind === 'microwave' ? cx('counterA') - 52 : X.stove - 14;
  // lights after dark
  const light = kind === 'fridge' ? (r.chance(0.25) ? 'ceiling' : 'none') : kind === 'microwave' && r.chance(0.5) ? 'none' : r.pick(['ceiling', 'ceiling', 'hood']);

  let s = rect(0, 0, 400, FY, wall, { sw: 0 });
  // left of the fridge: a doorway to the hall, the calendar
  const dx = X.fridge - 70;
  if (dx > -60) s += rect(dx, 60, 56, FY - 60, mix(wall, INK, 0.35), { sw: 1.4 }) + rect(dx - 5, 54, 66, 6, P.white, { sw: 1.2 }) + rect(dx - 5, 54, 5, FY - 54, P.white, { sw: 1.2 }) + rect(dx + 56, 54, 5, FY - 54, P.white, { sw: 1.2 });
  if (X.fridge > 40) s += calendar(c, X.fridge - 34, 70);
  // the floor: checkerboard linoleum
  s += rect(0, FY, 400, 50, r.pick([P.cream, mix(P.sand, P.white, 0.3)]), { sw: 0 }) + shade(0, FY, 400, 50, 'checker', 0.6) + line(0, FY, 400, FY, { sw: 1.4 });
  // counters
  for (const k of ['counterA', 'counterB', 'counterC']) s += counterRun(c, X[k], W[k], pal);
  // uppers: cabinets over counters, a cabinet over the fridge, a hood over the stove, a window over the sink
  s += upperCab(c, X.counterA, W.counterA, pal) + upperCab(c, X.counterB, W.counterB, pal) + upperCab(c, X.sink + W.sink, W.counterC, pal);
  s += rect(X.fridge, 34, W.fridge, 30, pal.cab, { sw: 1.3 }) + rect(X.fridge + 3, 37, W.fridge - 6, 24, 'none', { sw: 0.9 });
  // bag of bags on a cabinet knob
  s += bagOfBags(X.counterB + 14, 100);
  // stove: backsplash, hood, enamel body, burners, oven
  {
    const x = X.stove, w = W.stove;
    s += rect(x, 104, w, CT - 104, pal.tile, { sw: 0 }) + shade(x, 104, w, CT - 104, 'smalltile', 0.7);
    s += poly([[x - 4, 74], [x + w + 4, 74], [x + w + 10, 96], [x - 10, 96]], mix(P.steel, P.white, 0.3), { sw: 1.3 }) + rect(x + 4, 34, w - 8, 40, mix(P.steel, P.white, 0.3), { sw: 1.3 }) + rect(x - 10, 96, w + 20, 5, P.dark, { sw: 1 });
    const hoodOn = c.dark && light === 'hood';
    if (hoodOn) { c.lit(rect(x + 8, 97, w - 16, 3, P.glow, { sw: 0 })); lamplight(c, x + w / 2, 130, 1.1); }
    s += rect(x, CT - 22, w, 22, enamel, { sw: 1.3 }) + text(x + w / 2, CT - 9, c.r.pick(['3:42', '12:00', '7:15', '0:00']), { size: 6, fill: P.green, font: 'monospace' });
    s += rect(x, CT, w, FY - CT, enamel, { sw: 1.4 }) + rect(x - 2, CT - 2, w + 4, 4, P.dark, { sw: 1 });
    for (let i = 0; i < 4; i++) s += circle(x + 10 + i * (w - 20) / 3, CT + 9, 3.2, P.dark, { sw: 1 }) + line(x + 10 + i * (w - 20) / 3, CT + 6, x + 10 + i * (w - 20) / 3, CT + 9, { sw: 0.8, stroke: P.white });
    s += rect(x + 5, CT + 18, w - 10, 54, enamel, { sw: 1.2 }) + rect(x + 12, CT + 28, w - 24, 22, P.dark, { sw: 1, rx: 2 }) + capsule([[x + 8, CT + 22], [x + w - 8, CT + 22]], 2.4, P.steel);
    s += rect(x + 5, FY - 16, w - 10, 12, enamel, { sw: 1.1 }) + line(x + w / 2 - 8, FY - 10, x + w / 2 + 8, FY - 10, { sw: 1.8 });
    // a dish towel through the oven handle
    if (r.chance(0.7)) s += path(`M${x + 22} ${CT + 22}h16v26l-3 -2l-3 2l-3 -2l-3 2l-4 -2z`, r.pick([P.red, P.blue, P.white, P.green]), { sw: 1 }) + line(x + 22, CT + 34, x + 38, CT + 34, { sw: 0.7, stroke: P.white });
    // grates; a pot or kettle on the front burner, the other on the back
    s += path(`M${x + 6} ${CT - 2}l4 -3h12l4 3M${x + w - 26} ${CT - 2}l4 -3h12l4 3`, 'none', { sw: 1.2 });
    const cooking = kind === 'stove' || r.chance(0.4);
    const front = thing === 'kettle' || thing === 'pot' ? thing : r.pick(['pot', 'kettle']);
    if (cooking) {
      s += flame(x + 16, CT - 3, 0.6) + flame(x + 20, CT - 3, 0.6);
      s += prop(front, x + 18, CT - 4, 1.9) + steam(x + 12, CT - 30, 2, 20);
      if (c.dark) c.glow(flame(x + 16, CT - 3, 0.6) + flame(x + 20, CT - 3, 0.6));
    }
    s += prop(front === 'pot' ? 'kettle' : 'pot', x + w - 16, CT - 4, 1.6);
  }
  // fridge
  {
    const x = X.fridge, w = W.fridge, top = 70, open = kind === 'fridge';
    const body = r.pick([P.white, P.cream, mix(P.steel, P.white, 0.4)]);
    // things on top of the fridge
    s += rect(x + 6, top - 26, 16, 26, r.pick([P.red, P.yellow, P.blue]), { sw: 1.1 }) + rect(x + 8, top - 20, 12, 8, P.white, { sw: 0.6 }) + rect(x + 24, top - 18, 22, 18, r.pick([P.orange, P.green]), { sw: 1.1, rx: 3 }) + path(`M${x + 50} ${top}l2 -14h16l2 14z`, P.wood, { sw: 1.1 }) + line(x + 52, top - 10, x + 68, top - 10, { sw: 0.6, op: 0.5 });
    s += rect(x, top, w, FY - top, body, { rx: 5, sw: 1.5 }) + line(x, top + 52, x + w, top + 52, { sw: 1.2 }) + rect(x + 6, FY - 8, w - 12, 8, P.dark, { sw: 1 }) + shade(x + 8, FY - 7, w - 16, 6, 'vlines', 0.8);
    s += capsule([[x + w - 8, top + 12], [x + w - 8, top + 38]], 3, P.steel);
    // magnets on the freezer: a takeout menu, a kid's drawing, a photo
    s += rect(x + 8, top + 8, 18, 26, P.white, { sw: 0.8 }) + rect(x + 8, top + 8, 18, 5, P.red, { sw: 0.6 }) + rep(4, i => line(x + 10, top + 17 + i * 4, x + 23, top + 17 + i * 4, { sw: 0.5, op: 0.5 })) + circle(x + 17, top + 9, 2, P.yellow, { sw: 0.6 });
    s += rect(x + 30, top + 12, 20, 16, P.white, { sw: 0.8 }) + circle(x + 37, top + 20, 3.5, P.yellow, { sw: 0.6 }) + path(`M${x + 32} ${top + 26}l6 -5l5 4l5 -6`, 'none', { sw: 0.8, stroke: P.green }) + circle(x + 40, top + 13, 1.6, P.blue, { sw: 0.5 });
    if (open) {
      // door swung open to the left; the box lit inside
      const ix = x + 3, iy = top + 55, iw = w - 6, ih = FY - top - 66;
      const inside = rect(ix, iy, iw, ih, P.white, { sw: 1.2 });
      let goods = '';
      const shelves = [iy + ih * 0.3, iy + ih * 0.6, iy + ih * 0.86];
      for (const sy of shelves) goods += line(ix, sy, ix + iw, sy, { sw: 1.4, stroke: P.steel });
      // top shelf: milk, a jar, takeout box
      goods += rect(ix + 4, shelves[0] - 24, 12, 24, P.white, { sw: 1 }) + poly([[ix + 4, shelves[0] - 24], [ix + 10, shelves[0] - 30], [ix + 16, shelves[0] - 24]], P.white, { sw: 1 }) + rect(ix + 4, shelves[0] - 18, 12, 6, P.blue, { sw: 0.6 });
      goods += rect(ix + 20, shelves[0] - 14, 10, 14, P.red, { sw: 1, rx: 2 }) + rect(ix + 20, shelves[0] - 17, 10, 4, P.white, { sw: 0.8 });
      goods += poly([[ix + 36, shelves[0]], [ix + 54, shelves[0]], [ix + 57, shelves[0] - 16], [ix + 33, shelves[0] - 16]], P.white, { sw: 1 }) + path(`M${ix + 38} ${shelves[0] - 16}q7 -10 14 0`, 'none', { sw: 0.8 }) + circle(ix + 45, shelves[0] - 8, 3, P.red, { sw: 0.6 });
      // middle: eggs, tupperware, a foil bowl
      goods += rect(ix + 4, shelves[1] - 8, 26, 8, P.sand, { sw: 1 }) + rep(4, i => circle(ix + 8 + i * 6, shelves[1] - 9, 2.4, P.cream, { sw: 0.7 }));
      goods += prop('tupperware', ix + 44, shelves[1] - 0.5, 1.6);
      goods += path(`M${ix + 4} ${shelves[2]}h22l-3 -10h-16z`, mix(P.steel, P.white, 0.5), { sw: 1 }) + rect(ix + 32, shelves[2] - 26, 9, 26, P.green, { sw: 1, rx: 3, op: 0.85 }) + rect(ix + 34, shelves[2] - 30, 5, 5, P.red, { sw: 0.8 });
      goods += rect(ix + 48, shelves[2] - 16, 16, 16, mix(P.sky, P.white, 0.5), { sw: 1, rx: 2 }) + rect(ix + 3, iy + ih - 12, iw - 6, 10, mix(P.sage, P.white, 0.5), { sw: 0.9, op: 0.9 });
      s += inside + goods;
      // the open door, seen edge-on from the left: shelves of condiments
      const d0 = x - 30;
      s += poly([[d0, top + 46], [x, top + 54], [x, FY - 8], [d0, FY - 2]], mix(body, INK, 0.06), { sw: 1.4 });
      for (let i = 0; i < 3; i++) {
        const sy = top + 96 + i * 36;
        s += rep(3, j => rect(d0 + 4 + j * 8, sy - 18 + (j % 2) * 4, 6, 18 - (j % 2) * 4, [P.red, P.yellow, P.green, P.orange, P.white][(i + j) % 5], { sw: 0.8, rx: 1.5 }));
        s += poly([[d0 + 2, sy], [x - 2, sy + 2], [x - 2, sy + 6], [d0 + 2, sy + 4]], mix(P.sky, P.white, 0.4), { sw: 1 });
      }
      s += poly([[x - 30, top], [x, top + 4], [x, top + 52], [x - 30, top + 46]], mix(body, INK, 0.08), { sw: 1.3 }) + line(x, top, x, top + 52, { sw: 1.2 });
      if (c.dark) {
        c.glow(rect(ix, iy, iw, ih, P.glow, { sw: 0, op: 0.55 }));
        pool(c, x + w / 2 + 20, FY + 20, 120, 26, P.glow, 0.25);
        pool(c, x + w / 2 + 30, iy + ih / 2, 80, 90, '#f6f3d8', 0.14);
      }
    } else {
      s += capsule([[x + w - 8, top + 62], [x + w - 8, top + 110]], 3, P.steel);
      s += rect(x + 10, top + 70, 22, 30, P.white, { sw: 0.8 }) + rep(5, i => line(x + 13, top + 76 + i * 4, x + 28, top + 76 + i * 4, { sw: 0.5, op: 0.5 })) + circle(x + 21, top + 71, 2, P.red, { sw: 0.6 });
      s += rect(x + 38, top + 84, 6, 8, P.red, { sw: 0.6 }) + rect(x + 46, top + 86, 6, 8, P.blue, { sw: 0.6 }) + rect(x + 54, top + 84, 6, 8, P.yellow, { sw: 0.6 });
    }
  }
  // the sink: window above, faucet, basin, rack
  {
    const x = X.sink, w = W.sink;
    s += rect(x, 104, w, CT - 104, pal.tile, { sw: 0 });
    const avoid = kind === 'sink' ? [[hx - 34, hx + 34]] : [];
    if (r.chance(0.4)) s += rect(x + 8, 42, w - 16, 92, mix(P.brick, P.dark, 0.2), { sw: 0 }) + shade(x + 8, 42, w - 16, 92, 'brick', 0.9) + rect(x + 8, 42, w - 16, 92, 'none', { sw: 4, stroke: P.white }) + rect(x + 8, 88, w - 16, 5, P.white, { sw: 1 }) + rect(x + 1, 134, w - 2, 6, P.white, { sw: 1.2 }) + (c.dark ? '' : rect(x + 12, 46, w - 24, 20, P.white, { sw: 0, op: 0.25 }));
    else s += homeWindow(c, x + 8, 42, w - 16, 92, { guard: false, shade: r.chance(0.5), avoid });
    s += counterRun(c, x, w, pal);
    s += rect(x + 10, CT - 4, w - 20, 5, P.dark, { sw: 1, rx: 1 });
    s += capsule([[x + w / 2, CT - 4], [x + w / 2, CT - 30], [x + w / 2 + 12, CT - 32], [x + w / 2 + 14, CT - 24]], 3, P.steel) + rect(x + w / 2 - 16, CT - 10, 8, 6, P.steel, { sw: 1, rx: 1 }) + rect(x + w / 2 + 8, CT - 10, 8, 6, P.steel, { sw: 1, rx: 1 }) + circle(x + w / 2 - 12, CT - 11, 2, P.blue, { sw: 0.6 }) + circle(x + w / 2 + 12, CT - 11, 2, P.red, { sw: 0.6 });
    if (kind === 'sink') s += line(x + w / 2 + 14, CT - 22, x + w / 2 + 14, CT - 4, { sw: 2, stroke: mix(P.sky, P.white, 0.4) });
    // dish soap; the rack on the counter to the right
    s += rect(x + 6, CT - 18, 7, 14, P.green, { sw: 1, rx: 2 }) + rect(x + 8, CT - 22, 3, 4, P.white, { sw: 0.7 });
    const rx0 = x + w + 4;
    s += rect(rx0, CT - 10, 46, 6, P.white, { sw: 1.1 }) + rep(6, i => rect(rx0 + 4 + i * 6, CT - 30 + (i % 2) * 3, 3.6, 22, r.pick([P.white, P.cream, P.sky]), { sw: 0.9, rx: 1.5 })) + rep(9, i => line(rx0 + 2 + i * 5, CT - 18, rx0 + 2 + i * 5, CT - 10, { sw: 0.8 }));
    if (kind !== 'sink' && r.chance(0.6)) s += prop('sponge', x + 20, CT - 4, 1.6);
  }
  // the counter run: things on it
  {
    const a = X.counterA, b = X.counterB, cc = X.sink + W.sink + 54;
    // microwave on counter A
    const mx = a + 6, mw = 54, mh = 32, my = CT - 4 - mh;
    const running = kind === 'microwave';
    s += rect(mx, my, mw, mh, r.pick([P.white, P.dark, mix(P.steel, P.white, 0.3)]), { sw: 1.3, rx: 2 }) + rect(mx + 4, my + 4, 34, mh - 8, P.dark, { sw: 1, rx: 1 });
    const disp = rect(mx + 41, my + 5, 10, 5, INK, { sw: 0.6 }) + text(mx + 46, my + 9.2, running ? '0:47' : '12:00', { size: 4, fill: P.green, font: 'monospace' });
    s += running && c.dark ? lite(c, disp) : disp;
    s += rep(6, i => rect(mx + 41 + (i % 2) * 5, my + 13 + Math.floor(i / 2) * 4.5, 4, 3, P.gray, { sw: 0.5 }));
    if (running) {
      const inside = rect(mx + 5, my + 5, 32, mh - 10, mix(P.glow, P.white, 0.3), { sw: 0 }) + ellipse(mx + 21, my + mh - 6, 13, 2, P.gray, { sw: 0.7 });
      const what = FOODS.includes(thing) && small(thing) ? thing : r.pick(['mug', 'tupperware', 'plate']);
      s += inside + prop(what, mx + 21, my + mh - 6, Math.min(1.6, 22 / PROPS[what].w));
      if (c.dark) c.glow(rect(mx + 5, my + 5, 32, mh - 10, P.glow, { sw: 0, op: 0.5 })), pool(c, mx + 20, my + 20, 40, 26, P.glow, 0.18);
    }
    // counter B: toaster, paper towels, a plate if eating here
    s += rect(b + 4, CT - 22, 22, 18, mix(P.steel, P.white, 0.35), { sw: 1.2, rx: 4 }) + line(b + 9, CT - 22, b + 21, CT - 22, { sw: 2 }) + rect(b + 24, CT - 14, 4, 2, P.dark, { sw: 0.6 });
    s += capsule([[b + 44, CT - 4], [b + 44, CT - 34]], 1.4, P.woodDark) + rect(b + 36, CT - 30, 16, 24, P.white, { sw: 1.1, rx: 6 }) + line(b + 38, CT - 20, b + 50, CT - 20, { sw: 0.5, op: 0.4 });
    // counter C: rice cooker, moka pot, fruit bowl, radio
    s += rect(cc, CT - 26, 22, 22, P.white, { sw: 1.2, rx: 7 }) + rect(cc + 4, CT - 30, 14, 5, P.white, { sw: 1, rx: 2 }) + circle(cc + 11, CT - 12, 1.6, P.red, { sw: 0.6 });
    s += poly([[cc + 34, CT - 4], [cc + 44, CT - 4], [cc + 42, CT - 14], [cc + 45, CT - 24], [cc + 33, CT - 24], [cc + 36, CT - 14]], P.steel, { sw: 1.1 }) + rect(cc + 37, CT - 27, 4, 3, P.dark, { sw: 0.7 });
    s += path(`M${cc + 56} ${CT - 4}q-2 -12 12 -12q14 0 12 12z`, P.wood, { sw: 1.1 }) + circle(cc + 62, CT - 18, 4, P.orange, { sw: 0.9 }) + circle(cc + 70, CT - 19, 4, P.yellow, { sw: 0.9 }) + circle(cc + 66, CT - 22, 4, P.red, { sw: 0.9 });
    s += rect(cc + 90, CT - 22, 30, 18, P.red, { sw: 1.1, rx: 2 }) + circle(cc + 99, CT - 13, 5, P.dark, { sw: 0.8 }) + line(cc + 108, CT - 34, cc + 112, CT - 22, { sw: 1 });
  }
  // ceiling: a light, maybe a leak
  s += ceilingLight(c, kind === 'fridge' ? 300 : 210, light === 'ceiling');
  if (thing === 'bucket') {
    s += ellipse(hx + 64, 6, 30, 7, mix(P.wood, wall, 0.5), { sw: 0, op: 0.7 }) + ellipse(hx + 64, 6, 22, 4, 'none', { sw: 0.6, op: 0.5 });
    for (let i = 0; i < 3; i++) s += path(`M${hx + 64} ${40 + i * 70}q-2.5 5 0 6.5q2.5 -1.5 0 -6.5z`, P.sky, { sw: 0.8 });
  }

  // ---- people --------------------------------------------------------------
  const s0 = 1.95, fy = 290;
  let pose = o.pose === 'crouch' || o.pose === 'bend' || o.pose === 'reach' || o.pose === 'sit' || o.pose === 'lean' ? o.pose : 'stand';
  if (pose === 'sit') pose = 'stand';
  let arm = 'fwd', arm2 = undefined, carry = null, onCounter = null, floorThing = null;
  if (thing === 'bucket') floorThing = 'bucket';
  else if (has(thing) && PROPS[thing].ground) floorThing = thing;
  else if (['backpack', 'tote', 'groceries', 'laundrybag', 'trashbag'].includes(thing)) { carry = kind === 'fridge' ? null : thing; arm2 = 'down'; if (!carry) floorThing = thing; }
  if (kind === 'stove') {
    if (thing === 'pot' || thing === 'kettle') carry = null; else if (has(thing) && !floorThing && !carry) carry = thing;
    arm = 'fwd'; arm2 = carry ? 'fwd' : 'low';
  } else if (kind === 'fridge') {
    if (FOODS.includes(thing) || ['phone', 'glasses', 'pen'].includes(thing)) carry = thing;
    else if (PAPERS.includes(thing)) s += prop(thing, X.fridge + 52, 70 + 44, 2);
    arm = carry ? 'fwd' : pose === 'reach' ? 'up' : 'fwd'; arm2 = carry ? 'out' : 'down';
    if (pose === 'reach') { arm2 = 'up'; pose = 'stand'; }
  } else if (kind === 'microwave') {
    if (has(thing) && !FOODS.includes(thing) && !floorThing && !carry) carry = thing;
    arm = carry ? 'fwd' : pose === 'reach' ? 'fwd' : 'hip'; arm2 = 'down';
    if (pose === 'reach') pose = 'stand';
  } else if (kind === 'counter') {
    const eats = ['sandwich', 'pizza', 'coffee', 'mug', 'bottle', 'thermos'].includes(thing);
    if (eats) { carry = thing; arm = 'mouth'; }
    else if (has(thing) && !floorThing && !carry) { if (small(thing) && thing !== 'phone') onCounter = thing; else carry = thing; arm = carry ? 'fwd' : 'low'; }
    else arm = 'mouth';
    s += prop(onCounter === 'plate' || !onCounter ? 'plate' : onCounter, hx + 36, CT - 4, 2.2);
    if (onCounter && onCounter !== 'plate') s += prop('plate', hx + 80, CT - 4, 2);
    if (pose === 'reach') pose = 'stand';
  } else if (kind === 'sink') {
    if (has(thing) && !floorThing && !carry && thing !== 'toolbox') onCounter = thing;
    if (onCounter && onCounter !== 'dishes') s += prop(onCounter, X.sink - 16, CT - 4, Math.min(2.2, 26 / PROPS[onCounter].w));
    if (thing === 'dishes' || r.chance(0.5)) s += prop('dishes', X.sink + W.sink + 70, CT - 4, 2);
    arm = 'fwd';
  }
  // under-sink job: cabinet open, pipes, a toolbox on the floor
  if (kind === 'sink' && (pose === 'crouch' || thing === 'toolbox')) {
    const x = X.sink;
    s += rect(x + 4, CT + 18, W.sink - 8, FY - CT - 34, P.dark, { sw: 1.2 }) + capsule([[x + W.sink / 2, CT + 18], [x + W.sink / 2, CT + 44], [x + W.sink / 2 + 12, CT + 50], [x + W.sink - 6, CT + 50]], 3, P.steel);
    if (thing === 'toolbox') floorThing = 'toolbox';
  }

  const f = face === 2 ? 1 : face;
  const comps = folks(c), infant = infantOf(c);
  // companions stand behind the hero, away from the business
  comps.forEach((k, i) => {
    const kx = kind === 'sink' ? hx + (i % 2 ? -1 : 1) * (78 + (i >> 1) * 40) : hx - f * (64 + i * 40);
    s += person(k.look, { x: kx, y: fy - 6, s: s0 * 0.97, face: kind === 'sink' ? (kx < hx ? 1 : -1) : f, arm: k.kind === 'child' ? 'up' : r.pick(['down', 'hip', 'fwd']), carry: k.kind === 'teen' ? r.pick([null, 'phone']) : null });
  });
  pets(c).forEach((p, i) => { s += animal(p.kind, hx - f * (40 + i * 30), fy + 4, p.kind === 'cat' ? 1.5 : 1.4, p.color, f > 0); });
  if (floorThing) s += prop(floorThing, floorThing === 'bucket' ? hx + 64 : hx + (face === -1 ? -1 : 1) * 46, fy + 2, Math.min(2.2, 70 / PROPS[floorThing].h));
  const hp = pose === 'reach' ? 'stand' : pose;
  s += person(hero, { x: hx, y: fy, s: s0, pose: hp, face, arm, arm2, carry });
  if (infant) s += baby(infant.look, hx + (face === 2 ? -8 : f * 8) * s0, fy - 62 * s0, s0 * 0.95);
  if (c.dark && light === 'none' && kind !== 'fridge' && kind !== 'microwave') pool(c, 200, 140, 120, 90, '#b9c9ff', 0.1);
  return s;
}

// ---- table ----------------------------------------------------------------
const HOUR = { late: 2.6, dawn: 5.9, morning: 8.75, midday: 12.4, afternoon: 15.8, dusk: 18.5, night: 22.2 };
function wallClock(c, x, y, rr) {
  const h = HOUR[c.t], ma = (h % 1) * 2 * Math.PI, ha = ((h % 12) / 12) * 2 * Math.PI;
  let s = circle(x, y, rr + 2, P.dark, { sw: 1.2 }) + circle(x, y, rr, P.white, { sw: 1 });
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s += line(x + Math.sin(a) * rr * 0.78, y - Math.cos(a) * rr * 0.78, x + Math.sin(a) * rr * 0.9, y - Math.cos(a) * rr * 0.9, { sw: 0.8 }); }
  return s + line(x, y, x + Math.sin(ha) * rr * 0.5, y - Math.cos(ha) * rr * 0.5, { sw: 1.8 }) + line(x, y, x + Math.sin(ma) * rr * 0.76, y - Math.cos(ma) * rr * 0.76, { sw: 1 });
}
// a plain kitchen chair seen from the side, seat at y; back on the left when dir = 1
function sideChair(x, y, dir, col) {
  const bx = x - dir * 18;
  return capsule([[bx, y + 60], [bx, y - 56]], 3, col) + capsule([[bx, y - 50], [bx + dir * 2, y - 20]], 7, col)
    + rect(Math.min(bx, bx + dir * 38), y, 38, 6, col, { sw: 1.3, rx: 1.5 }) + capsule([[bx + dir * 36, y + 6], [bx + dir * 36, y + 60]], 3, col) + capsule([[bx, y + 36], [bx + dir * 36, y + 36]], 1.6, col);
}
function table(c) {
  const { r, o, hero } = c;
  const wall = r.pick(WALLS), FL = 236;
  const pose = ['stand', 'bend', 'reach'].includes(o.pose) ? o.pose : o.pose === 'lean' || o.pose === 'walk' ? 'stand' : 'sit';
  const thing = o.prop;
  const tx0 = 122, tx1 = 292, TT = 194; // table left/right, top
  const cloth = r.chance(0.55) ? r.pick([P.red, P.blue, P.green, P.mustard, P.rose]) : null;
  const wood = r.pick([P.wood, P.woodDark, mix(P.wood, P.sand, 0.4)]);
  const chairCol = r.pick([P.woodDark, P.dark, P.red, P.wood]);
  let s = rect(0, 0, 400, FL, wall, { sw: 0 }) + line(0, 24, 400, 24, { sw: 1 });
  // back wall: window and radiator on one side, doorway into the kitchen on the other
  const winLeft = r.chance(0.5), wx = winLeft ? 20 : 300, dx = winLeft ? 322 : 16;
  const seatedBack = pose === 'sit' ? folks(c).slice(1) : folks(c).slice(0);
  s += homeWindow(c, wx, 52, 80, 100, { curtain: r.chance(0.5) ? r.pick([P.cream, P.white, P.rose]) : null, avoid: winLeft ? [[60, 140]] : [[260, 340]] });
  s += radiator(wx + 6, FL, 68, 44);
  s += rect(dx, 64, 62, FL - 64, mix(wall, INK, 0.3), { sw: 1.4 }) + rect(dx - 5, 58, 72, 6, P.white, { sw: 1.2 }) + rect(dx - 5, 58, 5, FL - 58, P.white, { sw: 1.2 }) + rect(dx + 62, 58, 5, FL - 58, P.white, { sw: 1.2 });
  // through the doorway: the edge of the fridge, a cabinet
  s += rect(dx + 22, 92, 40, FL - 92, mix(P.white, wall, 0.2), { sw: 1.2 }) + line(dx + 22, 130, dx + 62, 130, { sw: 1 }) + rect(dx + 26, 100, 10, 14, P.red, { sw: 0.7 });
  // pictures: a clock, a photo, a print
  s += wallClock(c, 150, 64, 13) + photo(c, 236, 46, 40, 32);
  if (r.chance(0.5)) s += frame(186, 96, 28, 36, r.pick([P.sea, P.mustard, P.rose]), P.mustard) + path('M190 128l8-14l6 8l4-4l4 10z', P.white, { sw: 0.6 });
  else s += calendar(c, 188, 98);
  // floor
  s += floor(c, FL, r.pick([P.wood, mix(P.wood, P.sand, 0.35), P.woodDark]));
  if (r.chance(0.5)) s += ellipse(206, 268, 130, 14, r.pick([P.rose, P.sage, P.sand, P.sky]), { sw: 1.2 });
  // the pendant lamp
  const lampOn = c.dark || c.dim;
  const shadeD = `M182 86Q206 58 230 86Z`;
  s += line(206, 0, 206, 64, { sw: 1.2 }) + rect(202, 62, 8, 6, P.dark, { sw: 1 }) + path(shadeD, lampOn ? P.glow : r.pick([P.white, P.green, P.red, P.mustard]), { sw: 1.4 }) + ellipse(206, 86, 6, 3, P.glow, { sw: 1 });
  if (c.dark) { c.lit(path(shadeD, P.glow, { sw: 1.4 }) + ellipse(206, 87, 7, 3, '#fffbe6', { sw: 1 })); lamplight(c, 206, 150, 1.5); pool(c, 206, TT + 2, 110, 18, P.glow, 0.25); }

  // people sitting behind the table, drawn before it
  const backs = [];
  const across = pose === 'sit' ? folks(c)[0] : null;
  const behind = (pose === 'sit' ? folks(c).slice(1) : folks(c)).slice();
  for (let i = 0; i < (o.crowd || 0) - 1; i++) behind.push({ look: c.extra() });
  const bxs = [214, 176, 250, 150];
  behind.slice(0, 4).forEach((k, i) => {
    const bx = bxs[i];
    s += rect(bx - 15, 128, 30, 26, chairCol, { rx: 3, sw: 1.2 });
    s += person(k.look, { x: bx, y: 254, s: 1.75, pose: 'sit', face: 0, arm: 'fwd', carry: null });
    backs.push(bx);
  });
  // crowd: extra people (a party) standing behind
  // the table
  s += capsule([[tx0 + 10, TT + 6], [tx0 + 10, 266]], 6, wood) + capsule([[tx1 - 10, TT + 6], [tx1 - 10, 266]], 6, wood);
  s += capsule([[tx0 + 30, TT + 6], [tx0 + 30, 250]], 5, mix(wood, INK, 0.2)) + capsule([[tx1 - 30, TT + 6], [tx1 - 30, 250]], 5, mix(wood, INK, 0.2));
  s += rect(tx0, TT + 4, tx1 - tx0, 10, wood, { sw: 1.3 });
  if (cloth) s += path(`M${tx0 - 4} ${TT}L${tx1 + 4} ${TT}L${tx1 + 6} ${TT + 24}L${tx0 - 6} ${TT + 24}Z`, P.white, { sw: 1.3 }) + g(shade(tx0 - 6, TT, tx1 - tx0 + 12, 24, 'checker', 1), {}) + rect(tx0 - 6, TT, tx1 - tx0 + 12, 24, cloth, { sw: 0, op: 0.45 }) + path(`M${tx0 - 4} ${TT}L${tx1 + 4} ${TT}L${tx1 + 6} ${TT + 24}L${tx0 - 6} ${TT + 24}Z`, 'none', { sw: 1.3 });
  s += rect(tx0 - 4, TT - 3, tx1 - tx0 + 8, 6, cloth ? P.white : wood, { sw: 1.4, rx: 1.5 });
  // on the table: napkin holder, salt and pepper, a sugar bowl, the mail pile
  s += rect(250, TT - 14, 16, 12, P.steel, { sw: 1, rx: 1 }) + poly([[252, TT - 14], [264, TT - 14], [262, TT - 22], [254, TT - 22]], P.white, { sw: 0.9 });
  s += rect(270, TT - 12, 5, 10, P.white, { sw: 0.9, rx: 1.5 }) + rect(277, TT - 12, 5, 10, P.dark, { sw: 0.9, rx: 1.5 });
  if (r.chance(0.5)) s += path(`M226 ${TT - 3}q-1 -12 10 -12q11 0 10 12z`, r.pick([P.blue, P.white, P.mustard]), { sw: 1 }) + rect(232, TT - 18, 8, 4, P.white, { sw: 0.8, rx: 2 });
  else s += prop('mail', 236, TT - 3, 1.8);

  // the hero and the thing
  const s0 = pose === 'sit' ? 1.9 : 1.95;
  const L = hero, infant = infantOf(c);
  const pscale = n => Math.min(2.6, 30 / PROPS[n].w);
  const onTable = n => {
    let t = prop(n, 168, TT - 3, pscale(n));
    if (n === 'form' || n === 'notebook') t += prop('pen', 186, TT - 3, 2);
    if (n === 'dominoes') t += prop('dominoes', 214, TT - 3, 2) + prop('mug', 262, TT - 3, 2);
    if (n === 'laptop' && c.dark) { c.lit(prop(n, 168, TT - 3, pscale(n))); pool(c, 168, TT - 30, 40, 30, '#cdeef2', 0.25); }
    return t;
  };
  const held = ['phone', 'pen', 'glasses'].includes(thing) || (has(thing) && PROPS[thing].ground);
  if (has(thing) && !held && pose !== 'stand') s += onTable(thing);
  else if (!has(thing)) s += prop(r.pick(['mug', 'plate', 'coffee']), 168, TT - 3, 2.2);
  if (thing === 'pen') s += prop(r.pick(['form', 'notebook']), 168, TT - 3, 2.6);
  // the one across the table
  if (across) {
    s += sideChair(318, 210, -1, chairCol);
    s += person(across.look, { x: 296, y: 270, s: 1.85, pose: 'sit', face: -1, arm: 'lap', arm2: 'lap' });
    s += prop(r.pick(['mug', 'plate', 'coffee']), 266, TT - 3, 2);
  }
  pets(c).forEach((p, i) => { s += animal(p.kind, 190 + i * 40, 282, p.kind === 'cat' ? 1.5 : 1.5, p.color, i % 2 === 1); });
  if (pose === 'sit') {
    s += sideChair(108, 209, 1, chairCol);
    const carry = held && !(has(thing) && PROPS[thing].ground) ? thing : null;
    s += person(L, { x: 104, y: 270, s: s0, pose: 'sit', face: 1, arm: carry ? 'fwd' : 'lap', arm2: 'lap', carry });
    if (infant) s += baby(infant.look, 104 + 10 * s0, 270 - 44 * s0, s0 * 0.9);
    if (has(thing) && PROPS[thing].ground) s += prop(thing, 60, 290, Math.min(2.2, 70 / PROPS[thing].h));
  } else {
    // standing at the table's end: serving, lighting a candle, bent over a box
    const carry = pose === 'stand' && has(thing) && !PROPS[thing].ground ? thing : null;
    if (pose !== 'stand' && has(thing)) s += onTable(thing);
    s += sideChair(108, 209, 1, chairCol);
    s += person(L, { x: 106, y: 290, s: s0, pose: pose === 'bend' ? 'bend' : 'stand', face: 1, arm: carry ? 'fwd' : pose === 'reach' ? 'fwd' : 'hang', arm2: 'down', carry });
    if (infant) s += baby(infant.look, 106 + 8 * s0, 290 - 62 * s0, s0 * 0.9);
    if (thing === 'candle' && c.dark) pool(c, 134, 160, 16, 14, P.glow, 0.25);
  }
  return s;
}

// ---- couch ----------------------------------------------------------------
// pose sit | lie (| crouch); prop in hand, on the coffee table, or on the floor. The TV is where we stand.
function couch(c) {
  const { r, o, hero } = c;
  const wall = r.pick(WALLS), FL = 238;
  const pose = o.pose === 'lie' ? 'lie' : o.pose === 'crouch' ? 'crouch' : o.pose === 'stand' || o.pose === 'reach' ? 'stand' : 'sit';
  const thing = o.prop;
  const sofa = r.pick([P.olive, P.teal, P.rust, P.navy, P.plum, P.mustard, mix(P.gray, P.sand, 0.4)]);
  const x0 = 112, x1 = 300, ST = 206; // couch ends, seat top
  let s = rect(0, 0, 400, FL, wall, { sw: 0 }) + line(0, 24, 400, 24, { sw: 1 });
  // window with the radiator under it
  s += homeWindow(c, 18, 56, 78, 104, { curtain: r.chance(0.5) ? r.pick([P.cream, P.sage, P.rose, P.sky]) : null, ac: c.wx === 'heat' });
  s += radiator(22, FL, 70, 46);
  if (r.chance(0.5)) s += prop('plant', 34, 160, 1.5);
  // over the couch: a framed print, the family photos on a shelf
  s += frame(150, 64, 70, 48, r.pick([P.sea, P.mustard, P.rose, P.sky]), r.pick([P.dark, P.woodDark, P.mustard])) + path('M156 106l18-26l12 14l10-8l18 20z', P.white, { sw: 0.8 }) + circle(204, 80, 5, P.yellow, { sw: 0.8 });
  s += rect(234, 104, 56, 5, P.woodDark, { sw: 1.1 }) + photo(c, 238, 80, 22, 24) + frame(264, 86, 16, 18, P.white, P.mustard) + rect(282, 92, 6, 12, P.red, { sw: 0.8 });
  s += outlet(340, 222) + path('M340 226q6 14 -10 16h-40', 'none', { sw: 1 });
  s += floor(c, FL, r.pick([P.wood, mix(P.wood, P.sand, 0.35), P.woodDark]));
  s += ellipse(214, 276, 150, 18, r.pick([P.rose, P.sage, P.sand, P.sky, P.mustard]), { sw: 1.3 }) + ellipse(214, 276, 136, 13, 'none', { sw: 0.8, op: 0.5, dash: '4 3' }) + ellipse(214, 276, 120, 9, 'none', { sw: 0.6, op: 0.35 });
  // floor lamp at the right arm
  const lampOn = c.dark && r.chance(0.6), lx = 330;
  s += prop('lamp', lx, FL + 4, 1.9);
  if (lampOn) { c.lit(poly([[lx - 10.5, FL + 4 - 140.6], [lx + 10.5, FL + 4 - 140.6], [lx + 20, FL + 4 - 110], [lx - 20, FL + 4 - 110]], P.glow, { sw: 1.3 })); lamplight(c, lx, FL - 112, 1.1); pool(c, lx - 40, FL + 20, 100, 20, P.glow, 0.15); }
  // the couch: back, arms, seat cushions, legs
  s += rect(x0 + 10, 156, x1 - x0 - 20, 54, sofa, { rx: 8, sw: 1.5 });
  const nc = 2 + r.int(0, 1), cw = (x1 - x0 - 28) / nc;
  for (let i = 0; i < nc; i++) s += rect(x0 + 14 + i * cw, 162, cw, 44, mix(sofa, P.white, 0.08), { rx: 6, sw: 1.1 });
  s += rect(x0 + 12, ST - 4, x1 - x0 - 24, 22, mix(sofa, P.white, 0.12), { rx: 5, sw: 1.3 });
  for (let i = 1; i < nc; i++) s += line(x0 + 12 + i * (x1 - x0 - 24) / nc, ST - 2, x0 + 12 + i * (x1 - x0 - 24) / nc, ST + 16, { sw: 1 });
  s += rect(x0 + 6, ST + 18, x1 - x0 - 12, 18, mix(sofa, INK, 0.12), { sw: 1.4, rx: 3 });
  for (const ax of [x0, x1 - 24]) s += rect(ax, 182, 24, 54, sofa, { rx: 9, sw: 1.5 }) + line(ax + 4, 192, ax + 20, 192, { sw: 0.6, op: 0.4 });
  s += rect(x0 + 10, FL - 2, 6, 6, P.dark, { sw: 1 }) + rect(x1 - 16, FL - 2, 6, 6, P.dark, { sw: 1 });
  // a throw pillow and a crocheted blanket over the back
  if (r.chance(0.7)) s += rot(-12, x0 + 40, ST - 18, rect(x0 + 26, ST - 34, 28, 26, r.pick([P.mustard, P.rose, P.cream, P.red]), { rx: 6, sw: 1.2 }));
  if (r.chance(0.5)) s += path(`M${x1 - 80} 158q20 -6 50 0l-2 34l-6 -4l-6 4l-6 -4l-6 4l-6 -4l-6 4l-6 -4z`, r.pick([P.cream, P.rose, P.sage]), { sw: 1.1 }) + shade(x1 - 78, 158, 46, 30, 'cross', 0.6);

  // the coffee table in front, to the right
  const ty = 258, tl = 218, tr = 338;
  const tableTop = () => {
    let t = rect(tl, ty, tr - tl, 7, r.pick([P.woodDark, P.wood, P.dark]), { sw: 1.3, rx: 1.5 }) + capsule([[tl + 6, ty + 7], [tl + 6, 292]], 3, P.woodDark) + capsule([[tr - 6, ty + 7], [tr - 6, 292]], 3, P.woodDark) + rect(tl + 6, 280, tr - tl - 12, 4, P.woodDark, { sw: 1 });
    t += rect(tl + 14, 272, 30, 8, P.white, { sw: 0.8 }) + rect(tl + 16, 268, 26, 4, P.red, { sw: 0.8 });
    return t;
  };
  // what is on the table
  const onTable = [];
  const handy = ['phone', 'remote', 'laptop', 'book', 'notebook', 'pen', 'comb', 'bottle', 'mug', 'coffee', 'plate', 'pizza', 'sandwich', 'charger', 'glasses', 'mail', 'envelope'];
  let carry = null, floorThing = null;
  if (thing === 'takeout') onTable.push('takeout');
  else if (thing === 'shoes' || thing === 'bucket' || (has(thing) && PROPS[thing].ground) || ['backpack', 'tote', 'groceries', 'laundrybag', 'trashbag', 'basket', 'fan', 'box', 'package'].includes(thing)) floorThing = thing;
  else if (handy.includes(thing) || has(thing)) carry = thing;
  if (thing !== 'remote' && r.chance(0.7)) onTable.push('remote');
  onTable.push(r.pick(['mug', 'coffee', 'bottle', 'takeout', 'mail']));
  // people on the couch
  const comps = folks(c), infant = infantOf(c), kid = comps.find(k => k.kind === 'child');
  const comb = thing === 'comb' && kid;
  const s0 = 1.85, fy = 270;
  const hx = pose === 'lie' ? 0 : comps.length && !comb ? 166 : r.pick([170, 200]);
  let back = '', front = '';
  if (pose === 'lie') {
    // lying full length, head on the left arm: a standing figure turned on its back
    const fx = x1 - 12, axis = ST + 4 - 7 * 1.75;
    back += rot(-90, fx, axis, person(hero, { x: fx, y: axis, s: 1.75, face: 1, arm: carry ? 'fwd' : 'down', arm2: 'down', carry: carry && !['laptop'].includes(carry) ? carry : null }));
    if (carry === 'laptop') back += prop('laptop', fx - 80, axis - 14, 2.2);
    if (r.chance(0.6)) back += path(`M${fx - 70} ${axis - 10}q30 -10 66 -4l10 24h-82z`, r.pick([P.rose, P.cream, P.sage, P.plum]), { sw: 1.2 }) + shade(fx - 72, axis - 14, 84, 26, 'cross', 0.5);
    comps.slice(0, 1).forEach(k => { front += rect(40, 240, 50, 30, r.pick([P.mustard, P.rose, P.sage]), { rx: 8, sw: 1.3 }) + person(k.look, { x: 58, y: 290, s: s0, pose: 'sit', face: 1, arm: 'lap', carry: r.pick([null, 'phone', 'mug']) }); });
  } else if (pose === 'crouch' || pose === 'stand') {
    comps.forEach((k, i) => { back += person(k.look, { x: 250 - i * 46, y: fy, s: s0, pose: 'sit', face: 0, arm: 'lap', carry: k.kind === 'teen' ? 'phone' : null }); });
    front += person(hero, { x: 150, y: 290, s: 1.95, pose, face: pose === 'stand' ? r.pick([1, 0]) : 1, arm: carry ? 'fwd' : 'low', carry });
    if (infant) front += pose === 'crouch' ? baby(infant.look, 196, 270, 2) : baby(infant.look, 166, 290 - 62 * 1.95, 1.9);
  } else {
    let i = 0;
    for (const k of comps) {
      if (comb && k === kid) { front += person(k.look, { x: hx + 4, y: 292, s: s0, pose: 'crouch', face: 0, arm: 'lap' }); continue; }
      const kx = hx + (i % 2 ? -1 : 1) * (52 + (i >> 1) * 40); i++;
      back += person(k.look, { x: kx, y: fy, s: s0, pose: 'sit', face: kx > hx ? r.pick([0, -1]) : 0, arm: r.pick(['lap', 'fwd']), carry: k.kind === 'teen' || k.kind === 'adult' ? r.pick([null, 'phone', 'mug']) : null });
    }
    back += person(hero, { x: hx, y: fy, s: s0, pose: 'sit', face: 0, arm: carry ? 'fwd' : 'lap', arm2: comb ? 'mouth' : 'lap', carry });
    if (infant) back += baby(infant.look, hx + 2, fy - 48 * s0, s0 * 0.95);
  }
  s += back;
  pets(c).forEach((p, i) => {
    if (p.kind === 'cat') s += animal('cat', x1 - 14, 184, 1.5, p.color, true);
    else s += animal('dog', 120 + i * 40, 294, 1.6, p.color);
  });
  s += tableTop();
  onTable.forEach((n, i) => { s += prop(n, tl + 30 + i * 36, ty, Math.min(2.4, 28 / PROPS[n].w)); });
  if (floorThing === 'shoes') s += prop('shoes', (pose === 'lie' ? 130 : hx) - 30, 294, 2.2) + rot(25, hx + 12, 294, prop('shoes', hx + 12, 294, 1.6));
  else if (floorThing === 'bucket') {
    s += prop('bucket', 120, 296, 2) + ellipse(120, 6, 22, 5, mix(P.wood, wall, 0.5), { sw: 0, op: 0.7 });
    for (let i = 0; i < 3; i++) s += path(`M120 ${40 + i * 70}q-2.5 5 0 6.5q2.5 -1.5 0 -6.5z`, P.sky, { sw: 0.8 });
  } else if (floorThing) s += prop(floorThing, 110, 296, Math.min(2.2, 70 / PROPS[floorThing].h));
  s += front;
  // the TV is in front of them: its cold light on the couch after dark
  if (c.dark) {
    pool(c, pose === 'lie' ? 200 : hx + 20, 200, 100, 50, '#9fc4ff', lampOn ? 0.08 : 0.15);
    if (carry === 'phone' || carry === 'laptop') pool(c, pose === 'lie' ? 150 : hx, 150, 26, 22, '#cdeef2', 0.25);
  }
  return s;
}

// ---- bathroom -------------------------------------------------------------
// the hero from behind at the sink, their face in the medicine-cabinet mirror.
// pose stand | reach | bend (over the sink) | sit (tub edge) | crouch (helping a child)
function bathroom(c) {
  const { r, o, hero } = c;
  const FL = 250, thing = o.prop;
  const pose = ['stand', 'reach', 'bend', 'sit', 'crouch'].includes(o.pose) ? o.pose : 'stand';
  const tileCol = r.pick([P.white, mix(P.sea, P.white, 0.45), mix(P.rose, P.white, 0.45), mix(P.yellow, P.white, 0.6), mix(P.sky, P.white, 0.5)]);
  const trim = r.pick([P.dark, P.teal, P.navy, P.plum, P.green]);
  const wall = r.pick([P.white, mix(P.cream, P.sky, 0.3), mix(P.cream, P.sage, 0.3), P.cream]);
  const TY = 148; // top of the tile wainscot
  let s = rect(0, 0, 400, FL, wall, { sw: 0 });
  s += rect(0, TY, 400, FL - TY, tileCol, { sw: 0 }) + shade(0, TY, 400, FL - TY, 'brick', 0.8) + rect(0, TY - 5, 400, 6, trim, { sw: 1.2 }) + rect(0, TY + 8, 400, 3, trim, { sw: 0.8 });
  // exhaust grille, the frosted window up high
  s += rect(150, 12, 22, 16, P.white, { sw: 1 }) + rep(4, i => line(153, 16 + i * 3, 169, 16 + i * 3, { sw: 0.7 }));
  const fr = mix(mix(c.T.sky[0], c.T.sky[1], 0.6), P.white, 0.45);
  s += rect(318, 30, 56, 64, fr, { sw: 1.4 }) + shade(318, 30, 56, 64, 'dots', 0.4) + rect(318, 30, 56, 64, 'none', { sw: 4, stroke: P.white }) + line(318, 62, 374, 62, { sw: 2.4, stroke: P.white }) + rect(312, 94, 68, 5, P.white, { sw: 1.1 });
  if (c.wx === 'rain') s += rep(6, i => line(326 + i * 8, 36 + (i % 3) * 6, 324 + i * 8, 46 + (i % 3) * 6, { sw: 0.8, stroke: P.white, op: 0.8 }));
  s += prop(r.pick(['plant', 'bottle', 'candle']), 340, 94, 1.2);
  // floor: tiny hex tiles
  s += rect(0, FL, 400, 50, P.white, { sw: 0 }) + shade(0, FL, 400, 50, 'smalltile', 0.9) + shade(0, FL, 400, 50, 'dots', 0.25) + line(0, FL, 400, FL, { sw: 1.4 });
  // tub at the left with the shower curtain pulled back
  const curtainCol = r.pick([P.sky, P.rose, P.sage, P.mustard, P.white]);
  s += line(0, 40, 128, 40, { sw: 2.4, stroke: P.steel }) + circle(128, 40, 2.6, P.steel, { sw: 1 });
  s += path(`M${0} 40h${34}q-4 60 8 ${164}h-42z`, curtainCol, { sw: 1.3 }) + shade(0, 40, 42, 164, 'dots', 0.5) + rep(5, i => circle(4 + i * 7, 41, 1.8, 'none', { sw: 0.8 }));
  s += path(`M0 204H130Q138 204 138 212V244Q138 250 130 250H0Z`, P.white, { sw: 1.5 }) + line(0, 211, 136, 211, { sw: 0.8, op: 0.5 }) + rect(14, 250, 8, 4, P.dark, { sw: 0.8 }) + rect(118, 250, 8, 4, P.dark, { sw: 0.8 });
  s += rect(90, 196, 12, 8, P.yellow, { rx: 3, sw: 0.9 }) + rect(106, 190, 8, 14, r.pick([P.blue, P.green, P.rose]), { rx: 2, sw: 0.9 });
  if (thing === 'umbrella') s += rot(70, 60, 186, prop('umbrella', 60, 186, 1.6)) + path('M70 206q2 6 0 8', 'none', { sw: 1, stroke: P.sky });
  // toilet at the right, a towel bar, the radiator
  s += rect(330, 148, 50, 40, P.white, { sw: 1.4, rx: 3 }) + rect(326, 144, 58, 6, P.white, { sw: 1.2, rx: 2 }) + rect(332, 156, 8, 3, P.steel, { sw: 0.8 });
  s += path('M318 196H392Q392 222 366 226L362 250H340L338 226Q318 222 318 196Z', P.white, { sw: 1.4 }) + rect(316, 190, 78, 7, P.white, { sw: 1.2, rx: 3 });
  s += rect(306, 140, 12, 14, P.white, { sw: 0.9 }) + circle(312, 156, 4.5, P.white, { sw: 1 }) + circle(312, 156, 1.5, P.dark, { sw: 0 });
  s += line(270, 116, 316, 116, { sw: 2.2, stroke: P.steel });
  if (thing !== 'towel') s += rect(276, 116, 34, 36, r.pick([P.teal, P.rose, P.mustard, P.white]), { sw: 1.2, rx: 1 }) + line(276, 144, 310, 144, { sw: 2, stroke: P.white });
  // the sink and the mirror cabinet
  const sx = 224, my = 52, mw = 84, mh = 86;
  s += rect(sx - mw / 2 - 4, my - 4, mw + 8, mh + 8, P.steel, { sw: 1.4, rx: 2 });
  // the mirror: a bit of the room behind, then the reflection
  const glass = rect(sx - mw / 2, my, mw, mh, '#fff', { sw: 0 });
  let refl = rect(sx - mw / 2, my, mw, mh, mix(wall, P.sky, 0.35), { sw: 0 }) + rect(sx - mw / 2, my + 60, mw, 30, mix(tileCol, P.sky, 0.3), { sw: 0 }) + rect(sx - mw / 2 + 52, my + 6, 30, 90, mix(P.dark, P.sky, 0.25), { sw: 1 });
  const seeFace = pose === 'stand' || pose === 'reach';
  const s0 = 2.05, hx = seeFace ? 196 : pose === 'sit' ? 104 : 168, fy = seeFace ? 302 : 292;
  const kid = folks(c).find(k => k.kind === 'child'), mate = folks(c).find(k => k !== kid);
  if (mate) refl += scaled(sx - mw / 2 + 66, my + 40, 1.2, () => head(mate.look, 0, 0, 'front')) + rect(sx - mw / 2 + 56, my + 50, 20, 40, mate.look.top, { rx: 6, sw: 1 });
  if (seeFace) {
    const rx = sx + 12, ry = my + 46, L = hero, top = L.vest ? P.yellow : L.top;
    refl += rect(rx - 21, ry + 17, 42, 50, top, { rx: 12, sw: 1.3 }) + scaled(rx, ry, 2.05, () => head(L, 0, 0, 'front'));
    if (thing === 'toothbrush') refl += capsule([[rx + 16, ry + 26], [rx + 14, ry + 40], [rx + 4, ry + 12]], 9, top) + circle(rx + 4, ry + 12, 5, L.skin, { sw: 1.2 }) + capsule([[rx + 2, ry + 10], [rx - 6, ry + 10]], 2.4, P.red) + circle(rx - 2, ry + 12, 1.8, P.white, { sw: 0.5 });
    if (thing === 'comb') refl += capsule([[rx + 16, ry + 22], [rx + 26, ry + 4], [rx + 16, ry - 14]], 9, top) + circle(rx + 16, ry - 14, 5, L.skin, { sw: 1.2 });
    if (pose === 'reach') refl += capsule([[rx - 16, ry + 22], [rx - 26, ry + 2], [rx - 30, ry - 20]], 9, top) + circle(rx - 30, ry - 20, 5, L.skin, { sw: 1.2 });
    if (kid) refl += scaled(rx - 36, ry + 30, 1.4, () => head(kid.look, 0, 0, 'front')) + rect(rx - 50, ry + 44, 28, 30, kid.look.top, { rx: 8, sw: 1 });
  }
  refl += line(sx - mw / 2 + 10, my + 70, sx - mw / 2 + 30, my + 10, { sw: 2, stroke: P.white, op: 0.5 }) + line(sx - mw / 2 + 18, my + 76, sx - mw / 2 + 36, my + 22, { sw: 1, stroke: P.white, op: 0.5 });
  s += c.clip(glass, refl) + rect(sx - mw / 2, my, mw, mh, 'none', { sw: 1.2 });
  // the vanity light over the mirror
  const bulbs = rect(sx - 40, my - 18, 80, 8, P.steel, { sw: 1.1, rx: 2 }) + rep(3, i => circle(sx - 26 + i * 26, my - 9, 5, c.dark ? P.glow : P.white, { sw: 1 }));
  s += bulbs;
  if (c.dark) { c.lit(rep(3, i => circle(sx - 26 + i * 26, my - 9, 5, P.glow, { sw: 1 }))); lamplight(c, sx, my + 10, 1.2); pool(c, sx, 190, 120, 60, P.glow, 0.06); }
  // shelf under the mirror: the cup of toothbrushes, a razor, a bottle
  s += rect(sx - 44, my + mh + 6, 88, 5, P.white, { sw: 1.1 });
  if (thing !== 'toothbrush' || !seeFace) s += prop('toothbrush', sx - 28, my + mh + 6, 1.8);
  s += rect(sx + 14, my + mh - 8, 8, 14, P.blue, { rx: 2, sw: 0.9 }) + rect(sx + 28, my + mh - 4, 10, 10, P.white, { rx: 3, sw: 0.9 });
  // pedestal sink
  s += path(`M${sx - 14} 250L${sx - 10} 188H${sx + 10}L${sx + 14} 250Z`, P.white, { sw: 1.4 });
  s += path(`M${sx - 40} 170H${sx + 40}Q${sx + 40} 194 ${sx} 194Q${sx - 40} 194 ${sx - 40} 170Z`, P.white, { sw: 1.5 }) + rect(sx - 42, 166, 84, 6, P.white, { sw: 1.3, rx: 2 });
  s += rect(sx - 26, 158, 7, 8, P.steel, { sw: 1, rx: 1 }) + rect(sx + 19, 158, 7, 8, P.steel, { sw: 1, rx: 1 }) + capsule([[sx, 166], [sx, 156], [sx + 8, 156]], 2.4, P.steel) + text(sx - 22.5, 156, 'H', { size: 4.5 }) + text(sx + 22.5, 156, 'C', { size: 4.5 });
  s += ellipse(sx + 32, 165, 6, 2, P.white, { sw: 0.8 }) + rect(sx + 28, 160, 8, 5, P.pink, { sw: 0.8, rx: 2 });
  // things the prop puts on the sink or the floor
  if (thing === 'pill') s += prop('pill', sx - 30, 166, 1.8);
  if (thing === 'mug' || thing === 'dishes' || thing === 'coffee') s += prop(thing, sx + 50, 166, 1.8);
  if (thing === 'shoes') s += prop('shoes', hx + 60, 294, 2.2);
  if (thing === 'fan') s += prop('fan', 280, 296, 2.4);
  if (thing === 'dishes') s += prop('dishes', 70, 204, 2);

  // ---- people ----
  const L = hero, infant = infantOf(c);
  if (seeFace) {
    if (kid) s += rect(hx - 64, 268, 44, 26, r.pick([P.red, P.blue, P.mustard]), { sw: 1.3, rx: 2 }) + person(kid.look, { x: hx - 42, y: 270, s: s0, face: 2, arm: 'fwd', arm2: 'fwd' });
    const arm = thing === 'toothbrush' ? 'mouth' : thing === 'comb' ? 'up' : pose === 'reach' ? 'fwd' : thing === 'towel' ? 'mouth' : 'fwd';
    const carry = thing === 'towel' ? 'towel' : ['phone', 'mug', 'coffee'].includes(thing) ? thing : null;
    s += person(L, { x: hx, y: fy, s: s0, face: 2, arm: pose === 'reach' ? 'fwd' : arm, arm2: pose === 'reach' ? 'up' : 'fwd', carry });
    if (infant) s += baby(infant.look, hx - 16, fy - 80 * s0, s0);
  } else if (pose === 'bend') {
    s += person(L, { x: 162, y: 292, s: s0, pose: 'bend', face: 1, arm: 'hang', arm2: 'hang', carry: thing === 'toothbrush' || thing === 'towel' ? thing : null });
    if (kid) s += person(kid.look, { x: 300, y: 290, s: s0, face: -1, arm: 'fwd' });
  } else if (pose === 'sit') {
    s += person(L, { x: hx, y: 270, s: 1.9, pose: 'sit', face: 1, arm: ['phone', 'mug', 'toothbrush', 'comb', 'towel'].includes(thing) ? 'fwd' : 'lap', carry: ['phone', 'mug', 'toothbrush', 'comb', 'towel'].includes(thing) ? thing : null });
    if (c.dark && thing === 'phone') pool(c, hx + 30, 150, 24, 20, '#cdeef2', 0.25);
    if (kid) s += person(kid.look, { x: 220, y: 290, s: s0, face: -1, arm: 'down' });
  } else {
    // crouch: down at a child's height, or at the tub
    if (kid) s += rect(sx - 26, 266, 46, 26, r.pick([P.red, P.blue, P.mustard]), { sw: 1.3, rx: 2 }) + person(kid.look, { x: sx - 2, y: 268, s: s0, face: -1, arm: thing === 'toothbrush' ? 'mouth' : 'down' });
    s += person(L, { x: kid ? 140 : 168, y: 292, s: s0, pose: 'crouch', face: 1, arm: 'fwd', carry: has(thing) && !['fan', 'shoes', 'dishes', 'umbrella'].includes(thing) ? thing : null });
    if (infant) s += baby(infant.look, 190, 268, 2);
  }
  pets(c).forEach((p, i) => { s += animal(p.kind, 270 + i * 30, 296, 1.5, p.color, true); });
  return s;
}

export const scenes = { bedroom, kitchen, table, couch, bathroom };
