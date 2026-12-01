// shops.js — the bodega, the grocery, the laundromat, the salon. See dev/SCENES.md.
import { P, INK, rect, circle, ellipse, path, poly, line, text, g, capsule, shade, mix, sky, precip, pool, scaled } from '../ink.js';
import { person, head, baby, animal } from '../figure.js';
import { prop, PROPS } from '../props.js';

// ---- shared bits -----------------------------------------------------------
const kindOf = (c, list) => (list.includes(c.o.kind) ? c.o.kind : c.r.pick(list));
const crowdOf = c => c.o.crowd ?? c.r.int(0, 2);
const fit = (str, w, max) => Math.max(4, Math.min(max, w / (String(str).length * 0.54 + 0.6)));
function board(x, y, w, h, str, fill = P.white, ink = INK, o = {}) {
  const size = fit(str, w - 4, o.size || h * 0.72);
  return rect(x, y, w, h, fill, { rx: o.rx ?? 1.5, sw: o.sw ?? 1.2 }) + text(x + w / 2, y + h / 2 + size * 0.34, str, { size, fill: ink, ls: o.ls, weight: o.weight });
}
const tube = (x, y, w) => rect(x, y, w, 6, '#fffbe6', { rx: 3 });
const steam = (x, y, n = 3, h = 22) => Array.from({ length: n }, (_, i) => path(`M${x + i * 7} ${y}q-4 ${-h / 4} 0 ${-h / 2}t0 ${-h / 2}`, 'none', { sw: 1, stroke: P.white, op: 0.9 })).join('');
const stance = (p, def = 'stand') => ({ stand: 'stand', walk: 'walk', lean: 'lean', bend: 'bend', crouch: 'crouch', sit: 'sit', reach: 'stand', lie: 'sit' }[p] || def);
const ground = name => !!(name && PROPS[name] && PROPS[name].ground);
const SKINS = ['#e6b790', '#8a5a3a'];
const GOODS = [P.red, P.mustard, P.teal, P.white, P.orange, P.blue, P.sage, P.rose, P.yellow, P.cream, P.green, P.plum];
// a street seen through glass: sky with no skyline, a far building line, the sidewalk
function outside(c, x, y, w, h) {
  let s = sky(c, x, y, w, h, { skyline: false });
  s += rect(x, y + h * 0.55, w, h * 0.3, mix(P.brick, c.T.sky[1], c.dark ? 0.2 : 0.45), { sw: 0 });
  for (let wx = x + 4; wx < x + w - 6; wx += 14) s += rect(wx, y + h * 0.6, 7, 9, c.dark ? P.glow : mix(P.navy, P.slate, 0.5), { sw: 0, op: c.dark ? 0.7 : 1 });
  s += rect(x, y + h * 0.85, w, h * 0.15, mix(P.concrete, c.T.sky[1], 0.3), { sw: 0 });
  return c.clip(rect(x, y, w, h, '#fff', { sw: 0 }), s + precip(c, x, y, w, h));
}
// companions beside a figure; animals on the floor
function companions(c, x, y, s, dir, face, o = {}) {
  let out = '', i = 0;
  for (const k of c.comp) {
    if (k.kind === 'baby') continue;
    if (k.kind === 'cat' && o.noCat) continue;
    const cx = x + dir * i * 30 * s; i++;
    out += k.look ? person(k.look, { x: cx, y, s, face, arm: k.kind === 'child' ? 'fwd' : r0(c, ['down', 'hip']), pose: o.pose }) : animal(k.kind, cx, y, s * 1.1, k.color, face === -1);
  }
  return out;
}
const r0 = (c, arr) => c.r.pick(arr);
const chestBaby = (c, x, y, s, f, pose) => { const b = c.comp.find(k => k.kind === 'baby'); return b ? baby(b.look, x + f * 6 * s, y - (pose === 'sit' ? 46 : 62) * s, s) : ''; };

// ---- bodega -----------------------------------------------------------------
const BODEGA = ['CORNER DELI & GROCERY', 'LA ESQUINA DELI', 'STAR DELI GROCERY', 'NEW LUCKY GOURMET', 'AL-NOOR DELI', '24 HR DELI', 'BEST CHOICE DELI', 'J & M GROCERY'];

