// story.js — the Story tab: stories, pages, layouts, panel order, export.
import * as C from '../catalog.js';
import { S, story, newStory, newPanel, saveStories, touch, charMap, clone, uid, embed } from './store.js';
import { h, btn, field, select, status, pickFile, ask, esc } from './ui.js';
import { composePage, layoutN, layoutFor } from './pages.js';
import { downloadStory, downloadPagePNG, downloadAllPNG, printStory, storyJSON } from './export.js';
import { sanitizeStory, sanitizePage } from './validate.js';
import { describePage } from './claude.js';
import { postToLibrary } from './library.js';

let root, els = {}, onNavigate = () => { }, io = null;
const stale = new WeakSet();

const placeName = p => (p.location ? C.LOCATION[p.location]?.name || p.location : p.scene ? `${p.scene}${p.kind ? ' · ' + p.kind : ''}` : '—');
function summary(p, chars) {
  const who = (p.cast || []).map(m => (typeof m.who === 'string' && chars[m.who] ? chars[m.who].name.split(' ')[0] : 'extra')).join(', ');
  const words = (p.balloons || []).find(b => b.text)?.text || p.caption || '';
  return { place: `${placeName(p)} · ${p.t || ''}`, who: who || 'nobody', words };
}

// ---- page previews (lazy) ------------------------------------------------------------
function drawPage(holder) {
  const s = story(), pi = +holder.dataset.page;
  if (!s.pages[pi]) return;
  holder.innerHTML = composePage(s, pi, { ctx: { characters: charMap(s) }, interactive: true, cls: 'comicpage' });
  holder.dataset.drawn = '1';
}
function observe(holder) {
  io ||= new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); requestAnimationFrame(() => drawPage(e.target)); }
  }, { rootMargin: '300px' });
  io.observe(holder);
}

function editPanel(pi, ni) { S.sel = { page: pi, panel: ni }; onNavigate('panel'); }

// ---- render ---------------------------------------------------------------------------
function storyBar() {
  const s = story();
  const pick = select(S.stories.map(x => ({ id: x.id, label: x.title || 'Untitled' })), s.id, v => { S.storyId = v; S.sel = { page: 0, panel: 0 }; saveStories(); render(); }, { label: 'Story' });
  return h('div.storybar',
    field('Story', pick),
    btn('+ New story', () => { const n = newStory(); S.stories.unshift(n); S.storyId = n.id; S.sel = { page: 0, panel: 0 }; saveStories(); render(); status('New story started.'); }),
    btn('Duplicate', () => { const n = clone(s); n.id = uid('s'); n.title = `${s.title} (copy)`; S.stories.unshift(n); S.storyId = n.id; saveStories(); render(); }),
    btn('Delete', () => {
      if (!confirm(`Delete "${s.title}"? This cannot be undone (download it first to keep a copy).`)) return;
      S.stories = S.stories.filter(x => x.id !== s.id); S.storyId = S.stories[0]?.id || null; saveStories(true); render();
    }, { cls: 'danger' }),
    btn('Import JSON', importStory));
}

function exportBar() {
  const s = story();
  return h('div.exportbar', h('span.kicker', 'Export'),
    btn('Story JSON', () => downloadStory(s), { title: 'The whole story with its characters, to re-import later' }),
    btn('PNG of every page', async () => { status('Drawing pages…', 'busy'); try { await downloadAllPNG(s); status('Pages downloaded.', 'ok'); } catch (e) { status('PNG export failed: ' + e.message, 'err'); } }),
    btn('Print / PDF', () => printStory(s), { title: 'One comic page per sheet. Choose "Save as PDF" in the print dialog.' }),
    S.settings.library ? btn('Save to shared library', async () => { try { await postToLibrary('story', storyJSON(s)); status('Sent to the shared library.', 'ok'); } catch (e) { status(e.message, 'err'); } }) : '');
}

function meta() {
  const s = story();
  const t = h('input', { type: 'text', value: s.title || '', maxlength: 120 });
  t.addEventListener('input', () => { s.title = t.value; touch(); els.pages.querySelectorAll('.pagesvg[data-page="0"]').forEach(x => { x.dataset.drawn = ''; observe(x); }); });
  t.addEventListener('change', () => render());
  const a = h('input', { type: 'text', value: s.author || '', maxlength: 80, placeholder: 'Your name' });
  a.addEventListener('input', () => { s.author = a.value; touch(); });
  a.addEventListener('change', () => render());
  const cast = s.characters.length ? s.characters.map(c => c.name).join(', ') : 'none yet: add people to a panel\'s cast';
  return h('div.smeta', field('Title', t, { cls: 'wide' }), field('Author', a), h('p.hint.full', `Characters in this story: ${cast}. Saved automatically in this browser.`));
}

