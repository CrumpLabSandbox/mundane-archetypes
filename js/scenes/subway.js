// subway.js — the inside of a subway car. The reference scene: other scenes follow its conventions.
import { P, INK, rect, line, text, capsule, shade, mix, sky } from '../ink.js';
import { person, baby } from '../figure.js';
import { bullet, ANYLINE } from './kit.js';

// options: sign = line letter/number, kind = 'elevated' for daylight outside,
// pose = sit | reach | stand | lean, prop, crowd 0-3, with
export function subwaycar(c) {
  const { r, o, hero } = c;
  c.noTint = true; // the car is lit the same at every hour
  const id = o.sign || r.pick(ANYLINE);
  const elevated = o.kind === 'elevated';
  const seat = r.pick([P.orange, P.blue, P.mustard]);
  const pose = o.pose && o.pose !== 'walk' ? o.pose : r.pick(['sit', 'reach']);
  let s = '';

  // shell: wall, ceiling, light fixtures, advertisement strip
  s += rect(0, 0, 400, 300, '#dcd8c9', { sw: 0 });
  s += rect(0, 0, 400, 30, P.white, { sw: 0 }) + line(0, 30, 400, 30);
  s += rect(96, 9, 120, 7, '#fffbe6', { rx: 3.5 }) + rect(262, 9, 120, 7, '#fffbe6', { rx: 3.5 });
  for (let i = 0; i < 4; i++) {
    const ax = 92 + i * 78, col = r.pick([P.sky, P.rose, P.sage, P.mustard, P.cream, P.sea]);
    s += rect(ax, 35, 72, 23, col, { sw: 1.2 });
    s += line(ax + 6, 43, ax + r.int(30, 60), 43, { sw: 2.4, op: 0.7 }) + line(ax + 6, 50, ax + r.int(20, 44), 50, { sw: 1, op: 0.5 });
  }

  // two wide windows over the bench
  for (const wx of [100, 252]) {
    if (elevated) s += sky(c, wx, 70, 136, 76);
    else {
      s += rect(wx, 70, 136, 76, '#2a2d36', { sw: 0, rx: 5 });
      for (let i = 0; i < 3; i++) { const ly = 82 + i * 22 + r.int(-4, 4); s += line(wx + r.int(4, 40), ly, wx + r.int(70, 130), ly, { stroke: '#5a6170', sw: 2 }); }
    }
    s += rect(wx, 70, 136, 76, 'none', { rx: 5, sw: 2.2 }) + line(wx + 68, 70, wx + 68, 146, { sw: 1.4 });
  }

  // doors at the left, with the line bullet and a strip map beside them
  for (const dx of [6, 42]) {
    s += rect(dx, 40, 36, 196, P.steel) + rect(dx + 7, 62, 22, 72, elevated ? mix(c.T.sky[0], c.T.sky[1], 0.5) : '#2a2d36', { rx: 9 });
  }
  s += rect(2, 34, 80, 8, P.dark, { sw: 1.2 }) + bullet(90, 52, 7, id);
  s += rect(8, 176, 30, 12, P.white, { sw: 1 }) + text(23, 185, 'DO NOT LEAN', { size: 4.2 });

  // bench: back, seat, kick plate; then the floor
  s += rect(96, 152, 320, 50, seat, { rx: 4 });
  for (let x = 145; x < 400; x += 46) s += line(x, 156, x, 198, { sw: 1, op: 0.45 });
  s += rect(93, 199, 320, 14, mix(seat, '#ffffff', 0.2), { rx: 3 }) + rect(96, 213, 320, 23, '#8d9399') + shade(96, 213, 320, 23, 'vlines', 0.5);
  s += rect(0, 236, 400, 64, '#6d6964', { sw: 0 }) + shade(0, 236, 400, 64, 'dots', 0.45) + line(0, 236, 400, 236);
  s += rect(8, 238, 68, 5, P.yellow, { sw: 1 });

  // seated riders, hero among them when sitting
  const seats = [122, 168, 214, 260, 306, 352];
  const heroSeat = pose === 'sit' ? r.pick([2, 3]) : -1;
  const taken = new Set(heroSeat >= 0 ? [heroSeat] : []);
  const kids = c.comp.filter(k => k.look && k.kind !== 'baby'), infant = c.comp.find(k => k.kind === 'baby');
  const sitAt = (L, i, opt = {}) => person(L, { x: seats[i], y: 262, s: 1.6, pose: 'sit', face: 0, ...opt });
  let seated = '';
  if (heroSeat >= 0) kids.forEach((k, j) => { const i = heroSeat + (j % 2 ? -1 - (j >> 1) : 1 + (j >> 1)); taken.add(i); seated += sitAt(k.look, i); });
  const want = [1, 2, 4, 5][o.crowd ?? r.int(0, 2)];
  for (let n = 0, guard = 0; n < want && guard < 30; guard++) {
    const i = r.int(0, 5);
    if (taken.has(i)) continue;
    taken.add(i); n++;
    seated += sitAt(c.extra(), i, { arm: r.pick(['lap', 'fwd', 'lap']), carry: r.pick([null, null, 'phone', 'coffee', 'groceries']) });
  }
  if (heroSeat >= 0) {
    seated += sitAt(hero, heroSeat, { arm: o.prop ? 'fwd' : 'lap', carry: o.prop });
    if (infant) seated += baby(infant.look, seats[heroSeat], 262 - 75, 1.5);
  }
  s += seated;

  // overhead bar and a pole in front of the bench
  s += capsule([[84, 64], [410, 64]], 3, P.steel);
  const px = heroSeat >= 0 ? r.pick([98, 330]) : r.pick([150, 290]);
  s += capsule([[px, 30], [px, 300]], 4.5, P.steel);

  // standing riders in the foreground
  if (heroSeat < 0) {
    const hx = r.int(190, 240), f = r.pick([1, -1]);
    if (pose === 'reach') s += line(hx + f * 19, 64, hx + f * 19, 82, { sw: 2.4 });
    kids.forEach((k, j) => { s += person(k.look, { x: hx - f * (52 + j * 40), y: 292, s: 2.1, face: f, arm: 'up' }); });
    s += person(hero, { x: hx, y: 292, s: 2.1, face: f, pose: pose === 'lean' ? 'lean' : 'stand', arm2: pose === 'reach' ? 'up' : 'down', arm: o.prop ? 'fwd' : 'down', carry: o.prop });
    if (infant) s += baby(infant.look, hx + f * 12, 292 - 130, 2);
  }
  const standing = [0, 0, 1, 2][o.crowd ?? 0];
  for (let i = 0; i < standing; i++) {
    const x = i ? r.int(340, 380) : r.int(20, 70);
    s += person(c.extra(), { x, y: 300, s: 2.2, face: r.pick([2, 2, 1, -1]), arm: r.pick(['down', 'up']) });
  }
  return s;
}