function bodega(c) {
  const { r, o, hero } = c;
  c.noTint = true;
  const staff = !!o.staff, crowd = crowdOf(c);
  const name = String(o.sign || r.pick(BODEGA)).toUpperCase();
  const FY = 252, GY = 288, CT = 186, X0 = 104, X1 = 298;
  const wall = r.pick([P.cream, '#e9dcc0', '#dfe3cf']);
  let s = rect(0, 0, 400, FY, wall, { sw: 0 }) + rect(0, FY, 400, 48, '#d8d2c2', { sw: 0 }) + shade(0, FY, 400, 48, 'checker', 0.5) + line(0, FY, 400, FY);
  // drop ceiling, tubes, the round security mirror
  s += rect(0, 0, 400, 26, P.white, { sw: 0 }) + shade(0, 0, 400, 26, 'tile', 0.35) + line(0, 26, 400, 26, { sw: 1.2 });
  s += tube(40, 10, 90) + tube(230, 10, 90) + circle(368, 40, 11, '#cfd8dc', { sw: 1.4 }) + path('M360 36q6 -6 14 -2', 'none', { sw: 0.8, stroke: P.white }) + line(368, 26, 368, 29, { sw: 1.2 });

  // ---- left: back counter with the grill and the coffee
  s += rect(18, 26, 26, 52, P.steel, { sw: 1.4 });
  s += board(4, 32, 96, 26, 'BACON EGG & CHEESE', P.dark, P.yellow, { size: 7.5 }) + text(52, 54, `$${r.pick(['4.50', '5.00', '5.50', '6.00'])} · ROLL OR HERO`, { size: 5, fill: P.cream });
  s += poly([[-4, 78], [66, 78], [78, 104], [-4, 104]], P.steel, { sw: 1.4 }) + shade(-4, 80, 80, 22, 'vlines', 0.4) + line(-4, 104, 78, 104, { sw: 2 }) + circle(60, 98, 2, P.glow, { sw: 0.8 });
  s += rect(-4, 168, 104, 10, P.dark, { sw: 1.4 }) + rect(-4, 178, 104, 74, P.steel, { sw: 1.4 }) + shade(-4, 178, 104, 74, 'vlines', 0.35);
  s += rect(0, 160, 66, 8, '#55504a', { sw: 1.2 }); // the griddle
  s += ellipse(16, 159, 9, 3, P.yellow, { sw: 1 }) + circle(16, 158, 2.6, P.orange, { sw: 0.6 }) + rect(32, 154, 20, 6, P.wood, { rx: 3, sw: 1 }) + rect(34, 151, 14, 4, P.rust, { rx: 2, sw: 0.8 }) + capsule([[54, 150], [62, 158]], 1.4, P.steel) + steam(20, 148, 3, 30);
  // coffee: two urns, a stack of blue paper cups
  for (const ux of [70, 88]) s += rect(ux - 7, 134, 14, 34, P.steel, { rx: 2 }) + rect(ux - 8, 130, 16, 5, P.dark, { rx: 2, sw: 1 }) + rect(ux - 2, 160, 4, 5, P.dark, { sw: 0.8 }) + line(ux - 4, 140, ux - 4, 158, { sw: 0.8, stroke: P.white, op: 0.7 });
  s += board(60, 120, 36, 9, r.pick(['REGULAR', 'COFFEE']), P.white, INK, { size: 5 });
  for (let i = 0; i < 4; i++) s += poly([[2 + i * 0, 168 - i * 5], [12, 168 - i * 5], [12.6, 163 - i * 5], [1.4, 163 - i * 5]], P.blue, { sw: 0.9 });
  s += rect(1, 145, 12, 3, P.white, { sw: 0.8 });

  // ---- middle: the wall behind the clerk
  s += rect(110, 60, 186, 6, P.woodDark) + rect(110, 66, 186, 70, '#3a3430', { sw: 1.4 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 17; i++) {
    const x = 114 + i * 10.6, y = 69 + j * 16.6, col = mix(r.pick(GOODS), '#3a3430', 0.25);
    s += rect(x, y, 8.4, 11, mix(P.cream, '#3a3430', 0.15), { sw: 0.6 }) + rect(x, y, 8.4, 4, col, { sw: 0 }) + line(x, y + 13.5, x + 8.4, y + 13.5, { sw: 0.5, stroke: P.yellow, op: 0.7 });
  }
  // lotto sign and the camera monitor above
  const lotto = board(196, 32, 92, 22, 'LOTTO · PLAY HERE', P.yellow, P.red, { size: 8.5 });
  s += lotto + rect(114, 32, 34, 25, P.dark, { rx: 2 });
  for (let i = 0; i < 4; i++) s += rect(116.5 + (i % 2) * 15, 34.5 + (i >> 1) * 10.5, 14, 9.5, ['#8fa3a8', '#7f9499', '#9aaeb2', '#8a9ea2'][i], { sw: 0.4 }) + rect(119 + (i % 2) * 15 + r.int(0, 6), 39 + (i >> 1) * 10.5, 3, 4, P.dark, { sw: 0 });
  s += board(154, 40, 36, 12, 'NO LOOSIES', P.white, P.red, { size: 5 });
  // shelf under the packs: cans of coffee, aspirin cards, candles
  s += line(110, 160, 296, 160, { sw: 2 });
  for (let i = 0; i < 6; i++) s += rect(114 + i * 10, 146, 8, 14, P.yellow, { rx: 1, sw: 0.9 }) + rect(114 + i * 10, 146, 8, 3, P.red, { sw: 0 });
  for (let i = 0; i < 4; i++) s += rect(180 + i * 8, 140, 6, 20, P.white, { rx: 2.5, sw: 0.9 }) + rect(180 + i * 8, 146, 6, 8, r.pick([P.red, P.blue, P.mustard, P.green]), { sw: 0 });
  for (let i = 0; i < 5; i++) s += rect(222 + i * 13, 144, 11, 16, P.white, { sw: 0.8 }) + rect(224 + i * 13, 147, 7, 5, r.pick([P.red, P.blue, P.orange]), { sw: 0 });

  // ---- right: drink cooler, the door to the street
  s += rect(298, 52, 72, 200, P.steel, { sw: 1.5 }) + board(302, 56, 64, 12, 'ICE COLD', P.blue, P.white, { size: 7 });
  for (const dx of [302, 336]) {
    s += rect(dx, 72, 31, 176, '#d8eef0', { sw: 1.3 });
    for (let j = 0; j < 5; j++) {
      s += line(dx, 104 + j * 32, dx + 31, 104 + j * 32, { sw: 1 });
      for (let i = 0; i < 4; i++) { const bx = dx + 4 + i * 7, col = r.pick([P.red, P.orange, P.green, P.blue, P.yellow, P.teal, P.white]); s += rect(bx, 104 + j * 32 - 22, 5, 22, col, { rx: 1.5, sw: 0.7 }) + rect(bx + 1, 104 + j * 32 - 25, 3, 3, P.dark, { sw: 0 }); }
    }
    s += capsule([[dx + 27, 130], [dx + 27, 170]], 1.6, P.dark) + line(dx + 5, 78, dx + 12, 96, { sw: 1, stroke: P.white, op: 0.8 });
  }
  s += outside(c, 372, 52, 40, 200) + rect(372, 52, 40, 200, 'none', { sw: 2.4 }) + line(376, 52, 376, 252, { sw: 1.2 });
  s += rect(380, 70, 22, 9, '#3a2230', { rx: 2, sw: 1 }) + text(391, 77, 'OPEN', { size: 6.5, fill: c.dark ? '#ffd0c0' : P.red });
  // chip rack on the customer side
  s += capsule([[346, 252], [346, 112]], 1.6, P.dark) + capsule([[394, 252], [394, 112]], 1.6, P.dark);
  for (let j = 0; j < 4; j++) {
    s += line(344, 126 + j * 30, 396, 126 + j * 30, { sw: 1.4 });
    for (let i = 0; i < 4; i++) s += path(`M${349 + i * 12} ${128 + j * 30}l10 0l-1 22q-4 2 -8 0z`, r.pick([P.yellow, P.red, P.orange, P.blue, P.green, P.plum]), { sw: 1 }) + rect(352 + i * 12, 134 + j * 30, 4, 4, P.white, { sw: 0 });
  }
  s += rect(344, 102, 52, 12, P.red, { rx: 1.5, sw: 1.2 }) + text(370, 111, 'CHIPS 2/$3', { size: 5.5, fill: P.white });

  // ---- people behind the counter
  const clerkLook = staff ? hero : { ...c.extra(), apron: r.chance(0.3) };
  const cust = staff ? c.extra() : hero;
  const deal = o.prop || r.pick(['sandwich', 'coffee', 'lottery', 'cash']);
  const counterItem = { sandwich: 'coffee', coffee: 'sandwich', lottery: 'cash', cash: 'sandwich' }[deal] || r.pick(['coffee', 'sandwich']);
  const cpose = staff ? stance(o.pose) : r.pick(['stand', 'stand', 'lean']);
  const cs = staff ? 1.95 : 1.72, clx = staff ? 190 : 184, cly = 250;
  if (staff) s += companions(c, 138, cly, 1.7, -1, 0, { noCat: true });
  if (cpose === 'bend' || cpose === 'crouch' || cpose === 'walk') {
    s += person(clerkLook, { x: clx - 14, y: cly, s: cs, face: 1, pose: 'bend', arm: 'hang', arm2: 'hang' });
  } else {
    const hold = staff && !ground(deal) ? deal : null;
    s += person(clerkLook, { x: clx, y: cpose === 'sit' ? cly + 14 : cly, s: cs, face: 0, pose: cpose === 'sit' ? 'sit' : 'stand', arm: hold || r.chance(0.5) ? 'fwd' : 'down', arm2: o.pose === 'reach' && staff ? 'up' : 'down', carry: hold });
  }
  if (staff) s += chestBaby(c, clx, cly, cs * 0.9, 1);

  // ---- the counter: front face, top, scratch-off case, register, plexiglass
  s += rect(X0, CT, X1 - X0, FY - CT + 1, P.woodDark, { sw: 1.6 }) + shade(X0, CT + 4, X1 - X0, FY - CT - 4, 'planks', 0.4);
  s += rect(X0 + 8, CT + 14, 40, 26, P.yellow, { sw: 1 }) + text(X0 + 28, CT + 25, 'WE ACCEPT', { size: 4.5 }) + text(X0 + 28, CT + 35, 'EBT', { size: 9, fill: P.blue, weight: 700 });
  s += rect(X0 + 56, CT + 12, 66, 44, P.white, { sw: 1.2 });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) s += rect(X0 + 59 + i * 10.5, CT + 15 + j * 13.5, 8, 11, r.pick([P.red, P.yellow, P.blue, P.green, P.orange, P.pink]), { sw: 0.7 });
  s += board(X1 - 64, CT + 14, 54, 14, 'CARDS $5 MIN', P.white, P.red, { size: 6 }) + rect(X1 - 64, CT + 34, 54, 14, P.red, { sw: 1 }) + text(X1 - 37, CT + 44, 'ATM INSIDE', { size: 5.5, fill: P.white });
  s += rect(X0 - 4, CT - 6, X1 - X0 + 8, 8, P.wood, { rx: 1.5 });
  // scratch-off case
  s += rect(X0 + 6, CT - 26, 64, 20, '#d8eef0', { op: 0.8 });
  for (let i = 0; i < 7; i++) s += rect(X0 + 9 + i * 8.6, CT - 23, 7, 14, r.pick([P.red, P.yellow, P.blue, P.green, P.orange, P.plum]), { sw: 0.6 }) + rect(X0 + 10 + i * 8.6, CT - 18, 5, 4, P.gray, { sw: 0 });
  s += rect(X0 + 6, CT - 26, 64, 20, 'none', { sw: 1.3 });
  // register
  s += rect(232, CT - 20, 36, 14, P.cream, { rx: 2 }) + rect(238, CT - 34, 24, 15, P.dark, { rx: 1.5 }) + rect(240, CT - 32, 20, 9, '#9fd5b0', { sw: 0.6 }) + text(250, CT - 25.5, `$${r.int(1, 12)}.${r.pick(['00', '25', '50', '75', '99'])}`, { size: 5, fill: P.dark });
  s += rect(274, CT - 14, 14, 8, P.dark, { rx: 1, sw: 1 }) + rect(276, CT - 18, 10, 5, P.steel, { sw: 0.7 });
  // gum and lighters near the customer
  s += rect(X0 + 76, CT - 14, 30, 8, P.red, { sw: 1 });
  for (let i = 0; i < 5; i++) s += rect(X0 + 78 + i * 5.6, CT - 19, 4, 6, r.pick([P.yellow, P.blue, P.green, P.pink, P.orange]), { rx: 1, sw: 0.5 });
  // plexiglass over the counter with a pass-through cut out
  const PX0 = X0 + 4, PX1 = X1 - 4, HX0 = 206, HX1 = 262, HY = CT - 36;
  const pane = `M${PX0} 82L${PX1} 82L${PX1} ${CT - 6}L${HX1} ${CT - 6}L${HX1} ${HY}Q${HX1} ${HY - 8} ${HX1 - 8} ${HY - 8}L${HX0 + 8} ${HY - 8}Q${HX0} ${HY - 8} ${HX0} ${HY}L${HX0} ${CT - 6}L${PX0} ${CT - 6}Z`;
  s += path(pane, '#d6ecef', { op: 0.28, sw: 0 }) + path(pane, 'none', { sw: 1.3 });
  s += rect(PX0 - 2, 78, PX1 - PX0 + 4, 5, P.steel, { sw: 1.1 });
  s += line(PX0 + 14, 96, PX0 + 40, 122, { sw: 1.4, stroke: P.white, op: 0.7 }) + line(PX0 + 22, 96, PX0 + 34, 108, { sw: 1, stroke: P.white, op: 0.6 }) + line(PX1 - 30, 92, PX1 - 12, 110, { sw: 1.4, stroke: P.white, op: 0.7 });
  // stickers and a charger strip hung on the glass
  s += rect(PX0 + 8, 132, 22, 14, P.white, { sw: 0.8 }) + text(PX0 + 19, 141, 'NO CHECKS', { size: 4 });
  s += line(PX1 - 18, 83, PX1 - 18, 90, { sw: 0.8 }) + rect(PX1 - 26, 90, 16, 28, P.white, { sw: 0.8 });
  for (let i = 0; i < 3; i++) s += rect(PX1 - 24, 93 + i * 8, 12, 6, r.pick([P.dark, P.white, P.blue]), { sw: 0.5 });

  // ---- the cat, the deal on the counter
  const catCol = (c.comp.find(k => k.kind === 'cat') || {}).color || r.pick([P.dark, P.wood, P.white, P.gray, P.orange]);
  const catOnCounter = r.chance(0.5);
  if (catOnCounter) s += animal('cat', X0 + 42, CT - 26, 1.3, catCol, r.chance(0.5));
  s += prop(counterItem, HX0 + 16, CT - 6, 1.6);
  if (!staff && !ground(deal) && deal !== o.prop) s += prop(deal, HX0 + 38, CT - 6, 1.6);

  // ---- customer side
  const hp = staff ? 'stand' : stance(o.pose);
  const cx = 292;
  if (!staff) s += companions(c, 352, GY, 1.75, 1, -1, { noCat: true });
  const nq = [0, 1, 2, 2][crowd];
  for (let i = 0; i < nq; i++) s += person(c.extra(), { x: 352 + (staff ? 0 : 30 * c.comp.filter(k => k.kind !== 'baby' && k.kind !== 'cat').length) + i * 40, y: GY + 4, s: 1.8, face: r.pick([-1, -1, 0]), arm: r.pick(['down', 'hip', 'fwd']), carry: r.pick([null, 'phone', 'coffee', null]) });
  if (crowd >= 3) s += person(c.extra(), { x: 342, y: FY + 6, s: 1.3, face: 2 });
  const carry = staff ? (r.chance(0.5) ? 'cash' : null) : (o.prop && !ground(o.prop) ? o.prop : null);
  if (hp === 'bend' || hp === 'crouch') {
    // stooping for the cat on the floor
    s += animal('cat', cx - 50, GY, 1.4, catCol, false);
    s += person(cust, { x: cx, y: GY, s: 1.85, face: -1, pose: hp, arm: 'hang', arm2: 'hang', carry });
  } else if (hp === 'sit') {
    s += rect(cx - 16, GY - 36, 26, 36, P.blue, { rx: 1, sw: 1.3 }) + shade(cx - 16, GY - 36, 26, 36, 'cross', 0.5) + text(cx - 3, GY - 16, 'MILK', { size: 5, fill: P.white });
    s += person(cust, { x: cx, y: GY, s: 1.75, face: -1, pose: 'sit', arm: carry ? 'fwd' : 'lap', carry });
  } else {
    s += person(cust, { x: staff ? cx + 8 : cx, y: GY, s: staff ? 1.72 : 1.88, face: -1, pose: hp === 'walk' ? 'stand' : hp, arm: o.pose === 'reach' ? 'out' : carry ? 'push' : 'push', arm2: 'down', carry });
  }
  if (!staff) s += chestBaby(c, cx, GY, 1.88, -1, hp);
  if (!catOnCounter && hp !== 'bend' && hp !== 'crouch') s += animal('cat', 74, GY + 4, 1.5, catCol, false);
  // cases of water stacked by the grill
  s += rect(-6, GY - 34, 46, 16, P.sky, { rx: 2, sw: 1.3 }) + rect(-6, GY - 18, 46, 18, P.sky, { rx: 2, sw: 1.3 }) + shade(-6, GY - 34, 46, 34, 'vlines', 0.5) + text(17, GY - 7, 'SPRING', { size: 5, fill: P.blue });
  return s;
}

