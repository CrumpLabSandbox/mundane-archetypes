// paneltab.js — the Panel tab: edit one story panel (dev/STUDIO.md §6) with a live preview.
import * as C from '../catalog.js';
import { renderStory, slotsOf } from '../stage.js';
import { S, BOOK, selected, touch, charMap, embed, clone, newPanel } from './store.js';
import { h, btn, field, select, searchSelect, schedule, status, ask, groupLabel } from './ui.js';
import { panelAspect, layoutN } from './pages.js';
import { sanitizePanel } from './validate.js';
import { describePanel } from './claude.js';

let root, els = {}, vars = [], onNavigate = () => { };

const label = id => String(id).replace(/[-_]/g, ' ').replace(/^\w/, c => c.toUpperCase());
const EXTRA_AGES = ['adult', 'elder', 'teen', 'child'];
const EXTRAS = [...EXTRA_AGES.flatMap(a => [{ id: `extra:f-${a}`, label: `Extra: woman, ${a}` }, { id: `extra:m-${a}`, label: `Extra: man, ${a}` }]), { id: 'extra:x-adult', label: 'Extra: anyone, adult' }];
const randomSeed = () => Math.floor(Math.random() * 1e6);

// ---- option lists (read from the catalogue every time; the libraries grow) ------------------
const propGroups = () => C.propsByCat();
const animalGroups = () => C.animalsByFamily();
const locGroups = () => C.locationsByGroup();
function whoGroups(story) {
  const mine = S.characters.map(c => ({ id: c.id, label: c.name }));
  const mineIds = new Set(mine.map(c => c.id)), bookIds = new Set(BOOK.map(c => c.id));
  const inStory = (story.characters || []).filter(c => !mineIds.has(c.id) && !bookIds.has(c.id)).map(c => ({ id: c.id, label: c.name }));
  return { 'My characters': mine, 'In this story': inStory, 'From the book': BOOK.map(c => ({ id: c.id, label: `${c.name} (${c.role})` })), Extras: EXTRAS };
}
const whoName = (m, chars, i) => {
  if (m.who && typeof m.who === 'object') return `Custom ${i + 1}`;
  if (String(m.who).startsWith('extra:')) return `Extra ${i + 1}`;
  return chars[m.who]?.name?.split(' ')[0] || m.who;
};

// ---- preview --------------------------------------------------------------------------
function renderPreview() {
  const { story, panel, pi, ni } = selected();
  const aspect = panelAspect(story, pi, ni);
  els.frame.style.aspectRatio = String(aspect);
  try { els.frame.innerHTML = renderStory(panel, { characters: charMap(story) }, aspect).svg; }
  catch (e) { console.error(e); els.frame.innerHTML = `<p class="err">Could not draw this panel: ${e.message}</p>`; }
  schedule('variations', renderVariations);
}

function renderVariations() {
  const { story, panel, pi, ni } = selected();
  if (vars.length !== 4) vars = [0, 1, 2, 3].map(randomSeed);
  const aspect = panelAspect(story, pi, ni), ctx = { characters: charMap(story) };
  els.vars.replaceChildren(...vars.map((seed, i) => {
    const b = h('button.var', { type: 'button', title: `Use seed ${seed}`, style: { aspectRatio: String(aspect) }, on: { click: () => { const old = panel.seed; panel.seed = seed; vars[i] = old; upd(true); } } });
    // lazy: draw after the main preview has painted
    setTimeout(() => { try { b.innerHTML = renderStory({ ...panel, seed }, ctx, aspect).svg; } catch { } }, 30 + i * 20);
    return b;
  }), btn('↻', () => { vars = []; renderVariations(); }, { cls: 'reroll', title: 'Four new variations' }));
}

// Change → save + redraw. rebuild: rebuild the controls (structure changed).
function upd(rebuild = false) {
  touch();
  if (rebuild) renderControls();
  schedule('panel-preview', renderPreview);
}

// ---- controls -----------------------------------------------------------------------
const sec = (title, ...kids) => h('fieldset.sec', h('legend', title), ...kids);
const intSel = (options, value, onChange, o) => select(options, value, v => onChange(v === '' ? undefined : +v), o);

