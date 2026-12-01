// panel.js — turns one experience into one drawn panel.
import { INK, P, PAPER, rect, text, g, hash, rng, timeKey, TIMES } from './ink.js';
import { makeLook, applyWear, parseWho } from './figure.js';
import { SCENES } from './scenes/index.js';
import PEOPLE from '../data/people.js';

let UID = 0;
const COMP = { child: 'child', teen: 'teen', elder: 'elder', baby: 'baby', partner: 'adult', friend: 'adult', coworker: 'adult' };

function fallback(c) {
  return rect(0, 0, 400, 300, P.cream, { sw: 0 }) + rect(0, 210, 400, 90, P.sand, { sw: 0 }) + text(200, 150, c.o.scene || 'scene', { size: 16, op: 0.35 });
}

// exp: { id, t: 'HH:MM', w: person id, v: { scene, who, wear, wx, pose, prop, crowd, with, kind, sign, screen, staff } }
export function renderPanel(exp) {
  const v = exp.v || {}, seed = hash(exp.id || exp.x || 'x');
  const r = rng(seed), t = timeKey(exp.t), T = TIMES[t];
  const lit = [], glow = [], holes = [];
  const known = exp.w && PEOPLE[exp.w];
  const hero = known ? { ...PEOPLE[exp.w].look } : makeLook(rng(seed ^ 0x9e3779b9), parseWho(v.who));
  if (v.wear) applyWear(hero, v.wear);
  const comp = (v.with || []).map((k, i) => {
    const cr = rng(seed + 77 * (i + 1));
    if (PEOPLE[k]) return { kind: PEOPLE[k].look.age, look: { ...PEOPLE[k].look } };
    if (k === 'dog' || k === 'cat') return { kind: k, color: cr.pick([P.wood, P.sand, P.dark, P.white, P.gray, P.rust]) };
    return { kind: k, look: makeLook(cr, { ...parseWho(COMP[k] || 'adult') }) };
  });
  const c = {
    r, t, T, o: v, hero, comp, W: 400, H: 300,
    dark: t === 'night' || t === 'late', dim: t === 'dusk' || t === 'dawn', wx: v.wx || 'clear',
    extra: code => makeLook(r, parseWho(code)),
    lit: s => { lit.push(s); return ''; },
    glow: s => { glow.push(s); return ''; },
    hole: s => { holes.push(s); return ''; }, // areas the night tint skips (small lit windows)
    clip(shape, inner) {
      const id = `k${++UID}`;
      return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${inner}</g>`;
    },
  };
  let body;
  try { body = (SCENES[v.scene] || fallback)(c); } catch (e) { console.error(exp.id, v.scene, e); body = fallback(c); }
  let tint = '';
  if (T.tint && !c.noTint) {
    const m = holes.length ? `m${++UID}` : null;
    tint = (m ? `<mask id="${m}"><rect width="400" height="300" fill="#fff"/>${holes.join('')}</mask>` : '')
      + `<rect width="400" height="300" fill="${T.tint}" style="mix-blend-mode:multiply"${m ? ` mask="url(#${m})"` : ''}/>`;
  }
  return `<svg class="pv" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img">`
    + `<rect width="400" height="300" fill="${PAPER}"/>${body}${tint}`
    + (glow.length ? g(glow, { style: 'mix-blend-mode:screen' }) : '') + lit.join('') + `</svg>`;
}