// ---- grocery ----------------------------------------------------------------
const MARKET = ['FAMILY FOOD MARKET', 'FRESH WAY MARKET', 'GOOD PRICE FOODS', 'VALUE FOOD CENTER', 'NEIGHBORHOOD MARKET', 'BEST FARE', 'SUPER SAVER', 'CITY FRESH'];
const FRUITSTAND = ['FRUIT & VEGETABLE', 'GREEN VALLEY PRODUCE', 'FRESH FRUIT MARKET', 'GOLDEN FARM', 'SUNRISE PRODUCE', '24 HR FRUIT & VEG'];
// one shelf of goods, facings in runs of 2–4
function facings(r, x0, x1, y, h) {
  let s = '', x = x0 + 2;
  while (x < x1 - 8) {
    const type = r.int(0, 3), col = r.pick(GOODS), n = r.int(2, 4);
    const w = type === 0 ? r.range(9, 13) : type === 1 ? 7 : type === 2 ? 6 : 11, ih = type === 0 ? h * r.range(0.65, 0.95) : type === 1 ? h * 0.5 : type === 2 ? h * 0.85 : h * 0.6;
    for (let i = 0; i < n && x + w < x1; i++, x += w + 1) {
      if (type === 0) s += rect(x, y - ih, w, ih, col, { sw: 0.9 }) + rect(x + 1.5, y - ih * 0.7, w - 3, ih * 0.3, P.white, { sw: 0, op: 0.8 });
      else if (type === 1) s += rect(x, y - ih, w, ih, col, { sw: 0.9, rx: 1 }) + line(x, y - ih * 0.5, x + w, y - ih * 0.5, { sw: 1.6, stroke: P.white, op: 0.8 });
      else if (type === 2) s += path(`M${x} ${y}L${x} ${y - ih * 0.6}Q${x} ${y - ih * 0.75} ${x + 2} ${y - ih * 0.8}L${x + 2} ${y - ih}L${x + 4} ${y - ih}L${x + 4} ${y - ih * 0.8}Q${x + 6} ${y - ih * 0.75} ${x + 6} ${y - ih * 0.6}L${x + 6} ${y}Z`, col, { sw: 0.9 });
      else s += path(`M${x} ${y}L${x + 1} ${y - ih}L${x + w - 1} ${y - ih}L${x + w} ${y}Z`, col, { sw: 0.9 }) + line(x + 1, y - ih + 2, x + w - 1, y - ih + 2, { sw: 0.6, op: 0.5 });
    }
    x += 2;
  }
  return s;
}
function shelfUnit(r, x0, x1, top, rows, gap) {
  let s = rect(x0, top, x1 - x0, rows * gap + 4, '#e9e6dc', { sw: 1.4 });
  for (let j = 0; j < rows; j++) {
    const y = top + (j + 1) * gap;
    s += facings(r, x0, x1, y - 1, gap - 8) + rect(x0, y - 1, x1 - x0, 5, P.white, { sw: 1.1 });
    for (let x = x0 + 8; x < x1 - 10; x += r.int(18, 30)) s += rect(x, y, r.chance(0.15) ? 12 : 7, 3.5, r.chance(0.15) ? P.red : P.yellow, { sw: 0.5 });
  }
  return s;
}
function storeShell(c, FY) {
  let s = rect(0, 0, 400, FY, '#e9e6dc', { sw: 0 }) + rect(0, FY, 400, 300 - FY, '#d9d4c6', { sw: 0 }) + shade(0, FY, 400, 300 - FY, 'tile', 0.45) + line(0, FY, 400, FY);
  s += rect(0, 0, 400, 26, P.white, { sw: 0 }) + shade(0, 0, 400, 26, 'tile', 0.3) + line(0, 26, 400, 26, { sw: 1.2 });
  for (const x of [20, 150, 280]) s += tube(x, 9, 100);
  // shine on the waxed floor
  for (let i = 0; i < 3; i++) s += line(60 + i * 120, FY + 16 + i * 8, 120 + i * 120, FY + 16 + i * 8, { sw: 1.4, stroke: P.white, op: 0.6 });
  return s;
}

function grocery(c) {
  const kind = kindOf(c, ['aisle', 'checkout', 'produce']);
  return kind === 'aisle' ? grAisle(c) : kind === 'checkout' ? grCheckout(c) : grProduce(c);
}

function grAisle(c) {
  const { r, o } = c;
  c.noTint = true;
  const staff = !!o.staff, crowd = crowdOf(c), FY = 238, GY = 290;
  const hero = staff && !o.wear ? { ...c.hero, apron: true } : c.hero;
  let s = storeShell(c, FY);
  // overstock cartons on top of the gondola
  for (let x = -4; x < 400; x += r.int(30, 48)) if (r.chance(0.6)) s += rect(x, 34, r.int(24, 36), 18, r.pick([P.wood, '#c49a68', P.sand]), { sw: 1.2 }) + line(x + 10, 34, x + 10, 40, { sw: 2, stroke: P.cream });
  s += shelfUnit(r, -4, 404, 52, 4, 40) + rect(-4, 216, 408, FY - 216, P.slate, { sw: 1.3 }) + shade(-4, 216, 408, FY - 216, 'vlines', 0.4);
  for (const x of [96, 200, 304]) s += rect(x - 2, 52, 4, FY - 52, P.steel, { sw: 1 });
  // shelf talkers and a sale tag sticking out
  s += rect(124, 133, 16, 12, P.red, { sw: 0.9 }) + text(132, 142, 'SALE', { size: 4.6, fill: P.white }) + rect(256, 173, 18, 12, P.yellow, { sw: 0.9 }) + text(265, 182, '2/$5', { size: 5 });
  // the hanging aisle sign
  const no = r.int(2, 14), cats = r.pick([['RICE', 'BEANS', 'SPICES'], ['CEREAL', 'COFFEE', 'TEA'], ['PASTA', 'SAUCE', 'CANNED'], ['SOAP', 'PAPER', 'CLEANING'], ['SNACKS', 'SODA', 'JUICE'], ['BABY', 'HEALTH', 'BEAUTY'], ['HISPANIC', 'ASIAN', 'KOSHER']]);
  s += line(150, 26, 150, 30, { sw: 1 }) + line(250, 26, 250, 30, { sw: 1 }) + rect(140, 30, 120, 22, P.navy, { rx: 2, sw: 1.3 }) + circle(156, 41, 8, P.yellow, { sw: 1 }) + text(156, 44.5, no, { size: 9, weight: 700 }) + text(209, 44, cats.join(' · '), { size: fit(cats.join(' · '), 92, 7), fill: P.white });
  // people
  const pose = staff ? (o.pose ? stance(o.pose) : r.pick(['crouch', 'stand', 'reach'])) : o.pose || r.pick(['reach', 'stand', 'bend']);
  const f = r.pick([1, -1]), hx = 200;
  const others = [0, 1, 1, 2][crowd];
  for (let i = 0; i < others; i++) {
    const x = i ? 360 : 44, L = c.extra();
    s += person(L, { x, y: GY - 6, s: 1.75, face: i ? -1 : 1, pose: 'stand', arm: r.pick(['push', 'up', 'fwd']), carry: r.pick(['cart', 'basket', null]) });
  }
  let carry = o.prop, arm = 'fwd', arm2 = 'down';
  if (!staff && !carry) carry = r.pick(['cart', 'basket', 'cart']);
  if (staff && !carry) carry = 'box';
  if (carry === 'cart') arm = 'push';
  if (carry === 'basket') arm = 'down';
  let p = pose;
  if (pose === 'reach') { p = 'stand'; if (carry === 'cart' || carry === 'basket') arm2 = 'up'; else { arm = 'up'; } }
  if (p === 'lie' || p === 'sit') p = 'crouch';
  if (p === 'walk' && carry !== 'cart') p = 'walk';
  if ((p === 'crouch' || p === 'bend') && carry === 'cart') { s += prop('cart', hx - f * 46, GY, 1.9, { flip: f < 0 }); carry = null; arm = 'low'; }
  if (staff && p === 'crouch') s += prop('box', hx + f * 34, GY + 2, 2.2);
  s += companions(c, hx - f * 52, GY, 1.85, -f, f);
  s += person(hero, { x: hx, y: GY, s: 1.95, face: f, pose: p, arm: p === 'crouch' || p === 'bend' ? (carry && carry !== 'box' ? 'fwd' : 'low') : arm, arm2, carry: p === 'crouch' && carry === 'box' ? null : carry });
  s += chestBaby(c, hx, GY, 1.95, f, p);
  return s;
}