function placeSection(panel) {
  const isScene = !!panel.scene && !panel.location;
  const mode = select([{ id: 'location', label: 'A New York location' }, { id: 'scene', label: 'A classic scene from the book' }], isScene ? 'scene' : 'location', v => {
    if (v === 'scene') { delete panel.location; panel.scene = Object.keys(C.SCENE_KINDS)[0]; panel.kind = (C.SCENE_KINDS[panel.scene] || [])[0]; }
    else { delete panel.scene; delete panel.kind; panel.location = C.LOCATIONS[0]?.id; }
    upd(true);
  }, { label: 'Place type' });
  let where;
  if (isScene) {
    const kinds = C.SCENE_KINDS[panel.scene] || [];
    where = [field('Scene', select(Object.keys(C.SCENE_KINDS).map(id => ({ id, label: label(id) })), panel.scene, v => { panel.scene = v; panel.kind = (C.SCENE_KINDS[v] || [])[0]; upd(true); })),
      kinds.length ? field('Kind', select(kinds.map(id => ({ id, label: label(id) })), panel.kind || kinds[0], v => { panel.kind = v; upd(); })) : ''];
  } else {
    const loc = C.LOCATION[panel.location];
    where = [field(`Location (${C.LOCATIONS.length})`, searchSelect(locGroups(), panel.location, v => { panel.location = v; upd(true); }, { placeholder: 'Search places, neighbourhoods…', label: 'Location' }), { cls: 'full' }),
      loc ? h('p.hint', `${loc.name}, ${loc.hood}${loc.borough && loc.borough !== 'Brooklyn' ? ', ' + loc.borough : ''}${loc.tags?.length ? ' · ' + loc.tags.join(', ') : ''}`) : ''];
  }
  const t = h('input', { type: 'time', value: panel.t || '12:00' });
  t.addEventListener('input', () => { if (t.value) { panel.t = t.value; upd(); } });
  const seed = h('input', { type: 'number', value: panel.seed ?? 0, min: 0 });
  seed.addEventListener('input', () => { if (seed.value !== '') { panel.seed = +seed.value; upd(); } });
  return sec('Place and time', field('Panel shows', mode, { cls: 'full' }), ...where,
    h('div.row', field('Time', t), field('Weather', select(C.WEATHER, panel.wx || 'clear', v => { panel.wx = v; upd(); })), field('Crowd', intSel(C.CROWD, panel.crowd ?? 0, v => { panel.crowd = v ?? 0; upd(); }))),
    h('div.row', field('Seed', seed), btn('Reseed', () => { panel.seed = randomSeed(); seed.value = panel.seed; upd(); }, { title: 'Same panel, new random details' })));
}

function cameraSection(panel, names) {
  panel.camera ||= { shot: 'wide', focus: 0, angle: 'eye' };
  const cam = panel.camera;
  return sec('Camera', h('div.row',
    field('Shot', select(C.SHOTS, cam.shot || 'wide', v => { cam.shot = v; upd(); })),
    field('Focus on', intSel(names.length ? names.map((n, i) => ({ id: i, label: n })) : [{ id: 0, label: '(nobody yet)' }], cam.focus ?? 0, v => { cam.focus = v ?? 0; upd(); })),
    field('Angle', select(C.ANGLES, cam.angle || 'eye', v => { cam.angle = v; upd(); }))));
}

function move(list, i, d) { const j = i + d; if (j < 0 || j >= list.length) return false; [list[i], list[j]] = [list[j], list[i]]; return true; }
const itemTools = (list, i, after) => h('div.itools',
  btn('↑', () => { if (move(list, i, -1)) after(i, i - 1); }, { title: 'Move up', disabled: i === 0 }),
  btn('↓', () => { if (move(list, i, 1)) after(i, i + 1); }, { title: 'Move down', disabled: i === list.length - 1 }),
  btn('✕', () => { list.splice(i, 1); after(i, -1); }, { title: 'Remove', cls: 'danger' }));

// Keep balloon speakers and camera focus pointing at the same people after a reorder.
function remapCast(panel, from, to) {
  const map = i => (to === -1 ? (i === from ? -1 : i > from ? i - 1 : i) : i === from ? to : i === to ? from : i);
  for (const b of panel.balloons || []) if (b.who != null) { const n = map(b.who); b.who = n < 0 ? 0 : n; }
  if (panel.camera) { const n = map(panel.camera.focus ?? 0); panel.camera.focus = n < 0 ? 0 : n; }
}

