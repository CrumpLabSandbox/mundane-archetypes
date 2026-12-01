// figure.js — people and animals. A standing adult is 100 units tall with feet at (0,0).
import { INK, P, SKIN, HAIRC, circle, ellipse, path, rect, line, poly, capsule, scaled } from './ink.js';
import { prop, PROPS } from './props.js';

const TOPS = [P.brick, P.mustard, P.teal, P.slate, P.navy, P.plum, P.rose, P.sage, P.olive, P.cream, P.rust, P.blue, P.gray, P.white, P.green];
const BOTS = [P.navy, P.dark, P.slate, '#3b4a63', P.olive, '#6b5a48', P.gray, '#22262e'];
const CLOTH = [P.plum, P.teal, P.mustard, P.rose, P.navy, P.cream, P.brick, P.sage];
const AGE = { baby: 0.4, child: 0.62, teen: 0.9, adult: 1, elder: 0.95 };

// 'f-elder', 'm', 'child', 'x-teen' -> { g, age }
export function parseWho(code = '') {
  const o = {};
  for (const p of String(code).split('-')) {
    if (['f', 'm', 'x'].includes(p)) o.g = p;
    else if (AGE[p]) o.age = p;
  }
  return o;
}

export function makeLook(r, { g = r.pick(['f', 'm']), age = 'adult' } = {}, wear) {
  const si = r.int(0, SKIN.length - 1);
  const hf = ['long', 'bob', 'bun', 'pony', 'afro', 'braids', 'curly', 'locs', 'hijab', 'wrap', 'short', 'long', 'bun'];
  const hm = ['short', 'short', 'buzz', 'bald', 'afro', 'locs', 'cap', 'beanie', 'curly', 'short', 'buzz'];
  let hair = r.pick(g === 'f' ? hf : g === 'm' ? hm : [...hf, ...hm]);
  if ((age === 'child' || age === 'baby') && ['bald', 'hijab', 'wrap'].includes(hair)) hair = 'short';
  if (age === 'elder' && hair === 'pony') hair = 'bun';
  const hairC = age === 'elder' ? r.pick([HAIRC[4], HAIRC[5], HAIRC[4]]) : si >= 2 ? r.pick([HAIRC[0], HAIRC[0], HAIRC[1]]) : r.pick([HAIRC[0], HAIRC[1], HAIRC[2], HAIRC[3], HAIRC[6]]);
  const L = {
    g, age, skin: SKIN[si], hair, hairC, top: r.pick(TOPS), bot: r.pick(BOTS), cloth: r.pick(CLOTH),
    shoe: r.pick([P.dark, P.white, '#22262e', P.brick]), skirt: g === 'f' && r.chance(0.2),
    beard: g === 'm' && age !== 'child' && age !== 'teen' && r.chance(0.3), glasses: r.chance(age === 'elder' ? 0.5 : 0.15),
  };
  return applyWear(L, wear);
}

// wear: scrubs | vest | apron | whites | suit | coat | uniform | hoodie | pajamas | robe | backpack | headphones
export function applyWear(L, wear) {
  for (const w of String(wear || '').split('+')) switch (w) {
    case 'scrubs': L.top = L.bot = P.sea; L.skirt = false; break;
    case 'vest': L.vest = true; break;
    case 'apron': L.apron = true; break;
    case 'whites': L.top = P.white; L.bot = '#3b3f4a'; L.apron = true; L.skirt = false; break;
    case 'suit': L.top = L.bot = P.navy; L.skirt = false; break;
    case 'coat': L.coat = true; break;
    case 'uniform': L.top = '#3b4a63'; L.bot = '#2b3345'; L.skirt = false; break;
    case 'hoodie': L.hair = 'hood'; break;
    case 'pajamas': L.top = L.bot = P.sky; L.skirt = false; L.shoe = L.skin; break;
    case 'robe': L.coat = true; L.top = P.rose; L.shoe = L.skin; break;
    case 'backpack': L.backpack = true; break;
    case 'headphones': L.headphones = true; break;
  }
  return L;
}

