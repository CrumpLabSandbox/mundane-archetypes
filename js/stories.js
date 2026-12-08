// stories.js — the Stories section: published stories (data/stories/*.json), read as comic pages.
// Loaded on demand by app.js, so the book itself never pays for the Studio's drawing engine.

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let INDEX = null;
const CACHE = {};

async function index() {
  if (!INDEX) INDEX = await fetch('data/stories/index.json').then(r => r.json());
  return INDEX;
}
async function story(id) {
  if (!CACHE[id]) {
    const meta = (await index()).find(s => s.id === id);
    if (!meta) return null;
    CACHE[id] = { meta, data: await fetch(`data/stories/${meta.file}`).then(r => r.json()) };
  }
  return CACHE[id];
}
const ctxOf = data => ({ characters: Object.fromEntries((data.characters || []).map(c => [c.id, c])) });

// Draw pages as they come into view: each page is one SVG.
function lazyPages(root, data, id) {
  return import('./studio/pages.js').then(({ composePage }) => {
    const ctx = ctxOf(data);
    const io = new IntersectionObserver(entries => {
      for (const en of entries) if (en.isIntersecting) {
        io.unobserve(en.target);
        const i = +en.target.dataset.page;
        // reaching the last page counts as finishing the story
        if (id && i === data.pages.length - 1) import('./track.js').then(m => m.track('story-finished/' + id, data.title, true));
        try { en.target.innerHTML = composePage(data, i, { ctx, cls: 'comicpage' }); } catch (e) { console.error('page', i, e); }
      }
    }, { rootMargin: '900px' });
    root.querySelectorAll('[data-page]').forEach(el => io.observe(el));
  });
}

export async function shelf(main) {
  const list = await index();
  main.innerHTML = `<div class="head"><p class="kicker">Read a whole walk</p><h1>Stories</h1>
<p class="lede">Short graphic stories drawn with the same pens as the book. Each one is a single ordinary errand, followed from the door to wherever it ends.</p></div>
<div class="shelf">${list.map(s => `<a class="spine" href="#/story/${esc(s.id)}"><div class="scover" data-cover="${esc(s.id)}"></div>
<div class="meta"><h3>${esc(s.title)}</h3>${s.author ? `<p class="by">by ${esc(s.author)}</p>` : ''}<p>${esc(s.blurb || '')}</p><span class="kicker">${s.pages ?? ''}${s.pages ? ' pages' : ''}</span></div></a>`).join('')}</div>
${list.length ? '' : '<p class="lede">Nothing published yet.</p>'}
<p class="studio-note">Make your own in the <a href="studio.html">Studio</a>.</p>`;
  // covers: the first panel of each story
  const [{ renderStory }] = await Promise.all([import('./stage.js')]);
  for (const s of list) {
    const el = main.querySelector(`[data-cover="${CSS.escape(s.id)}"]`), st = await story(s.id);
    const p = st?.data.pages?.[0]?.panels?.[0];
    if (el && p) el.innerHTML = renderStory({ ...p, balloons: [], caption: '' }, ctxOf(st.data), 4 / 3).svg;
  }
}

export async function reader(main, id) {
  const st = await story(id);
  if (!st) { main.innerHTML = `<div class="head"><p class="crumbs"><a href="#/stories">Stories</a></p><h1>Not found</h1></div>`; return; }
  const { meta, data } = st, n = data.pages?.length || 0;
  document.title = `${data.title || meta.title} · Mundane Archetypes`;
  main.innerHTML = `<div class="head"><p class="crumbs"><a href="#/stories">Stories</a></p>
<h1>${esc(data.title || meta.title)}</h1>${data.author ? `<p class="by">by ${esc(data.author)}</p>` : ''}${meta.blurb ? `<p class="lede">${esc(meta.blurb)}</p>` : ''}
<p class="story-tools"><a href="data/stories/${esc(meta.file)}" download>Download the story file</a> · open it in the <a href="studio.html">Studio</a> with Import JSON to remix it</p></div>
<div class="reader">${Array.from({ length: n }, (_, i) => `<div class="pagewrap" data-page="${i}" aria-label="Page ${i + 1}"></div>`).join('') || '<p class="lede">No pages yet.</p>'}</div>`;
  await lazyPages(main, data, id);
}