function castSection(panel, story, chars) {
  const slots = panel.location ? slotsOf(panel.location) : [];
  const slotOpts = slots.map(id => ({ id, label: label(id) }));
  const groups = whoGroups(story);
  const rows = (panel.cast || []).map((m, i) => {
    const who = typeof m.who === 'object' ? '' : m.who;
    const set = (k, v) => { if (v === '' || v == null) delete m[k]; else m[k] = v; upd(); };
    const whoSel = select(groups, who, v => { m.who = v; if (!v.startsWith('extra:')) embed(story, v); upd(true); }, { label: 'Who', none: typeof m.who === 'object' ? '(custom look)' : undefined });
    return h('div.item.castm',
      h('div.ihead', h('b', `${i + 1}. ${whoName(m, chars, i)}`), itemTools(panel.cast, i, (a, b) => { remapCast(panel, a, b); upd(true); })),
      h('div.grid3',
        field('Who', whoSel, { cls: 'span2' }),
        slots.length ? field('Slot', select(slotOpts, m.slot || '', v => set('slot', v), { none: 'Auto' })) : field('Slot', h('span.hint', 'set by scene')),
        field('Pose', select(C.POSES, m.pose || '', v => set('pose', v), { none: 'Default' })),
        field('Near arm', select(C.ARMS, m.arm || '', v => set('arm', v), { none: 'Default' })),
        field('Far arm', select(C.ARMS, m.arm2 || '', v => set('arm2', v), { none: 'Default' })),
        field('Facing', select(C.FACING, m.face ?? '', v => set('face', v === '' ? '' : +v), { none: 'Auto' })),
        field('Expression', select(C.EXPRESSIONS, m.expression || '', v => set('expression', v), { none: 'Neutral' })),
        field('Holding', searchSelect(propGroups(), m.prop || '', v => set('prop', v), { none: 'Nothing', placeholder: 'Search props…', label: 'Prop' }), { cls: 'span3' })));
  });
  const addSel = select(groups, '', v => {
    if (!v) return;
    panel.cast ||= [];
    panel.cast.push({ who: v });
    if (!v.startsWith('extra:')) embed(story, v);
    upd(true);
  }, { none: '+ Add someone…', label: 'Add to cast' });
  return sec(`Cast (${(panel.cast || []).length})`, ...rows,
    h('div.row.add', addSel, btn('+ Random extra', () => { panel.cast ||= []; panel.cast.push({ who: EXTRAS[Math.floor(Math.random() * EXTRAS.length)].id }); upd(true); })));
}

function balloonSection(panel, names) {
  panel.balloons ||= [];
  const speakers = names.map((n, i) => ({ id: i, label: n }));
  const rows = panel.balloons.map((b, i) => {
    const ta = h('textarea', { rows: 2, value: b.text || '', placeholder: b.type === 'sfx' ? 'CLANG' : 'What do they say?' });
    ta.value = b.text || '';
    ta.addEventListener('input', () => { b.text = ta.value; upd(); });
    const noWho = b.type === 'caption' || b.type === 'sfx';
    return h('div.item.balloon',
      h('div.ihead', h('b', `${i + 1}.`), itemTools(panel.balloons, i, () => upd(true))),
      h('div.grid3',
        field('Type', select(C.BALLOONS, b.type || 'speech', v => { b.type = v; upd(true); })),
        noWho ? '' : field('Speaker', intSel(speakers.length ? speakers : [{ id: 0, label: '(nobody)' }], b.who ?? 0, v => { b.who = v ?? 0; upd(); }), { cls: 'span2' }),
        field('Text', ta, { cls: 'span3' })));
  });
  return sec(`Balloons (${panel.balloons.length})`, ...rows,
    h('div.row.add', btn('+ Speech', () => { panel.balloons.push({ type: 'speech', who: panel.balloons.length % Math.max(1, names.length), text: '' }); upd(true); }),
      btn('+ Thought', () => { panel.balloons.push({ type: 'thought', who: 0, text: '' }); upd(true); }),
      btn('+ Sound effect', () => { panel.balloons.push({ type: 'sfx', text: 'CLANG' }); upd(true); })));
}

function captionSection(panel) {
  const inp = h('input', { type: 'text', value: panel.caption || '', placeholder: 'Monday. Bay Ridge. 7:42 a.m.', maxlength: 220 });
  inp.addEventListener('input', () => { panel.caption = inp.value; upd(); });
  return sec('Caption', inp);
}

function animalSection(panel) {
  panel.animals ||= [];
  const slots = panel.location ? slotsOf(panel.location) : [];
  const rows = panel.animals.map((a, i) => h('div.item.inline',
    field('Animal', searchSelect(animalGroups(), a.kind, v => { a.kind = v; upd(); }, { placeholder: 'Search animals…', label: 'Animal' }), { cls: 'grow' }),
    slots.length ? field('Slot', select(slots.map(id => ({ id, label: label(id) })), a.slot || '', v => { if (v) a.slot = v; else delete a.slot; upd(); }, { none: 'Auto' })) : '',
    itemTools(panel.animals, i, () => upd(true))));
  return sec(`Animals (${panel.animals.length})`, ...rows, btn('+ Animal', () => { panel.animals.push({ kind: 'pigeon', slot: 'right' }); upd(true); }));
}