// ---- head ---------------------------------------------------------------
// view: 'side' (facing right) | 'front' | 'back'. Exported so scenes can draw a head alone
// (on a pillow, in a mirror). Wrap in scaled() to size it.
export function head(L, hx, hy, view = 'side') {
  const R = L.age === 'child' || L.age === 'baby' ? 10.5 : 8.5;
  const side = view === 'side', h = L.hair, hc = L.hairC, cl = L.cloth;
  let o = '';
  if (h === 'long' || h === 'locs' || h === 'braids') o += rect(side ? hx - R - 2 : hx - R - 1, hy - 2, side ? R + 3 : 2 * R + 2, R + 12, hc, { rx: 4 });
  if (h === 'bob') o += rect(side ? hx - R - 2 : hx - R - 1.5, hy - 3, side ? R + 5 : 2 * R + 3, R + 5, hc, { rx: 4 });
  if (h === 'pony' && side) o += capsule([[hx - R + 1, hy - 3], [hx - R - 4, hy + 3], [hx - R - 3, hy + 11]], 3.2, hc);
  if (h === 'hijab') o += path(`M${hx - R - 2} ${hy}Q${hx - R - 4} ${hy + 16} ${hx - 9} ${hy + 21}L${hx + 9} ${hy + 21}Q${hx + R + 3} ${hy + 12} ${hx + R + 1} ${hy}Z`, cl);
  if (h === 'hood') o += path(`M${hx - R - 2} ${hy - 2}Q${hx - R - 3} ${hy + 12} ${hx - 6} ${hy + 14}L${hx + 6} ${hy + 14}Q${hx + R + 2} ${hy + 8} ${hx + R + 1} ${hy}Z`, L.top);
  const bare = ['bald', 'buzz', 'kufi', 'kippah'].includes(h);
  const cover = { hijab: cl, wrap: cl, beanie: cl, hood: L.top }[h] || hc;
  const big = { afro: R + 4.5, curly: R + 2.4, wrap: R + 2.2, hijab: R + 1.6, hood: R + 2 }[h] || R + 0.9;
  if (view === 'back') {
    o += circle(hx, hy, bare ? R : big, bare ? L.skin : cover);
    if (h === 'buzz') o += path(`M${hx - R} ${hy}A${R} ${R} 0 0 1 ${hx + R} ${hy}Z`, hc, { sw: 0, op: 0.6 });
  } else if (bare) {
    o += circle(hx, hy, R, L.skin);
    if (h === 'buzz') o += path(`M${hx - R} ${hy - 1}A${R} ${R} 0 0 1 ${hx + R * (side ? 0.8 : 1)} ${hy - (side ? 4 : 1)}Z`, hc, { sw: 0, op: 0.6 });
  } else {
    o += circle(hx - (side ? 1.2 : 0), hy - 1.2, big, cover);
    o += ellipse(hx + (side ? 2.3 : 0), hy + (side ? 1.5 : 2), side ? R - 2.3 : R - 2, R - 1.9, L.skin);
  }
  if (h === 'locs' || h === 'braids') for (let i = -1; i <= 1; i++) o += line(hx + (side ? -R + 2 + i * 2.2 : i * 6), hy + R - 1, hx + (side ? -R + 2 + i * 2.2 : i * 6), hy + R + 9, { sw: 0.8, op: 0.5, stroke: side || view === 'back' ? P.cream : hc });
  if (h === 'pony' && view === 'back') o += capsule([[hx, hy - 2], [hx, hy + 12]], 3.2, hc);
  if (h === 'bun') o += circle(side ? hx - R + 1.5 : hx, hy - R - 2, 3.8, hc);
  if (h === 'wrap') o += circle(side ? hx - 2 : hx, hy - R - 2.5, 3.6, cl);
  if (h === 'cap') {
    o += path(`M${hx - R - 1} ${hy - 2}A${R + 1} ${R + 1} 0 0 1 ${hx + R + 1} ${hy - 2}Z`, cl);
    if (side) o += rect(hx + R - 1, hy - 4.2, 8, 2.4, cl, { rx: 1 });
    else if (view === 'front') o += rect(hx - 6, hy - 3.6, 12, 2.2, cl, { rx: 1 });
  }
  if (h === 'beanie') o += path(`M${hx - R - 1} ${hy - 2.5}A${R + 1} ${R + 2} 0 0 1 ${hx + R + 1} ${hy - 2.5}Z`, cl) + line(hx - R - 1, hy - 4.5, hx + R + 1, hy - 4.5, { sw: 1, op: 0.6 });
  if (h === 'hat') o += path(`M${hx - R + 1} ${hy - R + 2}A${R - 1} ${R + 1} 0 0 1 ${hx + R - 1} ${hy - R + 2}Z`, cl) + ellipse(hx, hy - R + 2.5, R + 6, 2.6, cl);
  if (h === 'kufi') o += rect(hx - R + 1.5, hy - R - 1.4, 2 * R - 3, 5.5, cl, { rx: 2.2 });
  if (h === 'kippah') o += ellipse(hx - (side ? 2.5 : 0), hy - R + 0.6, 5, 2, cl);
  if (view !== 'back') {
    if (L.beard) o += side
      ? path(`M${hx - 1} ${hy + 5}Q${hx + 3} ${hy + 11} ${hx + 8} ${hy + 4.5}Q${hx + 4} ${hy + 7} ${hx - 1} ${hy + 5}Z`, hc, { sw: 1 })
      : path(`M${hx - 5.5} ${hy + 4}Q${hx} ${hy + 12} ${hx + 5.5} ${hy + 4}Q${hx} ${hy + 7.5} ${hx - 5.5} ${hy + 4}Z`, hc, { sw: 1 });
    if (side) o += circle(hx + 5.3, hy + 0.4, 0.95, INK, { sw: 0 });
    else o += circle(hx - 2.7, hy + 1.2, 0.95, INK, { sw: 0 }) + circle(hx + 2.7, hy + 1.2, 0.95, INK, { sw: 0 }) + (L.beard ? '' : line(hx - 1.5, hy + 5, hx + 1.5, hy + 5, { sw: 0.9 }));
    if (L.glasses) o += side
      ? circle(hx + 5.2, hy + 0.4, 2.3, 'none', { sw: 0.9 }) + line(hx + 3, hy + 0.2, hx - 3, hy - 0.5, { sw: 0.9 })
      : circle(hx - 2.8, hy + 1.2, 2.3, 'none', { sw: 0.9 }) + circle(hx + 2.8, hy + 1.2, 2.3, 'none', { sw: 0.9 });
  }
  if (L.headphones) {
    o += path(`M${hx - (side ? 1 : R + 1)} ${hy}A${R + 1.5} ${R + 2.5} 0 0 1 ${hx + (side ? -1 : R + 1)} ${hy}`, 'none', { sw: 1.8 });
    o += side || view === 'back' && false ? rect(hx - 3.5, hy - 2.5, 5, 6.5, P.dark, { rx: 2 }) : rect(hx - R - 2.5, hy - 2.5, 3.5, 6.5, P.dark, { rx: 1.5 }) + rect(hx + R - 1, hy - 2.5, 3.5, 6.5, P.dark, { rx: 1.5 });
  }
  return o;
}

