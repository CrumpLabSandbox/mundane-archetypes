// Builds data/stories/walking-to-work.json from the beats the author narrated.
// Run from the repo root: node dev/stories/walking-to-work.mjs
// Edit the pages below, rerun, and check with dev/storypage.html?story=walking-to-work&pages=1,2
import fs from 'node:fs';
const FILE = 'data/stories/walking-to-work.json';
const story = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const me = story.characters.find(c => c.id === 'c_walker');

// ---- people ----------------------------------------------------------------
const spouse = {
  id: 'c_spouse', name: 'Spouse', v: 2, age: 44, hood: 'Brooklyn', role: '', bio: '',
  look: { age: 'middle', build: 'average', height: 'average', skin: '#e6b790', hair: 'shoulder', hairC: '#3b2a20', facial: 'none', eyewear: 'none',
    topKind: 'sweater', top: '#7f9a86', pattern: 'solid', botKind: 'pants', bot: '#4a443e', outer: 'none', shoeKind: 'slippers', shoe: '#c9b48a', acc: [], cloth: '#d39a92' },
};
story.characters = [me, spouse];
const L = me.look;
const look = over => ({ look: { ...L, ...over } });
const RUN = look({ topKind: 'tee', top: '#5d6b78', outer: 'none', botKind: 'shorts', bot: '#2d3c58', acc: [] });
const BIKE = look({ headwear: 'helmet', headC: '#2d3c58' });
const MISSIONARY = (skin, hair) => ({ look: { age: 'young', build: 'slim', skin, hair, hairC: '#6b4a2e', topKind: 'buttonup', top: '#fbf7ea', botKind: 'pants', bot: '#22262e', outer: 'none', shoeKind: 'loafers', shoe: '#22262e', acc: ['tie', 'pin', 'backpack'], cloth: '#2d3c58' } });
const WITNESS = (g, skin) => ({ look: { age: 'elder', g, build: 'average', skin, hair: g === 'f' ? 'bob' : 'short', hairC: '#8d8a85', topKind: g === 'f' ? 'blouse' : 'buttonup', top: g === 'f' ? '#d39a92' : '#a9cbd6', botKind: g === 'f' ? 'long-skirt' : 'pants', bot: '#4a443e', outer: 'coat', outerC: '#6b5a48', shoeKind: 'flats', shoe: '#22262e', acc: g === 'f' ? [] : ['tie'], cloth: '#2d3c58' } });
const WORKER = (skin, extra = {}) => ({ look: { age: 'adult', build: 'average', skin, hair: 'short', hairC: '#1f1a17', headwear: 'cap', headC: '#5c8a5a', topKind: 'sweatshirt', top: '#8a8b4f', botKind: 'cargo', bot: '#4a443e', outer: 'hi-vis', shoeKind: 'work-boots', shoe: '#7a5234', acc: ['mask', 'gloves'], ...extra } });
const FIRE = skin => ({ look: { age: 'adult', build: 'broad', skin, hair: 'short', hairC: '#3b2a20', headwear: 'helmet', headC: '#22262e', topKind: 'longsleeve', top: '#3b3a2e', botKind: 'pants', bot: '#3b3a2e', outer: 'raincoat', outerC: '#4a4636', shoeKind: 'rain-boots', shoe: '#22262e', acc: [] } });
const POSTAL = { look: { age: 'adult', g: 'f', build: 'average', skin: '#8a5a3a', hair: 'bun', hairC: '#1f1a17', headwear: 'sunhat', headC: '#3b4a63', topKind: 'polo', top: '#a9bcd0', botKind: 'shorts', bot: '#2d3c58', outer: 'none', shoeKind: 'sneakers', shoe: '#22262e', acc: ['crossbody'], cloth: '#3b4a63' } };
const CREW = (skin, top) => ({ look: { age: 'young', build: 'average', skin, hair: 'short', hairC: '#3b2a20', headwear: 'beanie', headC: '#22262e', topKind: 'hoodie', top, botKind: 'cargo', bot: '#22262e', outer: 'none', shoeKind: 'boots', shoe: '#4a3628', acc: ['lanyard'], cloth: '#22262e' } });

