// main.js — the Studio: tabs, routing and test hooks.
import { DEFS } from '../ink.js';
import { track } from '../track.js';
import { LOCATIONS } from '../catalog.js';
import { S, BOOK, story, saveStories, saveCharacters, setFirstLocation, newStory, embedAll } from './store.js';
import { status } from './ui.js';
import { setBookChars, sanitizeCharacter } from './validate.js';
import { mountCharacters, openCharacter } from './characters.js';
import { mountPanel, refreshPanel } from './paneltab.js';
import { mountStory, refreshStory } from './story.js';
import { openSettings } from './settings.js';

document.getElementById('defs').innerHTML = DEFS;
setFirstLocation(LOCATIONS[0]?.id);
setBookChars(Object.fromEntries(BOOK.map(c => [c.id, c])));

const TABS = ['characters', 'panel', 'story'];
const mounted = new Set();
let current = null;

track('/studio', 'studio');

export function show(tab) {
  if (!TABS.includes(tab)) tab = 'story';
  current = tab;
  track('/studio/' + tab, 'studio ' + tab);
  for (const t of TABS) document.getElementById('tab-' + t).hidden = t !== tab;
  document.querySelectorAll('.st-tabs [data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', b.dataset.tab === tab); });
  const el = document.getElementById('tab-' + tab);
  if (!mounted.has(tab)) {
    mounted.add(tab);
    if (tab === 'characters') mountCharacters(el);
    if (tab === 'panel') mountPanel(el, go);
    if (tab === 'story') mountStory(el, go);
  } else if (tab === 'panel') refreshPanel();
  else if (tab === 'story') refreshStory();
  if (location.hash.slice(1) !== tab) history.replaceState(null, '', location.pathname + location.search + '#' + tab);
}
const go = tab => { show(tab); window.scrollTo({ top: 0 }); };

document.querySelectorAll('.st-tabs [data-tab]').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
document.querySelector('[data-open="settings"]').addEventListener('click', () => openSettings(settingsChanged));
addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t !== current) show(t); });
document.addEventListener('studio:characters', () => { /* panel and story redraw when shown */ });

function settingsChanged() {
  // library buttons appear/disappear
  if (current === 'story') refreshStory();
  if (current === 'characters' && mounted.has('characters')) mountCharacters(document.getElementById('tab-characters'));
}

// ---- test hooks: studio.html?demo=1#panel, ?test=1, ?settings=1, ?dry=panel ----------------
const q = new URLSearchParams(location.search);

const DEMO_CHAR = {
  name: 'Roz Okafor', age: 52, pronouns: 'she/her', hood: 'Bay Ridge', role: 'Pharmacist',
  bio: 'Twenty years behind the counter on Fifth Avenue. Knows everyone\'s prescriptions and most of their business.',
  look: { age: 'adult', skin: '#8a5a3a', hair: 'short', hairC: 'gray', build: 'round', topKind: 'buttonup', top: 'teal', outer: 'lab-coat', eyewear: 'reading', expression: 'smile' },
};