// ---- body ---------------------------------------------------------------
const POSE = {
  stand: { hip: [0, -48], sh: [0, -77], hd: [1.5, -90], lf: [[1, -25], [2, -3]], lb: [[-2, -25], [-3, -3]], arm: 'down', arm2: 'down' },
  walk: { hip: [0, -48], sh: [1, -77], hd: [3, -90], lf: [[7, -27], [11, -3]], lb: [[-4, -25], [-12, -5]], arm: 'back', arm2: 'low' },
  sit: { hip: [0, -32], sh: [-2, -61], hd: [0, -74], lf: [[17, -32], [18, -3]], lb: [[15, -31], [15, -3]], arm: 'lap', arm2: 'lap' },
  bend: { hip: [0, -48], sh: [15, -68], hd: [26, -74], lf: [[1, -25], [2, -3]], lb: [[-2, -25], [-3, -3]], arm: 'hang', arm2: 'hang' },
  lean: { hip: [0, -48], sh: [-4, -76], hd: [-2.5, -89], lf: [[5, -25], [9, -3]], lb: [[1, -25], [2, -3]], arm: 'down', arm2: 'down' },
  crouch: { hip: [-2, -22], sh: [4, -49], hd: [8, -61], lf: [[13, -27], [8, -3]], lb: [[9, -22], [2, -3]], arm: 'low', arm2: 'low' },
};
// elbow and hand offsets from the shoulder
const ARM = {
  down: [[1, 15], [3, 30]], back: [[-4, 14], [-7, 28]], low: [[5, 15], [11, 27]], fwd: [[5, 13], [15, 8]],
  out: [[9, 7], [20, 5]], up: [[6, -8], [9, -23]], mouth: [[8, 11], [9, -5]], lap: [[5, 14], [14, 22]],
  push: [[6, 15], [16, 19]], hip: [[-6, 13], [1, 23]], hang: [[1, 14], [2, 28]],
};
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const shoe = (f, L, dx = 2) => ellipse(f[0] + dx, f[1] + 1.6, 4.6, 2.3, L.shoe, { sw: 1.2 });
const hand = (p, L) => circle(p[0], p[1], 2.6, L.skin, { sw: 1.2 });