function grCheckout(c) {
  const { r, o } = c;
  c.noTint = true;
  const staff = !!o.staff, crowd = crowdOf(c), FY = 200, GY = 290, CT = 192, CB = 258;
  const name = String(o.sign || r.pick(MARKET)).toUpperCase();
  let s = storeShell(c, FY);
  // the front windows to the street, posters taped up
  s += rect(0, 32, 400, 14, P.green, { sw: 1.2 }) + text(200, 43, name, { size: 9, fill: P.white, ls: 1 });
  s += outside(c, 0, 50, 400, 120);
  for (let x = 0; x <= 400; x += 80) s += rect(x - 3, 50, 6, 120, P.steel, { sw: 1.2 });
  s += rect(-2, 168, 404, 8, P.steel, { sw: 1.2 }) + line(0, 50, 400, 50, { sw: 1.6 });
  const POST = [['SALE', P.red, P.yellow], ['2 FOR $5', P.yellow, P.red], ['WE ACCEPT EBT', P.white, P.blue], ['FRESH MEAT', P.white, P.red], ['NOW HIRING', P.white, P.green], ['GALLON MILK $3.99', P.yellow, P.blue]];
  for (let i = 0; i < 5; i++) { const [t, bg, fg] = r.pick(POST); s += board(10 + i * 80 + r.int(0, 20), 58 + r.int(0, 10), 44, 26, t, bg, fg, { size: 8 }); }
  // the next lanes over, their lights
  for (const [x, n] of [[56, -1], [344, 1]]) s += rect(x - 2, 60, 4, FY - 60, P.steel, { sw: 1 }) + rect(x - 9, 58, 18, 14, P.white, { rx: 2, sw: 1.1 }) + text(x, 68.5, String(5 + n), { size: 9, fill: P.navy, weight: 700 });
  s += rect(20, 160, 80, 40, P.slate, { sw: 1.2 }) + rect(300, 160, 100, 40, P.slate, { sw: 1.2 });
  // our lane: light pole with the number, the register
  const lane = 5;
  s += rect(298, 70, 4, 140, P.steel, { sw: 1 }) + rect(288, 58, 24, 18, P.white, { rx: 2, sw: 1.3 }) + text(300, 72, String(lane), { size: 13, fill: P.red, weight: 700 });
  if (r.chance(0.35)) s += board(260, 80, 80, 12, 'EXPRESS 10 ITEMS', P.yellow, INK, { size: 6 });
  // cashier behind the counter, then the counter itself
  const worker = staff ? (o.wear ? c.hero : { ...c.hero, vest: false, apron: true }) : { ...c.extra(), top: r.pick([P.red, P.green, P.navy]), apron: r.chance(0.4) };
  const cust = staff ? c.extra() : c.hero;
  const cs = staff ? 1.95 : 1.75, cwx = 262;
  if (staff) s += companions(c, cwx + 56, CB - 2, 1.7, 1, -1);
  s += person(worker, { x: cwx, y: CB - 2, s: cs, face: -1, arm: 'low', arm2: r.pick(['fwd', 'down']), carry: staff && o.prop && !ground(o.prop) && o.prop !== 'groceries' ? o.prop : r.pick(['bottle', 'box', null]) });
  if (staff) s += chestBaby(c, cwx, CB - 2, cs, -1);
  s += rect(14, CT, 330, CB - CT, P.slate, { sw: 1.6 }) + rect(14, CT + 8, 330, CB - CT - 8, mix(P.slate, P.steel, 0.4), { sw: 0 }) + shade(14, CT + 8, 330, CB - CT - 8, 'vlines', 0.35);
  s += rect(10, CT - 5, 222, 7, '#2e2b28', { rx: 3 }) + rect(232, CT - 5, 116, 7, P.steel, { rx: 1.5 });
  // groceries riding the belt, a divider bar
  let bx = 26;
  const items = ['box', 'bottle', 'groceries', 'can', 'box', 'bag', 'bottle', 'can'];
  while (bx < 200) {
    const t = r.pick(items), col = r.pick(GOODS);
    if (t === 'box') { const h = r.int(16, 24); s += rect(bx, CT - 5 - h, 13, h, col, { sw: 1 }) + rect(bx + 2, CT - 5 - h * 0.6, 9, h * 0.3, P.white, { sw: 0 }); bx += 15; }
    else if (t === 'bottle') { s += path(`M${bx} ${CT - 5}l0 -14q0 -3 3 -4l0 -5l4 0l0 5q3 1 3 4l0 14z`, col, { sw: 1 }); bx += 12; }
    else if (t === 'can') { s += rect(bx, CT - 15, 8, 10, col, { rx: 1, sw: 1 }) + rect(bx + 9, CT - 15, 8, 10, col, { rx: 1, sw: 1 }); bx += 19; }
    else if (t === 'bag') { s += path(`M${bx} ${CT - 5}q-1 -14 4 -16l10 0q5 2 4 16z`, r.pick([P.yellow, P.orange, P.green, P.white]), { sw: 1 }); bx += 20; }
    else { s += ellipse(bx + 6, CT - 9, 7, 4, r.pick([P.red, P.orange, P.green]), { sw: 1 }) + ellipse(bx + 14, CT - 9, 6, 4, r.pick([P.yellow, P.sage]), { sw: 1 }); bx += 22; }
    if (r.chance(0.12)) { s += rect(bx, CT - 9, 22, 4, P.dark, { rx: 1.5, sw: 1 }); bx += 26; }
  }
  // the scanner, the card reader, the register screen, the bag carousel
  s += rect(236, CT - 7, 34, 4, '#9fd5d0', { sw: 1 }) + rect(272, CT - 22, 14, 18, P.dark, { rx: 2 }) + line(272, CT - 13, 286, CT - 13, { sw: 0.8, stroke: P.red });
  s += capsule([[214, CT - 5], [214, CT - 26]], 2, P.dark) + rect(206, CT - 40, 16, 18, P.dark, { rx: 2 }) + rect(208, CT - 38, 12, 7, '#9fd5b0', { sw: 0.5 }) + rect(208, CT - 29, 12, 5, P.gray, { sw: 0.5 });
  s += capsule([[320, CT - 5], [320, CT - 50]], 2.2, P.dark) + rect(300, CT - 74, 40, 26, P.dark, { rx: 2 }) + rect(303, CT - 71, 34, 18, '#9fd5b0', { sw: 0.6 }) + text(320, CT - 59, `$${r.int(8, 140)}.${r.int(10, 99)}`, { size: 7, fill: P.dark, font: 'monospace' });
  s += capsule([[352, CT - 4], [352, CT - 46]], 1.8, P.steel);
  for (let i = 0; i < 3; i++) s += path(`M${338 + i * 10} ${CT - 44}l4 0l1 20q-2 6 -6 0z`, P.white, { sw: 0.9, op: 0.9 }) + text(340 + i * 10, CT - 30, '', { size: 4 });
  s += rect(18, CT + 14, 44, 22, P.white, { sw: 1 }) + text(40, CT + 24, 'LANE', { size: 5 }) + text(40, CT + 33, String(lane), { size: 8, fill: P.red, weight: 700 });
  // the impulse rack at the near end: gum, candy, the magazines
  s += rect(76, 150, 40, 112, P.dark, { sw: 1.4 });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) s += rect(79 + i * 12.5, 154 + j * 17, 10, 14, r.pick(GOODS), { sw: 0.7 });
  for (let i = 0; i < 2; i++) s += rect(79 + i * 18, 224, 16, 22, r.pick([P.rose, P.sky, P.yellow, P.white]), { sw: 0.8 }) + rect(81 + i * 18, 236, 12, 7, mix(SKINS[i], P.white, 0.1), { sw: 0 }) + line(81 + i * 18, 228, 93 + i * 18, 228, { sw: 1.4, stroke: P.red });
  // customers on the near side
  const nq = [0, 1, 2, 3][crowd];
  for (let i = 0; i < nq; i++) s += person(c.extra(), { x: 50 - i * 40, y: GY + 2 - i * 2, s: 1.8, face: 1, arm: r.pick(['push', 'down', 'fwd']), carry: r.pick(['cart', 'basket', null, 'phone']) });
  const hx = staff ? 150 : 178, hs = staff ? 1.62 : 1.92;
  let carry = staff ? r.pick(['groceries', 'wallet', 'phone']) : o.prop || r.pick(['groceries', 'box', 'wallet']);
  const pose = staff ? 'stand' : stance(o.pose);
  if (!staff) s += companions(c, hx - 42, GY, 1.85, -1, 1);
  if (carry === 'cart') s += person(cust, { x: hx - 44, y: GY, s: hs, face: 1, pose: 'stand', arm: 'push', arm2: o.pose === 'reach' ? 'fwd' : 'down', carry: 'cart' });
  else s += person(cust, { x: hx, y: GY, s: hs, face: 1, pose: pose === 'sit' || pose === 'crouch' ? 'stand' : pose, arm: o.pose === 'reach' ? 'out' : 'push', arm2: carry === 'basket' ? 'down' : 'down', carry });
  if (!staff) s += chestBaby(c, carry === 'cart' ? hx - 44 : hx, GY, hs, 1, 'stand');
  return s;
}

function grProduce(c) {
  const { r, o } = c;
  const staff = !!o.staff, crowd = crowdOf(c), FY = 236, GY = 290;
  const name = String(o.sign || r.pick(FRUITSTAND)).toUpperCase();
  let s = sky(c, 0, 0, 100, 250, { skyline: false });
  // the avenue going away on the left: far buildings, small windows
  for (const [bx, bw, bt, col] of [[-6, 34, 120, P.sand], [26, 30, 150, P.gray], [52, 44, 104, mix(P.brick, P.cream, 0.4)]]) {
    s += rect(bx, bt, bw, 240 - bt, mix(col, c.T.sky[1], 0.35), { sw: 1.1 });
    for (let wy = bt + 6; wy < 226; wy += 12) for (let wx = bx + 5; wx < bx + bw - 6; wx += 9) s += rect(wx, wy, 4, 6, c.dark && r.chance(0.4) ? P.glow : mix(col, INK, 0.35), { sw: 0 });
  }
  // the building: brick, windows above, the store window under the awning
  const brick = r.pick([P.brick, mix(P.brick, P.dark, 0.25), P.rust, mix(P.sand, P.brick, 0.4)]);
  s += rect(92, -4, 312, FY + 4, brick, { sw: 1.6 }) + shade(92, -4, 312, FY + 4, 'brick', 0.5);
  for (let i = 0; i < 4; i++) {
    const wx = 112 + i * 72, on = c.dark && r.chance(0.5);
    s += rect(wx, 6, 32, 40, on ? P.glow : mix(P.navy, P.slate, 0.5), { sw: 1.3 }) + line(wx, 26, wx + 32, 26, { sw: 1 }) + rect(wx - 3, 46, 38, 4, P.cream, { sw: 1 });
    if (on) c.lit(rect(wx, 6, 32, 40, P.glow, { sw: 1.3 }) + line(wx, 26, wx + 32, 26, { sw: 1 }));
  }
  // the shop window under the awning: shelves dimly inside
  const win = mix(P.navy, P.slate, 0.35);
  s += rect(100, 100, 296, FY - 100, win, { sw: 1.4 });
  for (let j = 0; j < 3; j++) s += line(110, 130 + j * 30, 300, 130 + j * 30, { sw: 1, stroke: P.steel, op: 0.7 });
  s += rect(310, 104, 50, FY - 104, mix(win, P.dark, 0.3), { sw: 1.3 }) + line(316, 160, 316, 180, { sw: 2.5 });
  if (c.dark) { s += rect(100, 100, 296, FY - 100, mix(P.glow, P.wood, 0.3), { sw: 1.4, op: 0.45 }); c.glow(poly([[96, 102], [404, 102], [404, 296], [40, 296]], P.glow, { sw: 0, op: 0.22 })); }
  // the awning, with the name on its valance
  const aw = r.pick([[P.green, P.white], [P.red, P.white], [P.navy, P.yellow], [P.green, P.yellow]]);
  s += poly([[96, 56], [404, 56], [404, 86], [88, 86]], aw[0], { sw: 1.6 });
  for (let x = 110; x < 404; x += 28) s += poly([[x, 56], [x + 14, 56], [x + 13, 86], [x - 1, 86]], aw[1], { sw: 0 });
  s += poly([[96, 56], [404, 56], [404, 86], [88, 86]], 'none', { sw: 1.6 });
  s += rect(88, 86, 316, 16, aw[0], { sw: 1.4 }) + text(246, 98, name, { size: fit(name, 280, 11), fill: aw[1] === P.white ? P.white : P.yellow, ls: 1 });
  // bare bulbs under the awning
  for (let x = 130; x < 400; x += 60) {
    const b = line(x, 102, x, 112, { sw: 1 }) + circle(x, 115, 3.4, c.dark || c.dim ? P.glow : P.white, { sw: 1 });
    s += b; if (c.dark || c.dim) c.lit(b);
  }
  // the street to the left: a lamp post and the sidewalk
  s += rect(-4, FY, 408, 300 - FY, mix(P.concrete, c.T.sky[1], 0.2), { sw: 0 }) + line(-4, FY, 404, FY);
  for (let x = -20; x < 400; x += 70) s += line(x, FY, x - 30, 300, { sw: 0.8, op: 0.4 });
  s += line(0, 262, 400, 262, { sw: 0.8, op: 0.4 });
  s += capsule([[40, FY + 8], [40, 70]], 4, P.dark) + capsule([[40, 70], [40, 62], [60, 58]], 2.4, P.dark) + rect(54, 56, 18, 6, P.dark, { rx: 2 });
  if (c.dark || c.dim) c.lit(ellipse(63, 63, 7, 3, P.glow, { sw: 0 }));
  // worker behind the right-hand stand
  const worker = staff ? (o.wear ? c.hero : { ...c.hero, apron: true }) : { ...c.extra('m'), apron: true, hair: r.pick(['cap', 'beanie', 'short']) };
  const cust = staff ? c.extra() : c.hero;
  if (!staff) s += person(worker, { x: 330, y: 252, s: 1.6, face: -1, arm: 'low', arm2: 'down', carry: r.pick(['groceries', null]) });
  // the hanging scale and the roll of bags
  s += line(272, 102, 272, 128, { sw: 1 }) + circle(272, 136, 9, P.white, { sw: 1.4 }) + line(272, 136, 276, 131, { sw: 1 }) + path('M262 152q10 8 20 0', P.steel, { sw: 1.2 }) + line(272, 145, 262, 152, { sw: 0.8 }) + line(272, 145, 282, 152, { sw: 0.8 });
  s += line(370, 102, 370, 120, { sw: 1 }) + rect(362, 120, 16, 10, P.white, { rx: 2 }) + path('M366 130l0 14l8 0l0 -14', P.white, { sw: 0.9, op: 0.9 });
  // two tiered stands with green turf skirts
  const FRUIT = [[P.red, 4.2], [P.orange, 4.4], [P.green, 3.4], [P.yellow, 0], [mix(P.green, P.dark, 0.4), 4.6], [P.mustard, 4.6], [P.plum, 2.8], [P.rose, 4]];
  const LABEL = ['3/$1', '2/$3', '$1 LB', '99¢', '5 FOR $2', '$1.49', '4/$1', '$2 LB'];
  const stand = (x0, x1, top) => {
    let t = rect(x0, top + 54, x1 - x0, FY + 16 - top - 54, P.green, { sw: 1.4 });
    for (let x = x0 + 3; x < x1 - 2; x += 4) t += line(x, top + 54, x + r.int(-2, 2), FY + 16, { sw: 0.7, stroke: mix(P.green, '#ffffff', 0.3), op: 0.8 });
    for (let j = 0; j < 3; j++) {
      const y = top + j * 18, inset = (2 - j) * 6;
      let x = x0 + inset;
      while (x < x1 - inset - 30) {
        const w = r.int(30, 44), [col, rr] = r.pick(FRUIT);
        t += rect(x, y + 8, w, 12, P.wood, { sw: 1.1 }) + line(x, y + 14, x + w, y + 14, { sw: 0.6, op: 0.5 });
        if (rr === 0) for (let k = 0; k < Math.floor(w / 9); k++) t += path(`M${x + 3 + k * 9} ${y + 8}q2 -9 8 -10`, 'none', { sw: 4.6, stroke: INK }) + path(`M${x + 3 + k * 9} ${y + 8}q2 -9 8 -10`, 'none', { sw: 3, stroke: P.yellow });
        else for (let k = 0; k < Math.floor(w / (rr * 2)); k++) t += circle(x + rr + k * rr * 2, y + 8 - rr * 0.6 - (k % 2) * 2, rr, col, { sw: 0.9 });
        if (r.chance(0.5)) t += line(x + w / 2, y + 10, x + w / 2, y - 6, { sw: 0.8 }) + board(x + w / 2 - 11, y - 12, 22, 9, r.pick(LABEL), r.pick([P.white, P.yellow, P.cream]), INK, { size: 5.5, sw: 0.8 });
        x += w + 2;
      }
    }
    return t;
  };
  s += stand(104, 250, 158) + stand(280, 404, 182);
  // crates stacked on the sidewalk
  s += rect(352, 244, 40, 24, P.wood, { sw: 1.2 }) + rect(352, 268, 40, 24, P.wood, { sw: 1.2 }) + text(372, 260, r.pick(['MANGOS', 'LIMES', 'PLANTAINS', 'AVOCADO']), { size: 5.5, fill: P.woodDark });
  // passers-by on the left, then the hero at the stand
  const nq = [0, 1, 2, 3][crowd];
  for (let i = 0; i < nq; i++) {
    const L = c.extra();
    s += person(L, { x: 30 + i * 46, y: GY - 10 + i * 6, s: 1.7, face: r.pick([1, -1]), pose: i % 2 ? 'stand' : 'walk', carry: c.wx === 'rain' ? 'umbrella' : r.pick([null, 'groceries', 'phone']), arm: i % 2 ? 'fwd' : undefined });
  }
  if (staff) {
    // the hero works the stand from the sidewalk side: a crate on the shoulder, weighing, making change
    const p = stance(o.pose), wx2 = 236, hold = o.prop && !ground(o.prop) ? o.prop : null;
    const crate = !hold && p !== 'bend' && p !== 'crouch';
    if (p === 'bend' || p === 'crouch') s += rect(wx2 + 22, GY - 24, 40, 24, P.wood, { sw: 1.3 }) + shade(wx2 + 22, GY - 24, 40, 24, 'cross', 0.5);
    s += companions(c, wx2 + 62, GY, 1.8, 1, -1);
    s += person(worker, { x: wx2, y: GY, s: 1.92, face: -1, pose: p === 'sit' ? 'stand' : p, arm: hold || crate ? 'fwd' : 'low', arm2: crate ? 'fwd' : 'down', carry: hold });
    if (crate) s += ellipse(wx2 - 42, GY - 136, 6, 4, P.orange, { sw: 0.9 }) + ellipse(wx2 - 28, GY - 137, 6, 4, P.yellow, { sw: 0.9 }) + rect(wx2 - 54, GY - 135, 40, 20, P.wood, { sw: 1.3 }) + line(wx2 - 54, GY - 125, wx2 - 14, GY - 125, { sw: 0.6, op: 0.5 });
    s += chestBaby(c, wx2, GY, 1.92, -1, p);
  }
  const hx = staff ? 140 : 190, f = staff ? 1 : r.pick([1, -1]);
  let carry = staff ? r.pick(['groceries', 'wallet', null]) : o.prop;
  if (!staff && !carry) carry = c.wx === 'rain' ? 'umbrella' : r.pick(['groceries', 'tote', null]);
  const pose = staff ? 'stand' : stance(o.pose);
  if (!staff) s += companions(c, hx - f * 50, GY, 1.85, -f, f);
  if (carry === 'cart') s += person(cust, { x: hx - f * 40, y: GY, s: 1.9, face: f, arm: 'push', arm2: o.pose === 'reach' ? 'out' : 'down', carry: 'cart' });
  else s += person(cust, { x: hx, y: staff ? GY - 6 : GY, s: staff ? 1.75 : 1.92, face: f, pose: pose === 'sit' ? 'stand' : pose, arm: carry ? 'fwd' : 'out', arm2: o.pose === 'reach' || !carry ? 'out' : 'down', carry });
  if (!staff) s += chestBaby(c, hx, GY, 1.92, f, pose);
  return s + precip(c);
}

