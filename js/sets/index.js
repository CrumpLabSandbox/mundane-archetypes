// sets/index.js — every set base and named location (dev/STUDIO.md §5).
import * as reference from './reference.js';
import * as homes from './homes.js';
import * as streets from './streets.js';
import * as transit from './transit.js';
import * as shops from './shops.js';
import * as work from './work.js';
import * as civic from './civic.js';
import * as parks from './parks.js';
import * as venues from './venues.js';

const GROUPS = { reference, homes, streets, transit, shops, work, civic, parks, venues };
export const BASES = {};
export const LOCATIONS = [];
export const LOCATION = {};
for (const [group, m] of Object.entries(GROUPS)) {
  for (const [id, b] of Object.entries(m.bases || {})) {
    if (BASES[id]) { console.warn('duplicate base', id, group); continue; }
    BASES[id] = { ...b, group };
  }
  for (const loc of m.locations || []) {
    if (LOCATION[loc.id]) { console.warn('duplicate location', loc.id, group); continue; }
    if (!BASES[loc.base]) { console.warn('location with unknown base', loc.id, loc.base); continue; }
    const l = { group, borough: 'Brooklyn', tags: [], opts: {}, ...loc };
    LOCATIONS.push(l); LOCATION[l.id] = l;
  }
}