function held(name, p, o = {}) {
  const d = PROPS[name];
  if (d && d.ground) return prop(name, p[0] + d.w / 2 - 1, 0, 1);
  return prop(name, p[0], p[1], 1, { anchor: 'grip', ...o });
}

function sideFig(L, o) {
  const ps = POSE[o.pose] || POSE.stand;
  const a1 = ARM[o.arm || (o.carry && ps.arm === 'back' ? 'down' : ps.arm)], a2 = ARM[o.arm2 || ps.arm2];
  const top = L.vest ? P.yellow : L.top, { hip, sh, hd } = ps;
  const armPts = a => [add(sh, [0, 2]), add(sh, a[0]), add(sh, a[1])];
  let s = '';
  const back = armPts(a2);
  s += capsule(back, 5, top) + hand(back[2], L);
  if (L.backpack) s += rect(sh[0] - 15, sh[1] + 1, 9, 23, L.cloth, { rx: 3 });
  s += capsule([add(hip, [-1, 0]), ...ps.lb], 6.5, L.bot) + shoe(ps.lb[1], L);
  s += capsule([hip, ...ps.lf], 6.5, L.bot) + shoe(ps.lf[1], L);
  const standing = o.pose !== 'sit' && o.pose !== 'crouch' && o.pose !== 'bend';
  if (L.skirt && standing) s += poly([[hip[0] - 8, hip[1] - 4], [hip[0] + 8, hip[1] - 4], [hip[0] + 10, hip[1] + 22], [hip[0] - 10, hip[1] + 22]], top);
  s += capsule([add(sh, [0, 4]), L.coat && standing ? add(hip, [0, 12]) : add(hip, [0, -2])], L.coat ? 16 : 14, top);
  if (L.vest) s += line(sh[0] - 6, sh[1] + 12, sh[0] + 6, sh[1] + 12, { sw: 2, stroke: P.steel });
  if (L.apron) s += rect(sh[0] + 2, sh[1] + 8, 6.5, hip[1] - sh[1] + 2, P.white, { rx: 1, sw: 1.2 });
  s += head(L, hd[0], hd[1], 'side');
  const front = armPts(a1);
  if (o.carry) s += held(o.carry, front[2]);
  s += capsule(front, 5, top) + hand(front[2], L);
  return s;
}

function frontFig(L, o, isBack) {
  const sit = o.pose === 'sit', dy = sit ? 16 : 0;
  const top = L.vest ? P.yellow : L.top;
  let s = '';
  for (const k of [-1, 1]) {
    const pts = sit ? [[k * 5, -32], [k * 6.5, -28], [k * 6.5, -3]] : [[k * 4.6, -46], [k * (o.pose === 'walk' ? 6 : 4.8), -3]];
    s += capsule(pts, 7, L.bot) + ellipse(pts[pts.length - 1][0], -1.4, 3.6, 2.6, L.shoe, { sw: 1.2 });
  }
  if (L.skirt && !sit) s += poly([[-9, -52], [9, -52], [11, -26], [-11, -26]], top);
  const armOf = k => {
    const m = k === 1 ? o.arm : o.arm2;
    if (m === 'up') return [[k * 11, -75 + dy], [k * 15, -88 + dy], [k * 15, -101 + dy]];
    if (m === 'fwd' || m === 'lap' || m === 'out' || m === 'push') return [[k * 11, -75 + dy], [k * 12, -62 + dy], [k * 4, -59 + dy]];
    if (m === 'mouth') return [[k * 11, -75 + dy], [k * 13, -66 + dy], [k * 5, -78 + dy]];
    if (m === 'hip') return [[k * 11, -75 + dy], [k * 17, -62 + dy], [k * 10, -52 + dy]];
    return [[k * 11, -75 + dy], [k * 12.5, -61 + dy], [k * 12, -47 + dy]];
  };
  const arms = [armOf(-1), armOf(1)];
  const behind = isBack ? (o.arm === 'fwd' || o.arm === 'lap') : false;
  const drawArms = () => arms.map(a => capsule(a, 5, top) + hand(a[2], L)).join('');
  if (behind) s += drawArms();
  s += rect(-9.5, -80 + dy, 19, L.coat && !sit ? 46 : 35, top, { rx: 6 });
  if (L.vest) s += line(-9, -66 + dy, 9, -66 + dy, { sw: 2, stroke: P.steel });
  if (L.apron && !isBack) s += rect(-6.5, -72 + dy, 13, 28, P.white, { rx: 1, sw: 1.2 });
  if (L.backpack) s += isBack ? rect(-8, -78 + dy, 16, 23, L.cloth, { rx: 4 }) : line(-6, -79 + dy, -6, -62 + dy, { sw: 2.2, stroke: L.cloth }) + line(6, -79 + dy, 6, -62 + dy, { sw: 2.2, stroke: L.cloth });
  s += head(L, 0, -90 + dy, isBack ? 'back' : 'front');
  if (o.carry) s += held(o.carry, arms[1][2]);
  if (!behind) s += drawArms();
  return s;
}