function demo() {
  const roz = sanitizeCharacter(DEMO_CHAR);
  roz.id = 'c_demo_roz';
  roz.look = { ...roz.look, top: roz.look.top || '#3f7f7a', bot: '#2d3c58', cloth: '#d9a441', shoe: '#4a443e', glasses: true, coat: true };
  S.characters = [roz, ...S.characters.filter(c => c.id !== roz.id)];
  saveCharacters();
  const L0 = LOCATIONS[0]?.id, L1 = (LOCATIONS[1] || LOCATIONS[0])?.id;
  const s = newStory({
    id: 's_demo', title: 'The Usual', author: 'Studio demo',
    pages: [{
      layout: 'three-tier', panels: [
        { id: 'p_d1', location: L0, t: '08:10', wx: 'clear', seed: 41, crowd: 1, camera: { shot: 'wide', focus: 0, angle: 'eye' },
          cast: [{ who: 'c_demo_roz', slot: 'left', face: 1, expression: 'smile', prop: 'coffee' }, { who: 'yusuf', slot: 'right', face: -1, arm: 'wave', expression: 'grin' }],
          animals: [{ kind: 'pigeon', slot: 'center' }], set: [], balloons: [{ type: 'speech', who: 1, text: 'Morning, Roz! Same as always?' }, { type: 'speech', who: 0, text: 'Same as always, Yusuf.' }], caption: 'Tuesday. Fifth Avenue, Bay Ridge.' },
        { id: 'p_d2', location: L0, t: '08:11', wx: 'clear', seed: 42, crowd: 0, camera: { shot: 'close', focus: 0, angle: 'eye' },
          cast: [{ who: 'c_demo_roz', slot: 'center', face: 0, expression: 'tired' }], animals: [], set: [], balloons: [{ type: 'thought', who: 0, text: 'Nine more hours on my feet.' }], caption: '' },
        { id: 'p_d3', location: L1, t: '19:40', wx: 'rain', seed: 43, crowd: 2, camera: { shot: 'medium', focus: 0, angle: 'low' },
          cast: [{ who: 'c_demo_roz', slot: 'center', pose: 'walk', face: 1, expression: 'surprised' }], animals: [], set: [], balloons: [{ type: 'sfx', text: 'SPLASH' }], caption: 'Later. The puddle on Roosevelt.' },
      ],
    }],
  });
  S.stories = [s, ...S.stories.filter(x => x.id !== s.id)];
  S.storyId = s.id; S.sel = { page: 0, panel: 0 };
  embedAll(s);
  saveStories(true);
  return s;
}

async function selfTest() {
  const out = document.createElement('section');
  out.className = 'selftest'; out.id = 'selftest';
  out.innerHTML = '<h2>Self-test</h2><pre id="selftest-log"></pre>';
  document.getElementById('studio').prepend(out);
  const log = m => { document.getElementById('selftest-log').textContent += m + '\n'; console.info('[selftest]', m); };
  try {
    const { storyJSON, pagePNGBlob } = await import('./export.js');
    const { sanitizeStory, sanitizePanel } = await import('./validate.js');
    const s = story();
    const j = JSON.stringify(storyJSON(s));
    const back = sanitizeStory(JSON.parse(j));
    const again = JSON.stringify((({ v, title, author, characters, pages }) => ({ v, title, author, characters, pages }))(back));
    log(`round trip: ${j.length} bytes; pages ${back.pages.length}; panels ${back.pages.reduce((n, p) => n + p.panels.length, 0)}; characters ${back.characters.length}`);
    const canon = x => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]])) : v));
    const A = canon(JSON.parse(j)), B = canon(JSON.parse(again));
    log(`round trip: same data after re-import: ${A === B}; byte-identical: ${j === again}`);
    if (A !== B) { let i = 0; while (A[i] === B[i]) i++; log(`  first difference at ${i}: …${A.slice(i - 60, i + 60)}… vs …${B.slice(i - 60, i + 60)}…`); }
    const bad = sanitizePanel({ location: 'bay ridge fifth ave', t: '7:5x', wx: 'drizzle', cast: [{ who: 'Yusuf', pose: 'standing', arm: 'waving', face: 'left', prop: 'cofee', expression: 'happy' }, { who: 'Nobody Known', pose: 'sit' }], balloons: [{ type: 'speach', who: 7, text: 'Hi' }, { type: 'shout', text: '' }], animals: [{ kind: 'dogg' }], camera: { shot: 'closeup', focus: 9, angle: 'worm' } }, { yusuf: BOOK.find(c => c.id === 'yusuf') });
    log('snap test: ' + JSON.stringify(bad));
    const t0 = performance.now();
    const blob = await pagePNGBlob(s, 0, 2);
    log(`PNG: ${blob.size} bytes, ${blob.type}, ${(performance.now() - t0).toFixed(0)} ms`);
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    await img.decode();
    log(`PNG decodes: ${img.naturalWidth} x ${img.naturalHeight}`);
    img.className = 'selftest-png';
    out.append(img);
    log('done');
  } catch (e) { log('FAILED: ' + (e.stack || e.message)); }
}

