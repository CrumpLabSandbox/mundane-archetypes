// panel.js — turns one experience into one drawn panel.
import { P, PAPER, rect, text, g, hash, rng, timeKey, TIMES } from './ink.js';
import { makeLook, applyWear, parseWho } from './figure.js';
import { SCENES } from './scenes/index.js';
import PEOPLE from '../data/people.js';

let UID = 0;
export const uid = p => `${p}${++UID}`;
const COMP = { child: 'child', teen: 'teen', elder: 'elder', baby: 'baby', partner: 'adult', friend: 'adult', coworker: 'adult' };

export function fallback(c) {
  return rect(0, 0, 400, 300, P.cream, { sw: 0 }) + rect(0, 210, 400, 90, P.sand, { sw: 0 }) + text(200, 150, c.o.scene || c.o.base || 'scene', { size: 16, op: 0.35 });
}

// The drawing context every scene and set receives (see dev/SCENES.md).
export function makeContext({ seed, t = '12:00', o = {}, hero, comp = [] }) {
  const tk = timeKey(t), T = TIMES[tk];
  const lit = [], glow = [], holes = [];
  const c = {
    r: rng(seed), t: tk, T, o, opts: o, hero, comp, W: 400, H: 300,
    dark: tk === 'night' || tk === 'late', dim: tk === 'dusk' || tk === 'dawn', wx: o.wx || 'clear',
    extra: code => makeLook(c.r, parseWho(code)),
    lit: s => { lit.push(s); return ''; },
    glow: s => { glow.push(s); return ''; },
    hole: s => { holes.push(s); return ''; }, // areas the night tint skips (small lit windows)
    clip(shape, inner) {
      const id = uid('k');
      return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${inner}</g>`;
    },
    // Paper, the scene body, the night tint (minus holes), then light and lit things on top.
    finish(body) {
      let tint = '';
      if (T.tint && !c.noTint) {
        const m = holes.length ? uid('m') : null;
        tint = (m ? `<mask id="${m}"><rect width="400" height="300" fill="#fff"/>${holes.join('')}</mask>` : '')
          + `<rect width="400" height="300" fill="${T.tint}" style="mix-blend-mode:multiply"${m ? ` mask="url(#${m})"` : ''}/>`;
      }
      return `<rect width="400" height="300" fill="${PAPER}"/>${body}${tint}`
        + (glow.length ? g(glow, { style: 'mix-blend-mode:screen' }) : '') + lit.join('');
    },
  };
  return c;
}

// exp: { id, t: 'HH:MM', w: person id, seed?, v: { scene, who, wear, wx, pose, prop, crowd, with, kind, sign, screen, staff } }
export function renderPanel(exp) {
  const v = exp.v || {}, seed = exp.seed ?? hash(exp.id || exp.x || 'x');
  const known = exp.w && PEOPLE[exp.w];
  const hero = known ? { ...PEOPLE[exp.w].look } : makeLook(rng(seed ^ 0x9e3779b9), parseWho(v.who));
  if (v.wear) applyWear(hero, v.wear);
  const comp = (v.with || []).map((k, i) => {
    const cr = rng(seed + 77 * (i + 1));
    if (PEOPLE[k]) return { kind: PEOPLE[k].look.age, look: { ...PEOPLE[k].look } };
    if (k === 'dog' || k === 'cat') return { kind: k, color: cr.pick([P.wood, P.sand, P.dark, P.white, P.gray, P.rust]) };
    return { kind: k, look: makeLook(cr, { ...parseWho(COMP[k] || 'adult') }) };
  });
  const c = makeContext({ seed, t: exp.t, o: v, hero, comp });
  let body;
  try { body = (SCENES[v.scene] || fallback)(c); } catch (e) { console.error(exp.id, v.scene, e); body = fallback(c); }
  return `<svg class="pv" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img">${c.finish(body)}</svg>`;
}