// person(look, { x, y, s, pose, arm, arm2, face, carry })
//   x,y   feet position.   s  scale (1 = 100 units tall adult; age scales it further)
//   pose  stand | walk | sit | bend | lean | crouch
//   arm   near arm: down | back | low | fwd | out | up | mouth | lap | push | hip | hang   (arm2 = far arm)
//   face  1 right, -1 left, 0 toward viewer, 2 away from viewer
//   carry prop name held in the near hand (ground props like cart/stroller roll in front)
export function person(L, o = {}) {
  const s = (o.s || 1) * (AGE[L.age] || 1), face = o.face ?? 1;
  return scaled(o.x || 0, o.y || 0, s, () => (face === 0 || face === 2 ? frontFig(L, o, face === 2) : sideFig(L, o)), face === -1);
}

// A swaddled baby, origin at centre. Carried at a chest or laid in a crib.
export function baby(L, x, y, s = 1) {
  return scaled(x, y, s, () => rect(-6, -2, 12, 13, L.cloth || P.cream, { rx: 5 }) + circle(0, -5, 5.2, L.skin) + path('M-4.5 -7A5 5 0 0 1 4.5 -7', 'none', { sw: 1 }) + circle(-1.6, -4.5, 0.6, INK, { sw: 0 }) + circle(1.6, -4.5, 0.6, INK, { sw: 0 }));
}

// animal('dog'|'cat'|'pigeon'|'rat', x, y, s, colour, flip) — feet at (x,y), facing right.
export function animal(kind, x, y, s = 1, col = P.wood, flip = false) {
  return scaled(x, y, s, () => {
    if (kind === 'dog') return capsule([[-9, -11], [-9, -1]], 3, col) + capsule([[9, -11], [9, -1]], 3, col) + capsule([[-12, -15], [-18, -24]], 2.4, col)
      + rect(-13, -21, 26, 12, col, { rx: 5 }) + capsule([[-6, -11], [-6, -1]], 3, col) + capsule([[12, -11], [12, -1]], 3, col)
      + rect(8, -31, 13, 11, col, { rx: 4 }) + rect(18, -26, 7, 5, col, { rx: 2 }) + poly([[9, -30], [11, -36], [14, -30]], P.dark, { sw: 1 }) + circle(16, -27, 0.9, INK, { sw: 0 }) + circle(25, -24.5, 1.1, INK, { sw: 0 });
    if (kind === 'cat') return capsule([[-9, -4], [-15, -6], [-16, -15]], 2.2, col) + rect(-10, -11, 19, 11, col, { rx: 5 })
      + circle(9, -13, 5.6, col) + poly([[5, -17], [6, -22], [9, -18]], col, { sw: 1 }) + poly([[10, -18], [13, -22], [13.5, -16.5]], col, { sw: 1 }) + circle(8, -13.5, 0.7, INK, { sw: 0 }) + circle(11.5, -13.5, 0.7, INK, { sw: 0 });
    if (kind === 'rat') return path('M-7 -2Q-14 -1 -17 -5', 'none', { sw: 1 }) + ellipse(0, -3.5, 7.5, 3.5, P.gray) + circle(6.5, -4.5, 2.6, P.gray) + circle(5.5, -7, 1.3, P.pink, { sw: 0.8 });
    return line(-1, -3, -1, 0, { sw: 1 }) + line(2, -3, 2, 0, { sw: 1 }) + ellipse(0, -6, 6.5, 4, P.steel) + circle(6, -10, 2.8, P.slate) + poly([[8.5, -10.5], [11.5, -9.5], [8.5, -8.8]], P.mustard, { sw: 0.8 }) + poly([[-5, -7], [-11, -5], [-5, -4]], P.slate, { sw: 1 });
  }, flip);
}