// ?claudetest=1&proxy=http://localhost:8799 — run the three Claude flows against a mock proxy (in memory only)
async function claudeTest() {
  Object.assign(S.settings, { proxy: q.get('proxy'), apiKey: q.get('key') || '', model: q.get('model') || S.settings.model, dryRun: false });
  const out = document.createElement('section');
  out.className = 'selftest'; out.innerHTML = '<h2>Claude flow test</h2><pre id="ct-log"></pre>';
  document.getElementById('studio').prepend(out);
  const log = m => { document.getElementById('ct-log').textContent += m + '\n'; console.info('[claudetest]', m); };
  const C = await import('./claude.js');
  const step = async (name, fn) => { try { log(`${name}: ${await fn()}`); } catch (e) { log(`${name}: ERROR ${e.message}`); } };
  await step('test connection', () => C.testConnection());
  await step('character', async () => { const { applyCharacterJSON } = await import('./characters.js'); show('characters'); const raw = await C.describeCharacter('A retired bus driver', null); const c = applyCharacterJSON(raw); return JSON.stringify(c); });
  await step('panel', async () => { show('panel'); const { applyPanelJSON } = await import('./paneltab.js'); const s = story(); const raw = await C.describePanel('Two people at the counter', s.characters, s.pages[0].panels[0], []); return JSON.stringify(applyPanelJSON(raw)); });
  await step('page', async () => { show('story'); const { applyPageJSON } = await import('./story.js'); const s = story(); const raw = await C.describePage('A short scene', s.characters, ''); const pi = applyPageJSON(raw); return `page ${pi + 1}: ${JSON.stringify(story().pages[pi])}`; });
  for (const mode of ['refusal', 'max_tokens', '401', '429']) await step('error ' + mode, async () => { S.settings.proxy = q.get('proxy') + '/' + mode; await C.describePanel('x', [], {}, []); return 'no error?'; });
  S.settings.proxy = 'http://localhost:9'; await step('error unreachable', async () => { await C.describePanel('x', [], {}, []); return 'no error?'; });
  log('done');
}