// ---- laundromat -------------------------------------------------------------
const LAUNDRY = ['LAUNDROMAT', 'SUDS CITY', 'BUBBLES LAUNDROMAT', 'CLEAN RITE', 'SUPER WASH', 'NEW WAVE LAUNDRY', 'SPIN CYCLE', 'LAVANDERIA'];
// clothes tumbling in a round window
function tumble(r, cx, cy, rr, spin = true) {
  let s = circle(cx, cy, rr, '#cfe3e6', { sw: 0 });
  if (spin) for (let i = 0; i < 6; i++) { const a = r.range(0, 6.28), d = r.range(0, rr * 0.55); s += ellipse(cx + Math.cos(a) * d, cy + rr * 0.25 + Math.sin(a) * d * 0.5, rr * r.range(0.28, 0.45), rr * r.range(0.18, 0.3), r.pick([P.rose, P.sky, P.white, P.navy, P.mustard, P.red, P.sage]), { sw: 0.8, tf: `rotate(${r.int(-40, 40)} ${cx} ${cy})` }); }
  else s += ellipse(cx, cy + rr * 0.55, rr * 0.8, rr * 0.3, P.white, { sw: 0, op: 0.6 });
  return c0(cx, cy, rr, s);
}
const c0 = (cx, cy, rr, inner) => `<g>${inner}</g>`;
function dryer(r, x, y, w, h, o = {}) {
  let s = rect(x, y, w, h, P.white, { sw: 1.4 }) + rect(x, y, w, 13, P.steel, { sw: 1.2 });
  s += rect(x + 4, y + 3, 12, 7, P.dark, { sw: 0.7 }) + text(x + 10, y + 8.4, String(r.int(10, 59)), { size: 4.5, fill: P.glow, font: 'monospace' }) + rect(x + w - 16, y + 3, 6, 7, P.gray, { sw: 0.7 }) + rect(x + w - 8, y + 3, 4, 7, P.gray, { sw: 0.7 });
  const cx = x + w / 2, cy = y + 13 + (h - 13) / 2, rr = Math.min(w, h - 13) * 0.36;
  if (o.open) s += circle(cx, cy, rr + 3, P.dark, { sw: 1.4 }) + ellipse(cx - rr - 10, cy, 9, rr + 3, P.steel, { sw: 1.3 }) + ellipse(cx - rr - 10, cy, 5, rr - 1, '#cfe3e6', { sw: 0.8 });
  else s += circle(cx, cy, rr + 4, P.steel, { sw: 1.4 }) + tumble(r, cx, cy, rr, o.spin) + circle(cx, cy, rr, 'none', { sw: 1.2 }) + path(`M${cx - rr * 0.6} ${cy - rr * 0.5}q${rr * 0.3} ${-rr * 0.35} ${rr * 0.7} ${-rr * 0.4}`, 'none', { sw: 1.2, stroke: P.white, op: 0.9 });
  return s;
}
function washer(r, x, y, w, h, o = {}) {
  let s = rect(x, y, w, h, P.white, { sw: 1.4 }) + rect(x, y, w, 14, P.steel, { sw: 1.2 }) + rect(x + 3, y + 3, 14, 8, P.dark, { sw: 0.7 });
  s += text(x + 10, y + 9.3, o.spin ? `${r.int(3, 28)}` : 'OPEN', { size: 4.2, fill: o.spin ? P.red : P.green, font: 'monospace' }) + rect(x + w - 15, y + 3, 11, 5, P.white, { sw: 0.7 }) + rect(x + w - 15, y + 9, 11, 3, P.gray, { sw: 0.6 });
  const cx = x + w / 2, cy = y + 14 + (h - 14) * 0.45, rr = w * 0.3;
  if (o.open) s += circle(cx, cy, rr + 3, P.dark, { sw: 1.4 }) + circle(cx, cy, rr - 2, '#7c8a90', { sw: 0.8 }) + ellipse(cx + rr + 9, cy, 8, rr + 3, P.steel, { sw: 1.3 }) + ellipse(cx + rr + 9, cy, 4.5, rr - 2, '#cfe3e6', { sw: 0.8 });
  else s += circle(cx, cy, rr + 3, P.steel, { sw: 1.4 }) + tumble(r, cx, cy, rr, o.spin) + (o.spin ? path(`M${cx - rr} ${cy + rr * 0.2}q${rr} ${-rr * 0.5} ${rr * 2} 0l0 ${rr * 0.6}q${-rr} ${rr * 0.6} ${-rr * 2} 0z`, P.white, { sw: 0, op: 0.55 }) : '') + circle(cx, cy, rr, 'none', { sw: 1.2 });
  s += rect(x + 4, y + h - 10, w - 8, 6, P.steel, { sw: 0.8 }) + line(x + 8, y + h - 7, x + w - 8, y + h - 7, { sw: 0.6, op: 0.6 });
  return s;
}
// a wire laundry cart with the hanging bar
function laundryCart(r, x, y, s = 1, load = true) {
  return scaled(x, y, s, () => {
    let t = capsule([[-14, -46], [-14, -76], [14, -76], [14, -46]], 1.6, P.steel);
    for (let i = 0; i < 2; i++) t += path(`M${-10 + i * 12} -76l-2 3l4 0z`, 'none', { sw: 0.7 }) + line(-10 + i * 12, -73, -10 + i * 12, -70, { sw: 0.7 });
    t += rect(-18, -46, 36, 26, P.steel, { sw: 0, op: 0.35 });
    if (load) t += ellipse(-6, -46, 10, 6, r.pick([P.rose, P.sky, P.white]), { sw: 1 }) + ellipse(7, -47, 9, 7, r.pick([P.navy, P.mustard, P.sage]), { sw: 1 });
    for (let i = 0; i < 7; i++) t += line(-18 + i * 6, -46, -18 + i * 6, -20, { sw: 0.7 });
    t += line(-18, -33, 18, -33, { sw: 0.7 }) + rect(-18, -46, 36, 26, 'none', { sw: 1.4 });
    t += line(-16, -20, -16, -4, { sw: 1.6 }) + line(16, -20, 16, -4, { sw: 1.6 }) + circle(-16, -2.5, 2.5, P.dark, { sw: 0.8 }) + circle(16, -2.5, 2.5, P.dark, { sw: 0.8 });
    return t;
  });
}
const plasticChair = (x, y, s, col) => scaled(x, y, s, () => line(-9, -30, -10, 0, { sw: 1.6 }) + line(9, -30, 10, 0, { sw: 1.6 }) + rect(-12, -58, 22, 26, col, { rx: 4 }) + rect(-12, -33, 24, 5, col, { rx: 2 }));
const shirt = (x, y, s, col) => scaled(x, y, s, () => path('M-8 -12L-3 -14Q0 -12 3 -14L8 -12L12 -6L8 -4L7 6L-7 6L-8 -4L-12 -6Z', col, { sw: 1 }) + path('M-3 -14Q0 -10 3 -14', 'none', { sw: 0.8 }));