function setSection(panel) {
  panel.set ||= [];
  const slots = panel.location ? slotsOf(panel.location) : [];
  if (!panel.location) return sec('Set dressing', h('p.hint', 'Classic scenes come furnished. Switch to a location to place props.'));
  const rows = panel.set.map((d, i) => h('div.item.inline',
    field('Prop', searchSelect(propGroups(), d.prop, v => { d.prop = v; upd(); }, { placeholder: 'Search props…', label: 'Prop' }), { cls: 'grow' }),
    field('By', select(slots.map(id => ({ id, label: label(id) })), d.slot || '', v => { if (v) d.slot = v; else delete d.slot; upd(); }, { none: 'Center' })),
    itemTools(panel.set, i, () => upd(true))));
  const first = Object.values(propGroups())[0]?.[0]?.id;
  return sec(`Set dressing (${panel.set.length})`, ...rows, btn('+ Prop in the scene', () => { panel.set.push({ prop: first, slot: 'left' }); upd(true); }));
}

function renderControls() {
  const { story, panel, pi, ni, page } = selected();
  const chars = charMap(story);
  const names = (panel.cast || []).map((m, i) => `${i + 1}. ${whoName(m, chars, i)}`);
  const total = story.pages.reduce((n, p) => n + p.panels.length, 0);
  const flat = story.pages.flatMap((p, a) => p.panels.map((_, b) => [a, b]));
  const at = flat.findIndex(([a, b]) => a === pi && b === ni);
  const go = d => { const t = flat[at + d]; if (t) { S.sel = { page: t[0], panel: t[1] }; vars = []; refreshPanel(); } };
  els.where.replaceChildren(
    btn('‹', () => go(-1), { disabled: at <= 0, title: 'Previous panel' }),
    h('span', h('b', story.title || 'Untitled'), ` · page ${pi + 1}, panel ${ni + 1} of ${page.panels.length}`, page.panels.length > layoutN(page.layout) ? h('em', ' (outside the layout)') : '', h('i', ` · ${at + 1}/${total}`)),
    btn('›', () => go(1), { disabled: at >= flat.length - 1, title: 'Next panel' }),
    btn('Story ›', () => onNavigate('story'), { cls: 'small' }));
  els.controls.replaceChildren(
    placeSection(panel), castSection(panel, story, chars), balloonSection(panel, names), captionSection(panel),
    cameraSection(panel, names), animalSection(panel), setSection(panel),
    h('div.row', btn('Reset this panel', () => { if (!confirm('Clear this panel?')) return; const fresh = newPanel({ id: panel.id }); for (const k of Object.keys(panel)) delete panel[k]; Object.assign(panel, fresh); upd(true); }, { cls: 'danger' })));
}

function describe() {
  const { story, panel } = selected();
  const pool = story.characters.length ? story.characters : S.characters;
  ask('Describe this panel to Claude', `Say what happens: where, when, who, what they say. Claude can use ${pool.length ? pool.map(c => c.name.split(' ')[0]).slice(0, 8).join(', ') + (pool.length > 8 ? '…' : '') : 'extras (add characters to the story to cast them)'}. The panel is replaced; everything is snapped to the catalogue.`,
    'e.g. Late at night at a laundromat in Bushwick. Rachel folds towels while an old man naps in a plastic chair. She says: "Is this your sock?"',
    async txt => {
      try {
        const raw = await describePanel(txt, pool, panel, panel.location ? slotsOf(panel.location) : []);
        applyPanelJSON(raw);
        status('Claude composed the panel.', 'ok');
      } catch (e) { if (e.dry) return; throw e; }
    });
}

// Replace the selected panel with a (sanitized) panel JSON. Exported for the test hooks.
export function applyPanelJSON(raw) {
  const { story, panel } = selected();
  const pool = story.characters.length ? story.characters : S.characters;
  const chars = { ...charMap(story), ...Object.fromEntries(pool.map(c => [c.id, c])) };
  const p = sanitizePanel(raw, chars, panel);
  p.id = panel.id;
  for (const k of Object.keys(panel)) delete panel[k];
  Object.assign(panel, p);
  for (const m of panel.cast) if (typeof m.who === 'string' && !m.who.startsWith('extra:')) embed(story, m.who);
  vars = [];
  upd(true);
  return panel;
}

export function refreshPanel() {
  if (!root) return;
  renderControls();
  renderPreview();
}

export function mountPanel(el, nav) {
  root = el; onNavigate = nav;
  els.where = h('div.where');
  els.frame = h('div.bigframe');
  els.vars = h('div.vars');
  els.controls = h('div.pcontrols');
  root.replaceChildren(h('div.ptab',
    h('div.pprev', h('div.sticky', els.where, h('div.panelbox', els.frame),
      h('div.varhead', h('span.kicker', 'Variations'), h('span.hint', 'Same panel, other seeds. Click one to use it.')), els.vars,
      h('div.row', btn('Describe to Claude…', describe, { cls: 'claude primary' }), btn('Reseed', () => { selected().panel.seed = randomSeed(); upd(true); })))),
    els.controls));
  refreshPanel();
}