if (q.has('demo')) demo();
const startTab = location.hash.slice(1) || (q.has('demo') ? 'story' : 'characters');
show(TABS.includes(startTab) ? startTab : 'characters');
if (q.get('demo') === 'char' && current === 'characters') openCharacter(S.characters[0]);
if (q.has('settings')) openSettings(settingsChanged);
if (q.has('test')) selfTest();
if (q.has('claudetest')) claudeTest();
if (q.has('print')) setTimeout(() => import('./export.js').then(m => m.printStory(story(), { noDialog: true })), q.has('uitest') ? 2500 : 0);
if (q.has('dry')) {
  S.settings.dryRun = true; // in memory only
  const kind = q.get('dry');
  import('./claude.js').then(m => {
    const s = story(), p = s.pages[0].panels[0];
    const p2 = kind === 'character' ? m.describeCharacter('A retired bus driver from Canarsie.', S.characters[0])
      : kind === 'page' ? m.describePage('Roz closes the pharmacy and walks home in the rain.', s.characters, '')
        : m.describePanel('Roz and Yusuf argue about the weather.', s.characters, p, []);
    p2.catch(e => { if (!e.dry) status(e.message, 'err'); });
  });
}
if (!S.settings.apiKey && !S.settings.proxy && !q.size) status('Tip: the dropdowns work on their own. Add a Claude key in Settings to describe things in words.');
// ?measure=1 — list elements wider than the viewport (phone-width check)
if (q.has('measure')) setTimeout(() => {
  const W = document.documentElement.clientWidth, bad = [];
  for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (r.width && r.right > W + 1 && !el.closest('svg')) bad.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} ${Math.round(r.left)}-${Math.round(r.right)}`); }
  const pre = document.createElement('pre'); pre.id = 'measure'; pre.style.cssText = 'position:fixed;top:0;left:0;z-index:99;background:#ff0;font:11px monospace;margin:0;white-space:pre-wrap';
  pre.textContent = `viewport ${W} scroll ${document.documentElement.scrollWidth}\n` + bad.slice(0, 25).join('\n');
  document.body.append(pre);
}, 1500);
// ?uitest=1 — drive the real controls: build a character, cast two people, add a balloon, add panels
async function uiTest() {
  const out = document.createElement('section');
  out.className = 'selftest'; out.innerHTML = '<h2>UI test</h2><pre id="ui-log"></pre>';
  document.getElementById('studio').prepend(out);
  const log = m => { document.getElementById('ui-log').textContent += m + '\n'; console.info('[uitest]', m); };
  const wait = (ms = 60) => new Promise(r => setTimeout(r, ms));
  const fire = (el, ev, v) => { if (v !== undefined) el.value = v; el.dispatchEvent(new Event(ev, { bubbles: true })); };
  const button = (root, text) => [...root.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(text));
  try {
    go('characters'); await wait();
    const ct = document.getElementById('tab-characters');
    button(ct, '+ New').click(); await wait();
    const name = ct.querySelector('.meta input'); fire(name, 'input', 'Lena Park');
    const hair = [...ct.querySelectorAll('.lookgrid .fld')].find(f => f.textContent.startsWith('Hair'))?.querySelector('select');
    if (hair) fire(hair, 'change', hair.options[2].value);
    ct.querySelectorAll('.swatches button')[1]?.click();
    await wait(80);
    log('preview views drawn: ' + ct.querySelectorAll('.turn svg g').length + ' groups; portrait ' + !!ct.querySelector('.por svg'));
    button(ct, 'Save').click(); await wait();
    const lena = S.characters.find(c => c.name === 'Lena Park');
    log('saved character: ' + JSON.stringify(lena));
    const s = story(); S.sel = { page: 0, panel: 0 };
    go('panel'); await wait();
    const pt = document.getElementById('tab-panel');
    const add = pt.querySelector('select[aria-label="Add to cast"]'); fire(add, 'change', lena.id); await wait();
    log('cast now: ' + s.pages[0].panels[0].cast.map(m => m.who).join(', '));
    button(pt, '+ Speech').click(); await wait();
    const tas = pt.querySelectorAll('.balloon textarea'); fire(tas[tas.length - 1], 'input', 'Excuse me, is this the line?'); await wait(120);
    await wait(400);
    log('balloons: ' + JSON.stringify(s.pages[0].panels[0].balloons) + ' | in preview: ' + pt.querySelector('.bigframe svg').textContent.includes('Excuse me'));
    log('variations drawn: ' + pt.querySelectorAll('.vars .var svg').length);
    const loc = pt.querySelector('select[aria-label="Location"]'); const opt = [...loc.options].find(o => o.value && o.value !== loc.value);
    fire(loc, 'change', opt.value); await wait(120);
    log('location changed to ' + s.pages[0].panels[0].location + '; preview ok ' + !!pt.querySelector('.bigframe svg'));
    go('story'); await wait();
    const st = document.getElementById('tab-story');
    button(st, '+ Panel').click(); await wait();
    log('page 1 panels: ' + story().pages[0].panels.length + ', layout ' + story().pages[0].layout);
    button(document.getElementById('tab-story'), '+ Add page').click(); await wait();
    log('pages: ' + story().pages.length);
    log('story characters embedded: ' + story().characters.map(c => c.name).join(', '));
    log('done');
  } catch (e) { log('FAILED: ' + e.stack); }
}
if (q.has('uitest')) setTimeout(uiTest, 300);
window.studio = { S, story, demo };