function laundromat(c) {
  const { r, o } = c;
  c.noTint = true;
  const staff = !!o.staff, crowd = crowdOf(c), FY = 236, GY = 288;
  const hero = staff && !o.wear ? { ...c.hero, apron: true } : c.hero;
  const name = String(o.sign || r.pick(LAUNDRY)).toUpperCase();
  const wall = r.pick(['#dfe8e4', '#efe6cf', '#e4e0ec', '#f1e6c8']);
  let pose = o.pose || r.pick(['stand', 'sit', 'bend', 'stand']);
  if (pose === 'lie') pose = 'sit';
  if (pose === 'crouch') pose = 'bend';
  let prop0 = o.prop || r.pick(['basket', 'laundrybag', 'detergent', 'phone', null]);
  let s = rect(0, 0, 400, FY, wall, { sw: 0 }) + rect(0, FY, 400, 64, '#d9d4c6', { sw: 0 }) + shade(0, FY, 400, 64, r.pick(['tile', 'checker']), 0.45) + line(0, FY, 400, FY);
  s += rect(0, 0, 400, 24, P.white, { sw: 0 }) + shade(0, 0, 400, 24, 'tile', 0.3) + line(0, 24, 400, 24, { sw: 1.2 }) + tube(30, 8, 100) + tube(180, 8, 100);

  // the big window onto the street, the name painted on it backwards
  s += outside(c, 298, 30, 110, 206);
  s += g(text(-353, 66, name.length > 12 ? 'LAUNDROMAT' : name, { size: 9, fill: P.red, ls: 0.5 }), { tf: 'scale(-1 1)' }) + g(text(-353, 78, 'WASH · DRY · FOLD', { size: 5.5, fill: P.blue }), { tf: 'scale(-1 1)' });
  s += rect(298, 30, 110, 206, 'none', { sw: 2.4 }) + line(352, 30, 352, 236, { sw: 1.6 }) + rect(296, 226, 112, 10, P.steel, { sw: 1.2 });
  // a neon OPEN, the hours
  const neon = rect(306, 90, 30, 12, '#3a2230', { rx: 2, sw: 1 }) + text(321, 99, 'OPEN', { size: 8, fill: c.dark ? '#ffd0c0' : P.red });
  s += neon + board(360, 92, 40, 20, '6AM–11PM', P.white, INK, { size: 6 });

  // signs and a clock over the machines, the TV in the corner
  s += board(8, 32, 74, 14, 'NO DYEING IN MACHINES', P.white, P.red, { size: 5 }) + board(8, 50, 74, 14, 'NOT RESPONSIBLE', P.white, INK, { size: 5.5 });
  s += board(92, 32, 92, 22, `WASH & FOLD $${r.pick(['1.25', '1.40', '1.50', '1.75'])}/LB`, P.yellow, P.blue, { size: 7 });
  s += board(190, 40, 54, 14, 'ATTENDANT ON DUTY', P.white, P.green, { size: 5 });
  s += circle(200, 72, 10, P.white, { sw: 1.4 }) + line(200, 72, 200, 65, { sw: 1.4 }) + line(200, 72, 205, 74, { sw: 1 });
  s += rect(248, 30, 46, 32, P.dark, { rx: 2 }) + rect(251, 33, 40, 24, r.pick(['#8fb4c8', '#9fc8a8', '#c8a89f']), { sw: 0.6 }) + rect(254, 44, 20, 9, P.white, { sw: 0, op: 0.5 }) + line(271, 62, 271, 66, { sw: 1.4 });

  // stacked dryers on the left
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const x = -6 + i * 64, y = 84 + j * 76;
    s += dryer(r, x, y, 62, 74, { spin: r.chance(0.6), open: pose === 'reach' && !staff && i === 1 && j === 0 && prop0 !== 'coins' && prop0 !== 'remote' });
  }
  // front-loaders
  const openW = pose === 'bend' ? 0 : -1;
  for (let i = 0; i < 3; i++) s += washer(r, 128 + i * 41, 146, 40, 86, { spin: i !== openW && r.chance(0.65), open: i === openW });
  s += rect(124, 232, 130, 4, P.slate, { sw: 1 });
  for (let i = 0; i < 3; i++) if (r.chance(0.4)) s += prop('detergent', 140 + i * 41, 146, 1.1);
  // change machine
  s += rect(256, 92, 36, 140, P.steel, { sw: 1.4 }) + rect(256, 92, 36, 16, P.blue, { sw: 1.2 }) + text(274, 103, 'CHANGE', { size: 6, fill: P.white });
  s += rect(262, 116, 24, 14, P.dark, { rx: 1 }) + rect(266, 119, 16, 3, P.glow, { sw: 0 }) + text(274, 128, '$1 $5 $10', { size: 4, fill: P.white });
  s += rect(264, 140, 20, 8, P.gray, { sw: 1 }) + text(274, 158, 'QUARTERS', { size: 4.2 }) + rect(262, 186, 24, 16, P.dark, { rx: 2 }) + path('M264 198q10 6 20 0', 'none', { sw: 0.8, stroke: P.steel });
  s += board(258, 210, 32, 12, 'CARD OK', P.white, P.blue, { size: 5 });

  // chairs under the window, with whoever is waiting
  const chairCol = r.pick([P.orange, P.blue, P.mustard, P.teal]);
  const heroSits = pose === 'sit';
  const chairsX = heroSits ? [200, 240, 280] : [318, 356, 394];
  const chairY = heroSits ? 270 : 262;
  for (const x of chairsX) s += plasticChair(x, chairY, 1.7, chairCol);
  let waiting = [0, 1, 1, 2][crowd];
  if (heroSits) {
    const seat = 240;
    for (let i = 0, k = 0; i < c.comp.length; i++) {
      const cp = c.comp[i];
      if (cp.kind === 'baby') continue;
      const x = [200, 280][k++ % 2];
      s += cp.look ? person(cp.look, { x, y: chairY, s: 1.7, pose: 'sit', face: 0, arm: 'lap' }) : animal(cp.kind, x, GY, 1.4, cp.color);
    }
    if (waiting && c.comp.length === 0) { s += person(c.extra(), { x: 280, y: chairY, s: 1.7, pose: 'sit', face: 0, arm: r.pick(['lap', 'fwd']), carry: r.pick(['phone', 'book', null]) }); waiting--; }
    const carry = prop0 && !ground(prop0) && !['basket', 'laundrybag'].includes(prop0) ? prop0 : null;
    if (prop0 === 'basket' || prop0 === 'laundrybag') s += prop(prop0, seat + 34, GY, 1.7);
    else s += prop(r.pick(['basket', 'laundrybag']), seat - 40, GY, 1.7);
    s += person(hero, { x: seat, y: chairY, s: 1.8, pose: 'sit', face: 0, arm: carry ? 'fwd' : 'lap', arm2: carry ? 'fwd' : 'lap', carry });
    s += chestBaby(c, seat, chairY, 1.8, 1, 'sit');
  } else {
    for (let i = 0; i < waiting; i++) s += person(c.extra(), { x: [356, 318][i], y: chairY, s: 1.6, pose: 'sit', face: 0, arm: r.pick(['lap', 'fwd']), carry: r.pick(['phone', 'book', 'coffee', null]) });
  }
  // someone else at the dryers when it is busy
  if (crowd >= 2 && pose !== 'reach') s += person(c.extra(), { x: 64, y: GY - 4, s: 1.75, face: -1, pose: 'stand', arm: 'out', carry: r.pick(['basket', 'laundrybag', null]) });

  // the hero
  if (pose === 'stand' || pose === 'lean' && staff) {
    // folding at the table: the table stands in front of the hero
    const hx = 206, hy = 262;
    s += companions(c, hx + 74, hy + 6, 1.75, 1, -1);
    s += person(hero, { x: hx, y: hy, s: 1.85, face: 0, arm: 'fwd', arm2: 'fwd' });
    s += chestBaby(c, hx, hy, 1.85, 1);
    const sc = r.pick([P.rose, P.sky, P.white, P.mustard, P.sage, P.navy]);
    s += shirt(hx, hy - 98, 2.2, sc);
    // the folding table
    s += poly([[104, 182], [304, 182], [312, 196], [96, 196]], '#e3ddd0', { sw: 1.5 }) + rect(96, 196, 216, 6, P.steel, { sw: 1.3 });
    s += line(104, 202, 104, 284, { sw: 2.6 }) + line(304, 202, 304, 284, { sw: 2.6 }) + line(116, 196, 116, 262, { sw: 2 }) + line(292, 196, 292, 262, { sw: 2 });
    const basketLike = prop0 === 'basket' || prop0 === 'laundrybag' || prop0 === 'detergent' ? prop0 : 'basket';
    s += prop(basketLike, 134, 192, basketLike === 'detergent' ? 1.8 : 1.6);
    for (let i = 0; i < 4; i++) s += rect(252 + (i % 2) * 2, 184 - i * 5, 30, 5, r.pick([P.rose, P.sky, P.white, P.navy, P.sage, P.mustard]), { rx: 1.5, sw: 0.9 });
    if (prop0 && !['basket', 'laundrybag', 'detergent'].includes(prop0)) s += prop(prop0, 172, 192, 1.6);
    s += laundryCart(r, 48, GY + 8, 1.7);
  } else if (pose === 'sit') {
    s += laundryCart(r, 110, GY + 4, 1.7);
  } else if (pose === 'bend') {
    // loading the open front-loader (the leftmost)
    const hx = 214;
    s += path('M150 212q4 -10 14 -6q6 6 -2 12z', r.pick([P.rose, P.sky, P.navy]), { sw: 1 });
    s += companions(c, hx + 60, GY, 1.75, 1, -1);
    const bag = prop0 === 'basket' || prop0 === 'laundrybag' ? prop0 : r.pick(['basket', 'laundrybag']);
    s += prop(bag, hx + 34, GY, 1.8);
    s += person(hero, { x: hx, y: GY, s: 1.9, face: -1, pose: 'bend', arm: 'hang', arm2: 'hang', carry: prop0 && !['basket', 'laundrybag'].includes(prop0) && !ground(prop0) ? prop0 : null });
    s += shirt(hx - 36, GY - 74, 1.4, r.pick([P.white, P.mustard, P.sage]));
    s += chestBaby(c, hx, GY, 1.9, -1, 'bend');
  } else {
    // reach | walk | lean: at the dryers, the change machine, the TV or coming in the door
    let hx = 136, f = -1, arm = 'up', arm2 = 'down', carry = prop0 && !ground(prop0) ? prop0 : null, p = 'stand';
    if (prop0 === 'coins' || prop0 === 'cash') { hx = 318; arm = 'out'; }
    else if (prop0 === 'remote') { hx = 232; f = 1; arm = 'up'; }
    if (pose === 'walk') { hx = 250; p = 'walk'; arm = 'down'; carry = carry || 'laundrybag'; }
    if (pose === 'lean') { hx = 214; p = 'lean'; arm = carry ? 'fwd' : 'down'; f = r.pick([1, -1]); }
    if (arm === 'up' && carry && carry !== 'remote') { arm2 = 'up'; arm = 'down'; }
    if (p !== 'walk' && (carry === 'basket' || carry === 'laundrybag')) { s += prop(carry, hx - f * 30, GY, 1.8); carry = null; }
    s += companions(c, hx - f * 50, GY, 1.75, -f, f);
    s += person(hero, { x: hx, y: GY, s: 1.9, face: f, pose: p, arm, arm2, carry });
    s += chestBaby(c, hx, GY, 1.9, f, p);
    if (pose !== 'walk' && hx > 200 && crowd < 2) s += laundryCart(r, 62, GY + 8, 1.7);
  }
  return s;
}

