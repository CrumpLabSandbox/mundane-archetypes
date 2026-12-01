// kit.js — small pieces shared by scene files.
import { P, INK, circle, text } from '../ink.js';

export const LINES = {
  1: '#d82233', 2: '#d82233', 3: '#d82233', 4: '#009952', 5: '#009952', 6: '#009952', 7: '#9a38a1',
  A: '#0062cf', C: '#0062cf', E: '#0062cf', B: '#eb6800', D: '#eb6800', F: '#eb6800', M: '#eb6800',
  G: '#799534', J: '#8e5c33', Z: '#8e5c33', L: '#7c858c', S: '#7c858c', N: '#f6bc26', Q: '#f6bc26', R: '#f6bc26', W: '#f6bc26',
};
export const ANYLINE = ['R', 'Q', 'B', 'D', 'N', 'F', 'G', 'A', 'C', '2', '3', '4', '5', 'L', 'J', 'M'];
// A subway line bullet. id is a letter or number; anything else gets a slate disc.
export function bullet(x, y, rr, id) {
  const col = LINES[id] || P.slate, dark = ['N', 'Q', 'R', 'W'].includes(String(id));
  return circle(x, y, rr, col, { sw: 1.2 }) + text(x, y + rr * 0.38, id, { size: rr * 1.25, fill: dark ? INK : '#fff', font: 'Helvetica,Arial,sans-serif', weight: 700 });
}