function pageCard(page, pi) {
  const s = story(), chars = charMap(s), n = layoutN(page.layout);
  const holder = h('div.pagesvg', { 'data-page': pi, title: 'Click a panel to edit it' });
  holder.addEventListener('click', e => { const cell = e.target.closest?.('.cell'); if (!cell) return; const ni = +cell.dataset.panel; if (page.panels[ni]) editPanel(pi, ni); else { page.panels.push(newPanel()); touch(); editPanel(pi, page.panels.length - 1); } });
  observe(holder);
  const mv = d => { const j = pi + d; if (j < 0 || j >= s.pages.length) return; [s.pages[pi], s.pages[j]] = [s.pages[j], s.pages[pi]]; touch(); render(); };
  const rows = page.panels.map((p, ni) => {
    const sm = summary(p, chars);
    const pm = d => { const j = ni + d; if (j < 0 || j >= page.panels.length) return; [page.panels[ni], page.panels[j]] = [page.panels[j], page.panels[ni]]; touch(); render(); };
    return h('li', { class: ni >= n ? 'over' : null },
      h('button.plink', { type: 'button', on: { click: () => editPanel(pi, ni) } }, h('b', `${ni + 1}`), h('span', h('i', sm.place), h('span', sm.who), sm.words ? h('q', sm.words) : '')),
      h('div.itools',
        btn('↑', () => pm(-1), { disabled: ni === 0, title: 'Move earlier' }),
        btn('↓', () => pm(1), { disabled: ni === page.panels.length - 1, title: 'Move later' }),
        btn('⧉', () => { const c = clone(p); c.id = uid('p'); page.panels.splice(ni + 1, 0, c); touch(); render(); }, { title: 'Duplicate' }),
        btn('✕', () => { if (!confirm('Delete this panel?')) return; page.panels.splice(ni, 1); touch(); render(); }, { title: 'Delete', cls: 'danger' })));
  });
  const lay = select(C.LAYOUTS, page.layout, v => { page.layout = v; touch(); render(); }, { label: 'Layout' });
  return h('article.pagecard',
    h('header', h('h3', `Page ${pi + 1}`), field('Layout', lay),
      h('div.itools', btn('↑', () => mv(-1), { disabled: pi === 0, title: 'Move page earlier' }), btn('↓', () => mv(1), { disabled: pi === s.pages.length - 1, title: 'Move page later' }),
        btn('⧉', () => { const c = clone(page); c.panels.forEach(p => { p.id = uid('p'); }); s.pages.splice(pi + 1, 0, c); touch(); render(); }, { title: 'Duplicate page' }),
        btn('PNG', async () => { try { await downloadPagePNG(s, pi); } catch (e) { status('PNG export failed: ' + e.message, 'err'); } }, { title: 'Download this page as PNG' }),
        btn('✕', () => { if (!confirm(`Delete page ${pi + 1}?`)) return; s.pages.splice(pi, 1); if (!s.pages.length) s.pages.push({ layout: 'splash', panels: [newPanel()] }); touch(); render(); }, { title: 'Delete page', cls: 'danger' }))),
    h('div.pagebody', holder,
      h('div.plist', h('ol', rows), page.panels.length > n ? h('p.err', `This layout holds ${n}; panels past ${n} are not drawn. Pick a bigger layout or move them.`) : '',
        h('div.row', btn('+ Panel', () => {
          const prev = page.panels[page.panels.length - 1];
          page.panels.push(prev ? { ...newPanel(), location: prev.location, scene: prev.scene, kind: prev.kind, t: prev.t, wx: prev.wx, cast: clone(prev.cast || []).map(m => ({ who: m.who, slot: m.slot })) } : newPanel());
          if (page.panels.length > n) page.layout = layoutFor(page.panels.length);
          touch(); render();
        }), btn('Edit panel 1', () => editPanel(pi, 0), { disabled: !page.panels.length })))));
}

function render() {
  if (!root) return;
  const s = story();
  els.pages = h('div.pages', s.pages.map(pageCard));
  root.replaceChildren(h('div.stab', storyBar(), meta(), exportBar(), els.pages,
    h('div.row.addpage',
      btn('+ Add page', () => { s.pages.push({ layout: 'three-tier', panels: [newPanel()] }); touch(); render(); }),
      btn('Describe a page to Claude…', describeNewPage, { cls: 'claude primary' }))));
}

function describeNewPage() {
  const s = story();
  const pool = s.characters.length ? s.characters : S.characters;
  const lay = h('select'); lay.append(h('option', { value: '' }, 'Let Claude choose'), ...C.LAYOUTS.map(l => h('option', { value: l.id }, l.label)));
  ask('Describe a page to Claude', `A paragraph of what happens; Claude breaks it into panels for a new page${pool.length ? ' using ' + pool.map(c => c.name.split(' ')[0]).slice(0, 8).join(', ') : ''}. You can edit every panel afterwards.`,
    'e.g. Marisol misses the R train by a second. She sits on the bench, sees a pigeon eating a bagel, laughs, then the next train comes and it is packed.',
    async txt => {
      try {
        const raw = await describePage(txt, pool, lay.value);
        const pi = applyPageJSON(raw);
        status(`Claude drew page ${pi + 1}.`, 'ok');
      } catch (e) { if (e.dry) return; throw e; }
    });
  // tuck the layout chooser into the dialog
  const dlg = document.querySelector('dialog.st-dlg:last-of-type .hint');
  dlg?.after(field('Layout', lay));
}

// Append a page from a page JSON (sanitized). Exported for the test hooks.
export function applyPageJSON(raw) {
  const s = story();
  const pool = s.characters.length ? s.characters : S.characters;
  const page = sanitizePage(raw, { ...charMap(s), ...Object.fromEntries(pool.map(c => [c.id, c])) });
  if (!page.panels.length) throw new Error('Claude returned no panels.');
  for (const p of page.panels) for (const m of p.cast) if (typeof m.who === 'string' && !m.who.startsWith('extra:')) embed(s, m.who);
  s.pages.push(page);
  touch(); render();
  return s.pages.length - 1;
}

async function importStory() {
  const txt = await pickFile();
  if (!txt) return;
  try {
    const st = sanitizeStory(JSON.parse(txt));
    S.stories.unshift(st); S.storyId = st.id; S.sel = { page: 0, panel: 0 }; saveStories(true);
    render(); status(`Imported "${st.title}" (${st.pages.length} page${st.pages.length === 1 ? '' : 's'}).`, 'ok');
  } catch (e) { status('Could not import that story: ' + e.message, 'err'); }
}

export function refreshStory() { render(); }
export function mountStory(el, nav) { root = el; onNavigate = nav; render(); }
