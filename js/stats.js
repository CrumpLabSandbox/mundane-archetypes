// stats.js — the Stats page: public view counts per section, archetype, life and story.
import { GC, views } from './track.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = n => (n == null ? '–' : n.toLocaleString());

// Fetch counts a few at a time, filling each row as its number arrives.
async function fill(root) {
  const cells = [...root.querySelectorAll('[data-path]')];
  let i = 0, failed = 0;
  const worker = async () => {
    while (i < cells.length) {
      const el = cells[i++], n = await views(el.dataset.path);
      if (n == null) failed++;
      el.dataset.n = n ?? -1;
      el.querySelector('b').textContent = fmt(n);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  // rank each list and scale its bars to the list's own maximum
  for (const list of root.querySelectorAll('.statlist')) {
    const rows = [...list.children].sort((a, b) => b.dataset.n - a.dataset.n);
    const max = Math.max(1, ...rows.map(r => +r.dataset.n));
    rows.forEach(r => { r.style.setProperty('--w', `${Math.max(0, +r.dataset.n) / max * 100}%`); list.append(r); });
    if (list.dataset.top) rows.slice(+list.dataset.top).forEach(r => r.remove());
  }
  if (failed === cells.length) root.querySelector('.statnote').textContent = 'Counts are not available right now.';
}

const row = (path, label, href) => `<li data-path="${esc(path)}"><a href="${esc(href)}">${esc(label)}</a><b>…</b></li>`;

export async function stats(main, { ARCHETYPES, PEOPLE }) {
  const stories = await fetch('data/stories/index.json').then(r => r.json()).catch(() => []);
  main.innerHTML = `<div class="head"><p class="kicker">Who is reading</p><h1>Stats</h1>
<p class="lede">Page views since counting began. Counted with <a href="https://www.goatcounter.com">GoatCounter</a>: no cookies, nothing personal, and the numbers are public.</p>
<p class="statnote kicker"></p></div>
<div class="statgrid">
<section><h2>Sections</h2><ul class="statlist">
${row('/', 'Cover', '#/')}${row('/canon', 'The Canon', '#/canon')}${row('/lives', 'The Lives', '#/lives')}${row('/hours', 'The Hours', '#/hours')}
${row('/stories', 'Stories', '#/stories')}${row('/studio', 'Studio', 'studio.html')}${row('/about', 'Colophon', '#/about')}${row('/stats', 'Stats', '#/stats')}
</ul></section>
<section><h2>Stories</h2><ul class="statlist">
${stories.map(s => row('/story/' + s.id, s.title, '#/story/' + s.id)).join('')}
${stories.map(s => row('story-finished/' + s.id, s.title + ' (read to the end)', '#/story/' + s.id)).join('')}
</ul></section>
<section><h2>Most-read archetypes</h2><ul class="statlist" data-top="12">
${ARCHETYPES.map(a => row('/a/' + a.id, `${a.id} ${a.name}`, '#/a/' + a.id)).join('')}
</ul></section>
<section><h2>Most-read lives</h2><ul class="statlist" data-top="12">
${Object.entries(PEOPLE).map(([id, p]) => row('/life/' + id, p.name, '#/life/' + id)).join('')}
</ul></section>
</div>
<p class="studio-note">Full dashboard: <a href="${GC}">${GC.replace('https://', '')}</a> (visible if the dashboard is set to public).</p>`;
  fill(main);
}