// ---- salon ------------------------------------------------------------------
const SALON = {
  barber: ['KINGS BARBERSHOP', 'FRESH CUTS', 'EL CORTE', 'UPTOWN BARBERS', 'TONY’S BARBER SHOP', 'CLASSIC CUTS', 'BLENDZ'],
  braids: ['AFRICAN HAIR BRAIDING', 'AMINATA HAIR BRAIDING', 'FATOU BRAIDING', 'QUEEN’S BRAIDS', 'MAMA AFRICA BRAIDING'],
  nails: ['NAIL SPA', 'GOLDEN NAILS', 'LUCKY NAILS & SPA', 'PRETTY NAILS', 'CRYSTAL NAIL SALON', 'NAILS 4 U'],
};
const barberPole = (x, y, h) => {
  let s = rect(x - 6, y, 12, h, P.white, { sw: 1.3 });
  for (let k = -1; k < h / 10 + 1; k++) s += poly([[x - 6, y + k * 10 + 6], [x + 6, y + k * 10], [x + 6, y + k * 10 + 4], [x - 6, y + k * 10 + 10]], k % 2 ? P.red : P.blue, { sw: 0 });
  return `<g>${s}</g>` + rect(x - 6, y, 12, h, 'none', { sw: 1.3 }) + rect(x - 8, y - 6, 16, 6, P.steel, { rx: 2, sw: 1.2 }) + circle(x, y - 9, 4, P.steel, { sw: 1.2 }) + rect(x - 8, y + h, 16, 6, P.steel, { rx: 2, sw: 1.2 });
};
// the wall poster of cuts: little heads in a grid
function stylePoster(c, x, y, w, h) {
  const { r } = c;
  let s = rect(x, y, w, h, P.white, { sw: 1.3 }) + text(x + w / 2, y + 8, 'STYLES', { size: 6, fill: P.red });
  const hairs = ['buzz', 'short', 'afro', 'locs', 'curly', 'bald', 'braids', 'cap'];
  for (let i = 0; i < 6; i++) {
    const L = { ...c.extra('m'), hair: hairs[i % hairs.length], glasses: false, headphones: false };
    s += scaled(x + w * (0.2 + (i % 3) * 0.3), y + 20 + Math.floor(i / 3) * ((h - 16) / 2), 0.85, () => head(L, 0, 0, 'front'));
  }
  return s;
}
const capeOver = (x, y, s, f, col) => scaled(x, y, s, () => path('M-8 -64Q-14 -60 -15 -40L-12 -28L24 -26Q26 -34 22 -38L8 -40Q6 -58 8 -64Q0 -67 -8 -64Z', col, { sw: 1.4 }) + path('M-7 -64Q0 -61 7 -64', 'none', { sw: 1, stroke: P.white }) + line(-4, -55, -8, -34, { sw: 0.7, op: 0.4 }), f < 0);
function barberChair(x, y, s, f, col = P.red) {
  return scaled(x, y, s, () => rect(-10, -4, 20, 4, P.steel, { rx: 2 }) + rect(-3, -26, 6, 22, P.steel, { sw: 1.2 }) + ellipse(0, -2, 16, 3, P.steel, { sw: 1.2 })
    + rect(-14, -36, 32, 9, col, { rx: 3 }) + rect(-18, -70, 9, 40, col, { rx: 3 }) + rect(-16, -78, 6, 8, P.steel, { sw: 1 }) + rect(-19, -86, 10, 9, col, { rx: 3 })
    + rect(-8, -48, 24, 5, P.steel, { rx: 2, sw: 1.1 }) + capsule([[18, -30], [26, -14], [30, -12]], 2, P.steel) + rect(24, -14, 12, 3, P.steel, { sw: 1 }), f < 0);
}
function salonChair(x, y, s, f, col) {
  return scaled(x, y, s, () => ellipse(0, -2, 15, 3, P.steel, { sw: 1.2 }) + rect(-3, -26, 6, 24, P.steel, { sw: 1.2 }) + rect(-14, -35, 30, 9, col, { rx: 4 }) + rect(-18, -66, 10, 38, col, { rx: 4 }), f < 0);
}
const hood = (x, y, s, col) => scaled(x, y, s, () => line(10, 0, 10, -50, { sw: 2.4 }) + ellipse(10, -1, 14, 3, P.steel, { sw: 1.2 }) + capsule([[10, -50], [0, -62]], 3, P.steel) + path('M-14 -66Q-14 -92 4 -94Q20 -92 18 -68L8 -60Z', col, { sw: 1.4 }) + path('M-10 -72Q-8 -86 4 -88', 'none', { sw: 1, stroke: P.white, op: 0.7 }));
const clippers = (x, y, k = 1) => rect(x - 3 * k, y - 7 * k, 6 * k, 13 * k, P.dark, { rx: 2 * k, sw: 1 }) + rect(x - 3 * k, y - 9 * k, 6 * k, 2.5 * k, P.steel, { sw: 0.8 });