// shorthand for one panel; mood 'memory' | 'imagined'
let n = 0;
const P = (o) => ({ id: `p${++n}`, seed: 101 + n * 7, crowd: 0, camera: { shot: 'wide', focus: 0, angle: 'eye' }, wx: 'clear', balloons: [], caption: '', animals: [], set: [], ...o });
const ME = (o = {}) => ({ who: 'c_walker', ...o });

const pages = [
  // 1 · morning at home
  { layout: 'banner-3', panels: [
    P({ location: 'prewar-open-plan', t: '07:35', opts: { focus: 'all' }, cast: [ME({ slot: 'table-left', pose: 'sit', prop: 'bialy-cream-cheese', face: 1, expression: 'neutral' }), { who: 'c_spouse', slot: 'table-right', pose: 'sit', prop: 'mug', face: -1 }], animals: [{ kind: 'tuxedo:lie', slot: 'on-couch' }] }),
    P({ location: 'prewar-open-plan', t: '07:36', opts: { focus: 'living' }, cast: [], animals: [{ kind: 'tuxedo:lie', slot: 'on-couch' }], camera: { shot: 'medium', animal: 0 } }),
    P({ location: 'prewar-open-plan', t: '07:52', opts: { focus: 'kitchen' }, cast: [ME({ slot: 'at-sink', pose: 'stand', arm: 'fwd', arm2: 'fwd', prop: 'sponge', face: 2 })] }),
    P({ location: 'prewar-open-plan', t: '07:58', opts: { focus: 'kitchen' }, cast: [ME({ slot: 'at-door', pose: 'walk', arm: 'fwd', face: -1 })], camera: { shot: 'medium', focus: 0 } }),
  ] },
  // 2 · the corner onto the street; flooding; alternate-side parking; the corner; the buses
  { layout: 'five', panels: [
    P({ location: 'tudor-rows-beside-houses', t: '08:02', opts: { houses: ['apartment-building', 'frame', 'brick-two-family'], leaves: 0.25, leafLitter: 0.7 }, rays: { angle: 20 }, cast: [ME({ slot: 'center', pose: 'walk', face: 1, scale: 0.8 })] }),
    P({ location: 'tudor-rows-beside-houses', t: '17:40', wx: 'rain', mood: 'memory', water: { y: 226 }, opts: { houses: ['apartment-building', 'frame', 'brick-two-family'], season: 'summer' }, cast: [ME({ slot: 'center', pose: 'stand', prop: 'umbrella', face: 0, expression: 'worried', scale: 0.8 })] }),
    P({ location: 'ALT-SIDE', t: '09:05', mood: 'memory', cast: [] }),
    P({ location: 'quiet-residential-corner', t: '08:06', opts: { apartments: true, leaves: 0.3, leafLitter: 0.8 }, cast: [ME({ slot: 'at-corner', pose: 'stand', face: 2 })] }),
    P({ location: 'BUS-STREET', t: '07:48', mood: 'memory', crowd: 1, cast: [] }),
  ] },
  // 3 · Tudor rows in the shade; the road works
  { layout: 'big-bottom', panels: [
    P({ location: 'tudor-rows-beside-houses', t: '08:09', opts: { shade: true, leaves: 0.3, leafLitter: 0.8 }, cast: [ME({ slot: 'left', pose: 'walk', face: 1, scale: 0.78 })] }),
    P({ location: 'flood-proofing-works', t: '08:12', cast: [ME({ slot: 'at-barrier', pose: 'stand' })] }),
  ] },
  // 4 · down the block; the avenue corner; churches into the sun; the piano fountain
  { layout: 'grid-4', panels: [
    P({ location: 'down-a-tree-lined-block', t: '08:15', rays: { angle: 18 }, opts: { houses: ['brick-two-family', 'frame', 'semi-detached', 'frame', 'brick-two-family'], leaves: 0.2, leafLitter: 0.9 }, cast: [ME({ slot: 'walking-away', pose: 'walk' })] }),
    P({ location: 'avenue-halal-grills', t: '08:20', crowd: 1, opts: { shops: ['deli', 'deli', 'phone', 'grocery'], signs: ['DONUTS & COFFEE', 'DELI GROCERY', 'CELL REPAIR', 'FRESH GROCERY'], aroma: -1, corner: true, trash: 1 },
      cast: [ME({ slot: 'right', pose: 'walk', face: 1 }), { who: 'extra:m-adult', slot: 'left', prop: 'coffee', face: 1 }, { who: 'extra:m-adult', slot: 'back-left', face: 0 }, { who: 'extra:m-adult', slot: 'back-center', prop: 'coffee', face: -1 }, { who: 'extra:m-adult', slot: 'at-door', face: 0, arm: 'crossed' }] }),
    P({ location: 'church-and-apartment-block', t: '08:24', glare: { x: 210, y: 92 }, opts: { view: 'down-the-block', houses: ['church', 'apartment-building', 'apartment-building', 'church'] }, cast: [ME({ slot: 'walking-away', pose: 'walk' })] }),
    P({ location: 'church-and-apartment-block', t: '11:10', mood: 'memory', opts: { houses: ['apartment-building'] }, set: [{ prop: 'piano-fountain', slot: 'center', dx: 0, scale: 1.55 }], camera: { shot: 'wide' },
      cast: [ME({ slot: 'center', dx: -70, pose: 'stand', face: 1, scale: 0.6, expression: 'smile' }), { who: 'c_spouse', slot: 'center', dx: 72, pose: 'stand', face: -1, scale: 0.58, expression: 'smile' }] }),
  ] },
  // 5 · driveways; the punching bag; running, as a panorama
  { layout: 'two-banner', panels: [
    P({ location: 'driveways-empty-curb-packed', t: '08:28', cast: [ME({ slot: 'walking-away', pose: 'walk' })] }),
    P({ location: 'single-family-block-fall', t: '08:30', set: [{ prop: 'bob-punching-bag', slot: 'driveway', dx: 0, scale: 1.5 }], cast: [ME({ slot: 'left', dx: 30, pose: 'walk', face: 1, expression: 'surprised', scale: 0.85 })] }),
    P({ location: 'single-family-block-fall', t: '06:50', mood: 'memory', opts: { season: 'summer', houses: ['frame', 'brick-two-family', 'victorian', 'frame', 'semi-detached'] }, camera: { shot: 'wide' },
      cast: [-150, -60, 30, 120].map((dx, i) => ({ who: RUN, slot: 'center', dx, pose: 'run', face: 1, scale: 0.62 + i * 0.04, expression: i === 3 ? 'tired' : 'neutral' })) }),
  ] },
  // 6 · the Tuesday line; the closed store; the Victorians
  { layout: 'two-banner', panels: [
    P({ location: 'avenue-tuesday-line', t: '10:20', mood: 'memory', cast: [] }),
    P({ location: 'avenue-corner-for-rent', t: '08:51', camera: { shot: 'medium', focus: 0 }, cast: [ME({ slot: 'at-corner', pose: 'stand', face: -1, expression: 'worried' })] }),
    P({ location: 'victorians-among-apartments', t: '08:55', cast: [ME({ slot: 'left', pose: 'walk', face: 1, expression: 'smile', scale: 0.82 })] }),
  ] },
  // 7 · the meetinghouse; missionaries; the literature cart
  { layout: 'banner-2', panels: [
    P({ location: 'meetinghouse-on-a-house-block', t: '08:58', cast: [ME({ slot: 'left', pose: 'walk', face: 1, scale: 0.8 })] }),
    P({ location: 'victorians-among-apartments', t: '15:30', mood: 'memory', opts: { season: 'summer' }, cast: [{ who: MISSIONARY('#f3d3b8', 'side-part'), slot: 'center', dx: -26, pose: 'walk', face: -1, scale: 0.78 }, { who: MISSIONARY('#e6b790', 'crop'), slot: 'center', dx: 26, pose: 'walk', face: -1, scale: 0.78 }] }),
    P({ location: 'STATION', t: '17:30', mood: 'memory', set: [{ prop: 'literature-cart', slot: 'center', dx: -6, scale: 0.75 }], cast: [{ who: WITNESS('f', '#b07a4f'), slot: 'center', dx: -46, pose: 'stand', face: 1, expression: 'smile', scale: 0.72 }, { who: WITNESS('m', '#5e3d28'), slot: 'center', dx: 40, pose: 'stand', face: -1, prop: 'magazine', arm: 'fwd', scale: 0.72 }] }),
  ] },
  // 8 · the bike lane morning; leaf blowers
  { layout: 'big-bottom', panels: [
    P({ location: 'one-way-bike-lane-fall', t: '09:02', rays: { angle: 22 }, cast: [ME({ slot: 'walking-away', pose: 'walk' })] }),
    P({ location: 'one-way-bike-lane-fall', t: '09:04', opts: { view: 'sidewalk', leafLitter: 1 }, set: [{ prop: 'dust-cloud', slot: 'right', dx: -20, scale: 1.4 }, { prop: 'dust-cloud', slot: 'back-right', dx: 10, scale: 1.6 }],
      cast: [ME({ slot: 'left', pose: 'walk', face: 1, arm: 'mouth', expression: 'worried' }), { who: WORKER('#b07a4f'), slot: 'right', prop: 'leaf-blower', face: -1, arm: 'fwd' }, { who: WORKER('#8a5a3a', { headC: '#c2412f' }), slot: 'back-right', prop: 'leaf-blower', face: -1, arm: 'fwd' }] }),
  ] },
  // 9 · the broken branch; the closed storefront; the sandwich shop; the passage; the deli
  { layout: 'six', panels: [
    P({ location: 'quiet-residential-corner', t: '16:00', mood: 'memory', opts: { season: 'summer' }, set: [{ prop: 'old-street-tree-broken', slot: 'back-center', dx: 10, scale: 1.1 }], camera: { shot: 'medium', at: [242, 150] }, cast: [ME({ slot: 'back-center', dx: -40, pose: 'stand', face: 1, scale: 0.8 })] }),
    P({ location: 'quiet-residential-corner', t: '09:08', set: [{ prop: 'old-street-tree', slot: 'back-center', dx: 10, scale: 1.1 }], camera: { shot: 'medium', at: [242, 150] }, cast: [ME({ slot: 'back-center', dx: -40, pose: 'stand', face: 1, scale: 0.8 })] }),
    P({ location: 'quiet-street-closed-storefront', t: '09:10', cast: [ME({ slot: 'left', pose: 'walk', face: 1 })] }),
    P({ location: 'quiet-street-torta-shop', t: '13:05', mood: 'memory', opts: { season: 'summer' }, cast: [ME({ slot: 'at-door', pose: 'stand', prop: 'sandwich', face: 0, expression: 'smile' })] }),
    P({ location: 'UNDERPASS', t: '09:13', cast: [ME({ slot: 'at-mouth', pose: 'walk', face: 2 })] }),
    P({ location: 'DELI', t: '09:15', cast: [ME({ slot: 'at-deli-door', pose: 'stand', prop: 'sausage-egg-cheese', arm: 'fwd', face: 0, expression: 'smile' })], camera: { shot: 'medium', focus: 0 } }),
  ] },
  // 10 · the passage imagined; the postal worker; the garbage trucks
  { layout: 'three-tier', panels: [
    P({ location: 'SWARM', t: '09:20', mood: 'imagined', opts: { scooters: 13 }, cast: [ME({ slot: 'against-wall', pose: 'stand', face: 0, expression: 'surprised', arm: 'up', arm2: 'up' })] }),
    P({ location: 'UNDERPASS-IN', t: '09:20', set: [{ prop: 'mail-cart', slot: 'center', dx: 26 }], cast: [{ who: POSTAL, slot: 'center', pose: 'walk', face: 1, arm: 'push' }, ME({ slot: 'right', pose: 'walk', face: -1 })] }),
    P({ location: 'TRUCKS', t: '09:23', cast: [ME({ slot: 'far-sidewalk', pose: 'walk', face: 1 })] }),
  ] },
  // 11 · student drivers; biking this way
  { layout: 'two-tier', panels: [
    P({ location: 'PARKING-PRACTICE', t: '09:27', set: [{ prop: 'student-driver-car', slot: 'parking-gap', dx: 0 }], cast: [ME({ slot: 'far-sidewalk-left', pose: 'walk', face: 1 })] }),
    P({ scene: 'bike', kind: 'ride', t: '08:30', mood: 'memory', cast: [{ who: BIKE }] }),
  ] },
  // 12 · the film shoot; the moving giveaway
  { layout: 'two-tier', panels: [
    P({ location: 'FILM', t: '15:00', mood: 'memory', cast: [ME({ slot: 'far-sidewalk-right', pose: 'stand', face: -1 })] }),
    P({ location: 'single-family-block-fall', t: '12:30', mood: 'memory', opts: { season: 'summer' }, set: [{ prop: 'chair', slot: 'back-left', dx: 0 }, { prop: 'box', slot: 'back-center', dx: -10 }, { prop: 'lamp', slot: 'back-right', dx: 0 }, { prop: 'record-crate', slot: 'back-center', dx: 30 }], cast: [ME({ slot: 'center', pose: 'walk', face: 1, prop: 'record-crate', arm: 'hold', expression: 'grin' })] }),
  ] },
  // 13 · arriving
  { layout: 'banner-3', panels: [
    P({ location: 'CAMPUS-ROAD', t: '09:40', opts: { sunBehind: 'chiller' }, glare: { x: 62, y: 18 }, cast: [ME({ slot: 'left', pose: 'walk', face: 1 })] }),
    P({ scene: 'phone', screen: 'idcard', opts: { loading: true }, t: '09:42', cast: [ME()] }),
    P({ scene: 'phone', screen: 'idcard', t: '09:42', cast: [ME()] }),
    P({ location: 'CAMPUS-GATE', t: '09:43', cast: [ME({ slot: 'at-booth', pose: 'stand', arm: 'fwd', prop: 'phone' })] }),
  ] },
];

// short names for a few locations
const MAP = { 'CAMPUS-ROAD': 'campus-road', 'CAMPUS-GATE': 'campus-gate', 'CAMPUS-QUAD': 'campus-new-quad', STATION: 'old-wooden-station-house',
  UNDERPASS: 'underpass-under-the-tracks', 'UNDERPASS-IN': 'inside-the-underpass', DELI: 'deli-across-from-the-station',
  SWARM: 'scooters-swarming-the-passage', 'ALT-SIDE': 'alternate-side-parking-day', 'BUS-STREET': 'street-packed-with-school-buses',
  TRUCKS: 'garbage-trucks-idling-on-the-block', 'PARKING-PRACTICE': 'parallel-parking-practice', FILM: 'film-shoot-on-the-block', ...JSON.parse(process.argv[2] || '{}') };
for (const pg of pages) for (const p of pg.panels) if (p.location && MAP[p.location]) p.location = MAP[p.location];
story.pages = pages;
fs.writeFileSync(FILE, JSON.stringify(story, null, 1));
console.log(pages.length, 'pages', pages.reduce((a, p) => a + p.panels.length, 0), 'panels');
