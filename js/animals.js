// animals.js — the ANIMALS registry (dev/STUDIO.md §4). Family files add entries.
import MAMMALS from './animals/mammals.js';
import BIRDS from './animals/birds.js';

export const ANIMALS = {};
for (const set of [MAMMALS, BIRDS]) {
  for (const [k, d] of Object.entries(set)) {
    if (ANIMALS[k]) { console.warn('duplicate animal', k); continue; }
    ANIMALS[k] = d;
  }
}