function salon(c) {
  const { r, o } = c;
  c.noTint = true;
  const kind = kindOf(c, ['barber', 'braids', 'nails']);
  const staff = !!o.staff, crowd = crowdOf(c), FY = 234, GY = 290;
  const name = String(o.sign || r.pick(SALON[kind])).toUpperCase();
  const worker = staff ? c.hero : { ...c.extra(kind === 'barber' ? 'm' : kind === 'braids' ? 'f' : r.pick(['f', 'f', 'm'])), top: r.pick([P.navy, P.dark, P.white, P.plum, P.teal]) };
  const client = staff ? { ...c.extra(kind === 'barber' ? r.pick(['m', 'm', 'm-child']) : 'f') } : c.hero;
  if (kind === 'barber' && !staff && !['bald', 'buzz', 'short', 'afro', 'curly'].includes(client.hair)) client.hair = r.pick(['short', 'afro', 'curly', client.hair]);
  if (kind === 'braids') client.hair = r.pick(['braids', 'afro', 'braids']);
  if (kind === 'braids' && worker.hair === 'bald') worker.hair = 'wrap';
  const PAL = { barber: ['#e9e2d0', P.red, 'checker'], braids: ['#f0d9c0', P.plum, 'planks'], nails: ['#f3dfe0', P.rose, 'tile'] }[kind];
  let s = rect(0, 0, 400, FY, PAL[0], { sw: 0 }) + rect(0, FY, 400, 300 - FY, kind === 'braids' ? P.wood : '#e4ddd0', { sw: 0 }) + shade(0, FY, 400, 300 - FY, PAL[2], 0.5) + line(0, FY, 400, FY);
  s += rect(0, 0, 400, 22, P.white, { sw: 0 }) + line(0, 22, 400, 22, { sw: 1.2 }) + tube(40, 7, 100) + tube(250, 7, 100);
  // the window to the street at the left, name painted backwards on the glass
  s += outside(c, -4, 30, 96, 176) + rect(-4, 30, 96, 176, 'none', { sw: 2.4 }) + rect(-6, 200, 100, 8, P.steel, { sw: 1.2 });
  s += g(text(-44, 50, name.split(' ')[0].slice(0, 10), { size: 9, fill: P.white, weight: 700 }), { tf: 'scale(-1 1)' });
  const neon = rect(8, 60, 30, 12, '#3a2230', { rx: 2, sw: 1 }) + text(23, 69, 'OPEN', { size: 8, fill: c.dark ? '#ffd0c0' : P.red });
  s += neon;
  const prop0 = o.prop;
  const wHold = staff && prop0 && !ground(prop0) && prop0 !== 'broom' ? prop0 : null;
  let pose = staff ? stance(o.pose) : 'sit';

  if (kind === 'barber') {
    s += barberPole(100, 56, 120);
    // mirror station
    s += rect(150, 40, 150, 110, '#cfe3e6', { sw: 2 }) + line(170, 50, 200, 80, { sw: 2, stroke: P.white, op: 0.8 }) + line(180, 50, 196, 66, { sw: 1.2, stroke: P.white, op: 0.7 }) + line(270, 100, 290, 120, { sw: 2, stroke: P.white, op: 0.7 });
    for (let i = 0; i < 4; i++) s += rect(152 + i * 9, 42 + (i % 2) * 3, 8, 11, r.pick([P.white, P.sky, P.pink, P.yellow]), { sw: 0.7, tf: `rotate(${r.int(-8, 8)} ${156 + i * 9} 48)` });
    s += rect(144, 150, 162, 10, P.dark, { sw: 1.4 }) + rect(150, 160, 150, 74, P.woodDark, { sw: 1.4 }) + rect(158, 168, 64, 56, 'none', { sw: 1, op: 0.5 }) + rect(228, 168, 64, 56, 'none', { sw: 1, op: 0.5 });
    // on the counter: the blue jar with the combs, spray bottle, talc, clippers on hooks
    s += rect(160, 128, 14, 22, '#4fa3c7', { rx: 3, op: 0.85 }) + rect(159, 124, 16, 5, P.dark, { rx: 1, sw: 1 }) + line(164, 132, 165, 146, { sw: 1.4 }) + line(169, 130, 168, 146, { sw: 1.4 });
    s += rect(182, 134, 9, 16, P.white, { rx: 2, sw: 1 }) + rect(184, 128, 5, 6, P.red, { sw: 0.8 }) + rect(198, 136, 10, 14, P.cream, { rx: 2, sw: 1 }) + text(203, 145, 'TALC', { size: 4 });
    for (let i = 0; i < 3; i++) s += line(240 + i * 16, 150, 240 + i * 16, 160, { sw: 0.8 }) + clippers(240 + i * 16, 168, 0.9) + path(`M${240 + i * 16} 174q4 10 -2 18`, 'none', { sw: 0.8 });
    s += rect(262, 60, 30, 22, P.white, { sw: 1 }) + text(277, 69, 'LICENSE', { size: 4 }) + line(266, 74, 288, 74, { sw: 0.6, op: 0.5 });
    // price board, style poster, the TV
    s += rect(316, 32, 80, 64, P.dark, { rx: 2 }) + text(356, 43, 'PRICES', { size: 6.5, fill: P.yellow });
    [['CUT', 25], ['SHAPE UP', 15], ['BEARD', 10], ['KIDS', 20], ['SENIORS', 18]].forEach(([k, v], i) => { s += text(322, 53 + i * 9, k, { size: 5, fill: P.white, anchor: 'start' }) + text(390, 53 + i * 9, `$${v + r.int(0, 5)}`, { size: 5, fill: P.white, anchor: 'end' }); });
    s += stylePoster(c, 316, 104, 80, 76);
    // the next chair over, empty, its cape hung on it
    s += barberChair(360, FY + 10, 1.7, 1, P.dark);
    s += path('M346 150q-10 30 -6 50l16 0q-2 -24 -6 -48z', P.navy, { sw: 1.2 });
    // hair on the floor
    for (let i = 0; i < 14; i++) { const hx = r.range(140, 320), hy = r.range(FY + 22, 298); s += path(`M${hx} ${hy}q2 -2 5 0`, 'none', { sw: 1.4, stroke: r.pick([INK, '#3b2a20', P.dark]) }); }
    // waiting customers on the bench by the window
    const wait = [0, 1, 2, 3][crowd];
    for (let i = 0; i < Math.min(wait, 2); i++) s += plasticChair(24 + i * 44, 256, 1.6, P.dark) + person(c.extra(r.pick(['m', 'm-child', 'm', 'f'])), { x: 24 + i * 44, y: 256, s: 1.6, pose: 'sit', face: 0, arm: r.pick(['lap', 'fwd']), carry: r.pick(['phone', 'newspaper', null]) });
    // the chair and the cut
    const cx = 226, cy = GY - 12, cs = 1.75;
    const sweeping = staff && (pose === 'bend' || pose === 'crouch' || prop0 === 'broom');
    s += barberChair(cx, GY, 1.85, 1);
    if (!sweeping || r.chance(0.5)) {
      const occupied = !sweeping;
      if (occupied) {
        s += person(client, { x: cx, y: cy, s: cs, pose: 'sit', face: 1, arm: 'lap', arm2: 'lap' });
        s += capeOver(cx, cy, cs, 1, r.pick([P.navy, P.dark, P.plum, '#3b4a63']));
        if (!staff && prop0 && !ground(prop0)) s += prop(prop0, cx + 22 * cs, cy - 44 * cs, cs) + circle(cx + 20 * cs, cy - 42 * cs, 2.6 * cs, client.skin, { sw: 1.2 });
      }
    }
    s += companions(c, staff ? 330 : 120, GY, 1.7, 1, staff ? -1 : 1);
    if (sweeping) {
      s += person(worker, { x: 132, y: GY, s: 1.9, face: 1, pose: pose === 'stand' ? 'stand' : 'bend', arm: 'low', arm2: 'low', carry: 'broom' });
      s += path('M150 293q20 -6 40 0', 'none', { sw: 0.8, op: 0.5 });
      if (staff) s += chestBaby(c, 132, GY, 1.9, 1, 'bend');
    } else {
      const bx = cx - 50, by = GY - 6;
      s += person(worker, { x: bx, y: by, s: 1.88, face: 1, pose: pose === 'lean' ? 'lean' : 'stand', arm: 'out', arm2: 'up', carry: wHold && wHold !== 'comb' ? wHold : null });
      if (!wHold || wHold === 'comb') s += clippers(bx + 22 * 1.88, by - 76 * 1.88, 1.4);
      if (staff) s += chestBaby(c, bx, by, 1.88, 1);
    }
  } else if (kind === 'braids') {
    // hair packs on hooks, products on the shelf, a framed photo board of styles
    s += rect(104, 34, 96, 10, P.woodDark, { sw: 1.2 });
    for (let i = 0; i < 8; i++) {
      const x = 110 + i * 11.5, col = r.pick(['#1f1a17', '#3b2a20', '#6b2a2e', '#a8763e', '#1f1a17', '#c9c2b8']);
      s += line(x, 44, x, 50, { sw: 0.8 }) + rect(x - 4, 50, 8, 48, col, { rx: 2, sw: 1 }) + rect(x - 4.5, 56, 9, 6, P.white, { sw: 0.6 }) + line(x - 2, 98, x - 3, 108, { sw: 1, stroke: col }) + line(x + 2, 98, x + 3, 106, { sw: 1, stroke: col });
    }
    s += line(104, 130, 206, 130, { sw: 2.2 });
    for (let i = 0; i < 7; i++) s += rect(108 + i * 14, 114, 11, 16, r.pick([P.white, P.yellow, P.green, P.pink, P.mustard]), { rx: 3, sw: 1 }) + rect(108 + i * 14, 110, 11, 5, r.pick([P.dark, P.red, P.teal]), { rx: 1.5, sw: 0.8 });
    s += rect(214, 34, 92, 74, P.white, { sw: 1.3 }) + text(260, 44, 'BRAIDS · LOCS · TWISTS', { size: 5 });
    for (let i = 0; i < 4; i++) {
      const L = { ...c.extra('f'), hair: ['braids', 'locs', 'braids', 'wrap'][i], glasses: false };
      s += scaled(229 + i * 21, 72, 0.9, () => head(L, 0, 0, i % 2 ? 'side' : 'front'));
    }
    s += text(260, 102, `FROM $${r.int(8, 15) * 10}`, { size: 6, fill: P.plum });
    // mirror and counter at the back right, hood dryer
    s += rect(316, 40, 70, 96, '#cfe3e6', { sw: 2 }) + line(326, 50, 346, 70, { sw: 1.8, stroke: P.white, op: 0.8 }) + rect(310, 136, 82, 8, P.woodDark, { sw: 1.2 });
    s += rect(318, 124, 10, 12, P.yellow, { rx: 3, sw: 1 }) + rect(332, 120, 8, 16, P.white, { rx: 2, sw: 1 }) + rect(344, 126, 18, 10, P.green, { rx: 4, sw: 1 });
    if (crowd >= 1) s += salonChair(352, FY + 30, 1.6, 1, P.dark) + person(c.extra('f'), { x: 352, y: FY + 30, s: 1.6, pose: 'sit', face: 1, arm: 'fwd', carry: r.pick(['phone', 'book', 'phone']) });
    s += hood(352, FY + 30, 1.6, P.rose);
    if (crowd >= 2) s += plasticChair(30, 256, 1.6, P.dark) + person(c.extra('f'), { x: 30, y: 256, s: 1.6, pose: 'sit', face: 0, arm: 'fwd', carry: 'phone' });
    // the chair, the client with half a head done, braider behind
    const cx = 230, cy = GY, cs = 1.75;
    s += salonChair(cx, cy, 1.8, 1, P.dark);
    const done = client.hairC;
    s += person(client, { x: cx, y: cy, s: cs, pose: 'sit', face: 1, arm: 'fwd', arm2: 'lap', carry: !staff && prop0 && !ground(prop0) ? prop0 : r.pick(['phone', null]) });
    // the long new braids down her back
    for (let i = 0; i < 6; i++) s += path(`M${cx - 10 * cs + i * 1.6} ${cy - 74 * cs}Q${cx - 16 * cs + i * 2} ${cy - 50 * cs} ${cx - 12 * cs + i * 2.2} ${cy - 22 * cs}`, 'none', { sw: 2.4, stroke: done });
    s += path(`M${cx - 10 * cs} ${cy - 74 * cs}Q${cx - 18 * cs} ${cy - 50 * cs} ${cx - 14 * cs} ${cy - 22 * cs}`, 'none', { sw: 0.8, stroke: P.cream, op: 0.5 });
    s += companions(c, staff ? 330 : 116, GY, 1.7, 1, staff ? -1 : 1);
    const bx = cx - 46, by = GY - 4;
    // a hank of hair over the braider's shoulder
    s += person(worker, { x: bx, y: by, s: 1.85, face: 1, pose: pose === 'bend' ? 'stand' : 'stand', arm: 'out', arm2: 'out', carry: wHold });
    s += path(`M${bx - 6} ${by - 146}q-6 30 -2 60`, 'none', { sw: 3, stroke: done });
    if (staff) s += chestBaby(c, bx, by, 1.85, 1);
  } else {
    // nails: the polish wall, price list, pedicure thrones at the back
    s += rect(102, 34, 120, 96, P.white, { sw: 1.4 });
    for (let j = 0; j < 6; j++) {
      s += line(102, 48 + j * 15, 222, 48 + j * 15, { sw: 1 });
      for (let i = 0; i < 14; i++) { const x = 106 + i * 8.3, col = r.pick([P.red, P.rose, P.pink, P.plum, P.orange, P.yellow, P.sky, P.teal, P.navy, P.white, '#c2184f', '#7a1f3d']); s += rect(x, 40 + j * 15, 5, 8, col, { rx: 1.2, sw: 0.6 }) + rect(x + 1.2, 36 + j * 15, 2.6, 4, P.dark, { sw: 0 }); }
    }
    const wn = board(232, 34, 70, 16, 'WALK-INS WELCOME', '#3a2230', '#ffd0c0', { size: 6.5 });
    s += wn;
    s += rect(232, 56, 70, 66, P.white, { sw: 1.2 }) + text(267, 66, name.length < 14 ? name : 'PRICES', { size: 5.5, fill: P.rose });
    [['MANICURE', 15], ['PEDICURE', 25], ['GEL', 35], ['FULL SET', 40], ['WAX', 10]].forEach(([k, v], i) => { s += text(238, 77 + i * 9, k, { size: 5, anchor: 'start' }) + text(296, 77 + i * 9, `$${v + r.int(0, 5)}`, { size: 5, anchor: 'end' }); });
    // pedicure chairs along the right wall
    for (const px of [330, 384]) s += rect(px - 22, 150, 44, 40, P.cream, { rx: 6 }) + rect(px - 26, 168, 8, 30, P.cream, { rx: 3 }) + rect(px + 18, 168, 8, 30, P.cream, { rx: 3 }) + rect(px - 22, 190, 44, 18, P.cream, { rx: 3 }) + rect(px - 18, 208, 36, 24, P.white, { sw: 1.3 }) + ellipse(px, 208, 16, 3, '#cfe3e6', { sw: 1 });
    if (crowd >= 1) s += person(c.extra('f'), { x: 330, y: 230, s: 1.5, pose: 'sit', face: 0, arm: 'lap', carry: r.pick(['phone', null]) });
    if (crowd >= 2) s += person(c.extra('f'), { x: 384, y: 230, s: 1.5, pose: 'sit', face: 0, arm: 'fwd', carry: 'phone' });
    // the manicure table between them
    const tx0 = 152, tx1 = 266, TT = 206, ts = 1.72;
    const tech = 112, cust = 304;
    s += salonChair(tech, GY, 1.6, 1, P.dark) + salonChair(cust, GY, 1.6, -1, P.dark);
    s += person(worker, { x: tech, y: GY, s: ts, pose: 'sit', face: 1, arm: 'fwd', arm2: 'fwd', carry: wHold });
    s += person(client, { x: cust, y: GY, s: ts, pose: 'sit', face: -1, arm: 'fwd', arm2: 'fwd', carry: !staff && prop0 && !ground(prop0) && prop0 !== 'book' ? prop0 : null });
    s += rect(tx0, TT, tx1 - tx0, 8, P.white, { rx: 2, sw: 1.4 }) + rect(tx0 + 6, TT + 8, tx1 - tx0 - 12, GY - TT - 10, P.cream, { sw: 1.3 }) + line(tx0 + 6, TT + 30, tx1 - 6, TT + 30, { sw: 1 }) + circle((tx0 + tx1) / 2, TT + 19, 2, P.steel, { sw: 0.8 });
    // shield, lamp, towel, the bowl, the bottles
    s += rect(207, TT - 56, 4, 56, '#d6ecef', { op: 0.5, sw: 1 });
    s += capsule([[tx0 + 14, TT], [tx0 + 14, TT - 40], [tx0 + 36, TT - 52]], 2, P.dark) + path(`M${tx0 + 28} ${TT - 52}l18 -6l6 12l-16 6z`, P.dark, { sw: 1.2 });
    const lamp = path(`M${tx0 + 36} ${TT - 44}l24 34l-20 6z`, P.glow, { sw: 0, op: 0.35 });
    s += lamp;
    s += rect(tx0 + 40, TT - 3, 50, 3, P.white, { sw: 1 }) + ellipse(tx0 + 104, TT - 4, 9, 4, '#cfe3e6', { sw: 1.1 });
    for (let i = 0; i < 4; i++) s += rect(tx0 + 70 + i * 9, TT - 12, 6, 10, r.pick([P.red, P.rose, P.plum, '#c2184f']), { rx: 1.5, sw: 0.8 }) + rect(tx0 + 71.6 + i * 9, TT - 16, 2.8, 4, P.dark, { sw: 0 });
    s += companions(c, staff ? 370 : 360, GY, 1.6, 1, -1);
    if (staff) s += chestBaby(c, tech, GY, ts, 1, 'sit');
    else s += chestBaby(c, cust, GY, ts, -1, 'sit');
    if (!staff && prop0 === 'book') s += prop('book', cust + 20, TT, 1.6);
  }
  if (prop0 === 'broom' && kind !== 'barber') s += prop('broom', 96, FY + 6, 1.7);
  return s;
}

export const scenes = { bodega, grocery, laundromat, salon };
