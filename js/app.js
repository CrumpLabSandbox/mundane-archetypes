// app.js — the book: cover, canon, archetype pages, lives, hours, colophon.
import { DEFS, P, PAPER, rect, line, hash, rng, mix } from './ink.js';
import { renderPanel } from './panel.js';
import { person } from './figure.js';
import { ORDERS, ARCHETYPES } from '../data/taxonomy.js';
import PEOPLE from '../data/people.js';
import A from '../data/exp-A.js';
import B from '../data/exp-B.js';
import C from '../data/exp-C.js';
import D from '../data/exp-D.js';
import { track } from './track.js';

// ---- data -----------------------------------------------------------------
const ORDER = Object.fromEntries(ORDERS.map(o => [o.n, o]));
const ARCH = Object.fromEntries(ARCHETYPES.map(a => [a.id, a]));
const rank = Object.fromEntries(ARCHETYPES.map((a, i) => [a.id, i]));
const EXP = [], byArch = {}, byWho = {}, byId = {};
for (const e of [...A, ...B, ...C, ...D].filter(e => ARCH[e.a]).sort((x, y) => rank[x.a] - rank[y.a])) {
  const list = (byArch[e.a] ||= []);
  const x = { ...e, id: `${e.a}.${String(list.length + 1).padStart(2, '0')}` };
  list.push(x); EXP.push(x); byId[x.id] = x;
  if (x.w && PEOPLE[x.w]) (byWho[x.w] ||= []).push(x);
}
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const DAY0 = 4 * 60; // the book's day runs 4 a.m. to 4 a.m.
const dayPos = t => (mins(t) - DAY0 + 1440) % 1440;
const byDay = (x, y) => dayPos(x.t) - dayPos(y.t);
const fmt = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const hourName = h => `${h % 12 || 12} ${h < 12 ? 'a.m.' : 'p.m.'}`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const oc = id => `--oc:${ORDER[id.split('.')[0]].color}`;
const PIDS = Object.keys(PEOPLE);

// ---- pieces ---------------------------------------------------------------
function panel(e, o = {}) {
  const a = ARCH[e.a], who = e.w && PEOPLE[e.w];
  const tag = `${fmt(e.t)} · ${esc(e.h)}` + (who && o.who !== false ? ` · <a href="#/life/${e.w}">${esc(who.name)}</a>` : '');
  return `<figure class="panel ${o.cls || ''}" ${o.span ? `style="grid-column:span ${o.span}"` : ''} id="p-${e.id}">`
    + `<div class="art" data-id="${e.id}"></div><div class="tag">${tag}</div>`
    + (o.arch !== false ? `<a class="arch" style="${oc(e.a)}" href="#/a/${e.a}">${e.a} · ${esc(a.name)}</a>` : '')
    + `<figcaption>${esc(e.x)}</figcaption></figure>`;
}

// Break n panels into rows on a 12-column grid: [{span, cls}]
function layout(n, seed) {
  const r = rng(seed), out = [];
  const T2 = [[6, 6], [7, 5], [5, 7], [8, 4], [4, 8]], T3 = [[4, 4, 4], [3, 4, 5], [5, 4, 3], [6, 3, 3], [3, 3, 6], [4, 4, 4]];
  let left = n, last = 0;
  while (left > 0) {
    let k = left <= 3 ? left : left === 4 ? 2 : r.pick(last === 3 ? [2, 2, 2, 1] : last === 2 ? [3, 3, 2] : [2, 3, 3]);
    if (k === 1 && (left === 2 || last === 1)) k = 2;
    const row = k === 1 ? [12] : r.pick(k === 2 ? T2 : T3);
    row.forEach(span => out.push({ span, cls: 'r' + k }));
    left -= k; last = k;
  }
  return out;
}

function pages(list, seed, o = {}, per = 7) {
  let html = '';
  const total = Math.ceil(list.length / per);
  for (let p = 0; p < total; p++) {
    const chunk = list.slice(p * per, (p + 1) * per), lay = layout(chunk.length, seed + ':' + p);
    html += `<section class="page"><div class="pageno"><span>${esc(o.label || '')}</span><span>page ${p + 1} of ${total}</span></div>`
      + chunk.map((e, i) => panel(e, { ...o, ...lay[i] })).join('') + `</section>`;
  }
  return html;
}

function portrait(id, big) {
  const p = PEOPLE[id], r = rng('por' + id);
  const bg = r.pick([P.sky, P.sand, P.sage, P.pink, P.cream, P.sea, mix(P.mustard, P.cream, 0.5)]);
  const h = big ? 230 : 190, kid = p.look.age === 'child';
  // waist-up: feet fall below the frame, head sits near the top
  return `<svg viewBox="0 0 200 ${h}" role="img" aria-label="${esc(p.name)}"><rect width="200" height="${h}" fill="${bg}"/>`
    + rect(0, h * 0.58, 200, h, mix(bg, P.white, 0.25), { sw: 0 }) + line(0, h * 0.58, 200, h * 0.58, { op: 0.4 })
    + person(p.look, { x: 100, y: h + (kid ? 70 : 95), s: kid ? 2.9 : 2.25, face: 0 }) + `</svg>`;
}

const plateOf = a => byArch[a.id]?.[0] || { id: 'plate' + a.id, t: '09:00', v: a.v };

// ---- views ----------------------------------------------------------------
function cover() {
  const step = Math.max(1, Math.floor(EXP.length / 44)), off = 5;
  const tiles = Array.from({ length: Math.min(44, EXP.length) }, (_, i) => EXP[(off + i * step) % EXP.length]);
  const hoods = new Set(EXP.map(e => e.h)).size;
  return `<div class="cover">`
    + `<div class="title"><p class="kicker">A graphic novel in ${EXP.length.toLocaleString()} panels</p><h1>Mundane Archetypes</h1><p>A canon of ordinary rites, observed in Brooklyn and the City of New York</p></div>`
    + tiles.map(e => `<a class="tile art" data-id="${e.id}" href="#/a/${e.a}" title="${esc(ARCH[e.a].name)}"></a>`).join('')
    + `</div>`
    + `<div class="counts"><div><b>12</b><span>orders</span></div><div><b>${ARCHETYPES.length}</b><span>archetypes</span></div><div><b>${EXP.length.toLocaleString()}</b><span>observances</span></div><div><b>${PIDS.length}</b><span>lives</span></div><div><b>${hoods}</b><span>neighborhoods</span></div></div>`
    + `<div class="prose">
<p class="lede">Nobody’s day is original. The alarm, the pat of the pockets at the door, the lean over the platform edge, the nod, the line, the fold, the scroll, the ceiling at three in the morning: each is performed across this city millions of times a day, every time by someone who believes they are only getting through a Tuesday.</p>
<p>This book treats those acts as rites and sorts them the way a naturalist sorts beetles. There are twelve Orders, from Thresholds to Intervals, and seventy-two Archetypes. Each archetype is given its fixed form, the part that never changes, and then fourteen observances of it in fourteen different lives, one drawn panel apiece: a bus operator from Flatbush, a grandmother in Sunset Park, a fourth grader, a night nurse, a man on an e-bike with somebody’s dinner.</p>
<p>Twenty-four invented New Yorkers recur through the pages. Read the book by archetype and the city is a single ritual with a great many celebrants. Read it by person and a life is one day’s liturgy, twelve stations long. Read it by the clock and you can watch the whole place wake, work, eat, wait and lie awake together.</p>
</div>`
    + `<div class="doors">
<a class="door" href="#/canon"><span class="kicker">Read by form</span><h3>The Canon</h3><p>The taxonomy: twelve Orders, seventy-two Archetypes, each with its rite and its fourteen observances.</p></a>
<a class="door" href="#/lives"><span class="kicker">Read by person</span><h3>The Lives</h3><p>Twenty-four New Yorkers, each told as one day of twelve archetypal stations.</p></a>
<a class="door" href="#/hours"><span class="kicker">Read by the clock</span><h3>The Hours</h3><p>Every observance in the order it happens, from four in the morning around to four in the morning.</p></a>
</div>`;
}

function canon() {
  const table = ORDERS.map(o => `<a class="oh" style="--oc:${o.color}" href="#order-${o.n}"><b>${o.n}</b>${esc(o.name)}</a>`
    + ARCHETYPES.filter(a => a.order === o.n).map(a => `<a style="--oc:${o.color}" href="#/a/${a.id}"><i>${a.id}</i>${esc(a.name)}</a>`).join('')).join('');
  const orders = ORDERS.map(o => `<section class="order" id="order-${o.n}" style="--oc:${o.color}">
<header><span class="num">${o.n}</span><h2>${esc(o.name)}</h2><p>${esc(o.sub)}</p></header>
<div class="plates">` + ARCHETYPES.filter(a => a.order === o.n).map(a =>
    `<a class="plate" href="#/a/${a.id}"><div class="art" data-id="${plateOf(a).id}"></div><span class="id">${a.id}</span><h3>${esc(a.name)}</h3><p>${esc(a.rite)}</p></a>`).join('') + `</div></section>`).join('');
  return `<div class="head"><p class="kicker">The taxonomy</p><h1>The Canon</h1>
<p class="lede">Twelve Orders of mundane experience, six Archetypes in each. An archetype is a thing nearly everyone does, in nearly the same way, without having been taught. Choose one to see its rite and fourteen observances of it.</p></div>
<div class="tablewrap"><div class="table">${table}</div></div>${orders}`;
}

function archetype(id) {
  const a = ARCH[id];
  if (!a) return canon();
  const o = ORDER[a.order], i = rank[id], prev = ARCHETYPES[i - 1], next = ARCHETYPES[i + 1];
  const list = [...(byArch[id] || [])].sort(byDay);
  const hoods = new Set(list.map(e => e.h)).size;
  const pager = `<div class="pager">${prev ? `<a href="#/a/${prev.id}">← ${prev.id} ${esc(prev.name)}</a>` : '<span></span>'}${next ? `<a href="#/a/${next.id}">${next.id} ${esc(next.name)} →</a>` : '<span></span>'}</div>`;
  return `<div class="head"><p class="crumbs"><a href="#/canon">The Canon</a> / <a href="#/canon" data-jump="order-${o.n}">Order ${o.n}: ${esc(o.name)}</a></p></div>
<section class="rite" style="--oc:${o.color}"><div class="seal"><b>${a.id}</b><span>${esc(o.sub)}</span></div>
<div class="body"><h1>${esc(a.name)}</h1><p class="form">${esc(a.rite)}</p>
<p class="meta">${list.length} observances · ${hoods} neighborhoods · ${list.length ? `${fmt(list[0].t)} to ${fmt(list[list.length - 1].t)}` : ''}</p></div></section>`
    + pages(list, id, { arch: false, label: `${a.id} ${a.name}` }) + pager;
}

function lives() {
  return `<div class="head"><p class="kicker">Read by person</p><h1>The Lives</h1>
<p class="lede">Twenty-four invented New Yorkers. Each appears in twelve archetypes; put in order, the twelve make one ordinary day.</p></div>
<div class="people">` + PIDS.map(id => {
    const p = PEOPLE[id];
    return `<a class="card" href="#/life/${id}"><div class="por">${portrait(id)}</div><h3>${esc(p.name)}</h3><p>${esc(p.role)}<span>${p.age} · ${esc(p.hood)}</span></p></a>`;
  }).join('') + `</div>`;
}

function life(id) {
  const p = PEOPLE[id];
  if (!p) return lives();
  // a person's day starts at their own First Alarm when they have one (some wake before 4 a.m.)
  const wake = (byWho[id] || []).find(e => e.a === 'I.1'), start = wake ? mins(wake.t) : DAY0;
  const at = e => (mins(e.t) - start + 1440) % 1440;
  const list = [...(byWho[id] || [])].sort((x, y) => at(x) - at(y)), i = PIDS.indexOf(id), prev = PIDS[i - 1], next = PIDS[i + 1];
  const hrs = Array.from({ length: 25 }, (_, k) => `<i class="hr" style="left:${(k / 24) * 100}%"><span>${((k + 4) % 24) % 12 || 12}${(k + 4) % 24 < 12 ? 'a' : 'p'}</span></i>`).join('');
  const dots = list.map(e => `<a class="dot" style="left:${(dayPos(e.t) / 1440) * 100}%;${oc(e.a)}" href="#p-${e.id}" data-jump="p-${e.id}" title="${fmt(e.t)} ${esc(ARCH[e.a].name)}">${e.a.split('.')[0]}</a>`).join('');
  const stations = list.map(e => `<li><a style="${oc(e.a)}" href="#/a/${e.a}"><i>${fmt(e.t)}</i>${esc(ARCH[e.a].name)}</a></li>`).join('');
  return `<div class="head"><p class="crumbs"><a href="#/lives">The Lives</a></p></div>
<section class="life"><div class="por">${portrait(id, true)}</div><div class="body"><p class="kicker">${p.age} · ${esc(p.hood)} · ${esc(p.role)}</p><h1>${esc(p.name)}</h1><p class="bio">${esc(p.bio)}</p></div></section>
<section class="liturgy"><h2>The day, in ${list.length} stations</h2><div class="clock">${hrs}${dots}</div><ol class="stations">${stations}</ol></section>`
    + pages(list, 'life' + id, { who: false, label: p.name }, 6)
    + `<div class="pager">${prev ? `<a href="#/life/${prev}">← ${esc(PEOPLE[prev].name)}</a>` : '<span></span>'}${next ? `<a href="#/life/${next}">${esc(PEOPLE[next].name)} →</a>` : '<span></span>'}</div>`;
}

let hourFilter = null;
function hours() {
  const order = Array.from({ length: 24 }, (_, k) => (k + 4) % 24);
  const inHour = h => EXP.filter(e => +e.t.slice(0, 2) === h && (!hourFilter || e.a.split('.')[0] === hourFilter)).sort(byDay);
  const all = h => EXP.filter(e => +e.t.slice(0, 2) === h);
  const max = Math.max(1, ...order.map(h => all(h).length));
  const histo = order.map(h => `<a href="#hour-${h}" data-jump="hour-${h}" title="${hourName(h)}: ${all(h).length}">` + ORDERS.map(o => {
    const n = all(h).filter(e => e.a.split('.')[0] === o.n).length;
    return n ? `<i style="--oc:${o.color};height:${(n / max) * 186}px;${hourFilter && hourFilter !== o.n ? 'opacity:.18' : ''}"></i>` : '';
  }).join('') + `</a>`).join('');
  const chips = `<button class="${hourFilter ? '' : 'on'}" data-order="">All orders</button>` + ORDERS.map(o => `<button class="${hourFilter === o.n ? 'on' : ''}" style="--oc:${o.color}" data-order="${o.n}">${o.n} ${esc(o.name)}</button>`).join('');
  const secs = order.map(h => {
    const list = inHour(h);
    return list.length ? `<section class="hour" id="hour-${h}"><h2>${hourName(h)}<span>${list.length} observance${list.length > 1 ? 's' : ''}</span></h2><div class="tiles">${list.map(e => panel(e)).join('')}</div></section>` : '';
  }).join('');
  return `<div class="head"><p class="kicker">Read by the clock</p><h1>The Hours</h1>
<p class="lede">All ${EXP.length.toLocaleString()} observances in the order a day delivers them. The bars count what the city is doing each hour, coloured by Order.</p></div>
<div class="histo">${histo}</div><div class="histo-x">${order.map(h => `<span>${h % 12 || 12}${h < 12 ? 'a' : 'p'}</span>`).join('')}</div>
<div class="chips">${chips}</div>${secs}`;
}

function about() {
  return `<div class="head"><p class="kicker">How this was made</p><h1>Colophon</h1></div><div class="prose">
<p><b>Mundane Archetypes</b> is an attempt to draw the structure of ordinary life: to name the small acts that most people perform most days, sort them into a taxonomy, and show each one happening in many different lives across Brooklyn and the rest of New York City.</p>
<p>It is fiction. The twenty-four recurring people are invented, as is every anonymous figure, and any resemblance to a real person is a coincidence. The neighborhoods, train lines and avenues are real. Shop names are made up. This is a portrait built from common knowledge of how the city runs, and it is no substitute for the testimony of the people who live there.</p>
<p>The ${EXP.length.toLocaleString()} captions and the taxonomy were written with Claude, an AI model made by Anthropic, working to a brief. No panel is a stored image: each is drawn in the browser by code, from a short instruction (place, hour, weather, posture, object, company), in flat colour and a single ink line. The same instruction always draws the same panel.</p>
<p>Page views are counted with GoatCounter, which sets no cookies and collects nothing personal; the totals are public on the <a href="#/stats">Stats</a> page.</p>
<p>The source is on <a href="https://github.com/CrumpLabSandbox/mundane-archetypes">GitHub</a>.</p></div>`;
}

// ---- router ---------------------------------------------------------------
const main = document.getElementById('main');
document.getElementById('defs').innerHTML = DEFS;
const io = new IntersectionObserver(entries => {
  for (const en of entries) if (en.isIntersecting) {
    const el = en.target, e = byId[el.dataset.id] || ARCHETYPES.map(plateOf).find(x => x.id === el.dataset.id);
    io.unobserve(el);
    if (e) el.innerHTML = renderPanel(e);
  }
}, { rootMargin: '500px' });

function route(jump) {
  const [, view = '', arg = ''] = location.hash.split('/');
  // count the view under a plain path; re-renders of the same view (filters) are not counted again
  if (jump !== false) track('/' + [view, arg].filter(Boolean).map(decodeURIComponent).join('/'), view ? `${view}${arg ? ' ' + decodeURIComponent(arg) : ''}` : 'cover');
  if (view === 'stats') {
    main.innerHTML = '<p class="loading">Counting…</p>';
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === 'stats'));
    document.title = 'Stats · Mundane Archetypes';
    scrollTo(0, 0);
    import('./stats.js').then(m => m.stats(main, { ARCHETYPES, PEOPLE }));
    return;
  }
  if (view === 'stories' || view === 'story') {
    main.innerHTML = '<p class="loading">Drawing the pages…</p>';
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === 'stories'));
    document.title = 'Stories · Mundane Archetypes';
    if (jump !== false) scrollTo(0, 0);
    import('./stories.js').then(m => view === 'stories' ? m.shelf(main) : m.reader(main, decodeURIComponent(arg)));
    return;
  }
  const html = view === 'canon' ? canon() : view === 'a' ? archetype(decodeURIComponent(arg)) : view === 'lives' ? lives()
    : view === 'life' ? life(arg) : view === 'hours' ? hours() : view === 'about' ? about() : cover();
  main.innerHTML = html;
  main.querySelectorAll('.art[data-id]').forEach(el => io.observe(el));
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (view === 'a' ? 'canon' : view === 'life' ? 'lives' : view)));
  const target = jump && document.getElementById(jump);
  if (target) target.scrollIntoView(); else if (jump !== false) scrollTo(0, 0);
  document.title = (view === 'a' && ARCH[decodeURIComponent(arg)] ? ARCH[decodeURIComponent(arg)].name + ' · ' : view === 'life' && PEOPLE[arg] ? PEOPLE[arg].name + ' · ' : '') + 'Mundane Archetypes';
}

let pendingJump = null;
addEventListener('hashchange', () => {
  if (!location.hash.startsWith('#/') && location.hash.length > 1) return; // in-page anchor
  route(pendingJump); pendingJump = null;
});
main.addEventListener('click', ev => {
  const j = ev.target.closest('[data-jump]');
  if (j) {
    const id = j.dataset.jump, here = document.getElementById(id);
    ev.preventDefault();
    if (here) here.scrollIntoView({ behavior: 'smooth' });
    else { pendingJump = id; location.hash = j.getAttribute('href'); }
    return;
  }
  const anchor = ev.target.closest('a[href^="#order-"]');
  if (anchor) { ev.preventDefault(); document.getElementById(anchor.getAttribute('href').slice(1))?.scrollIntoView({ behavior: 'smooth' }); return; }
  const chip = ev.target.closest('.chips button');
  if (chip) { hourFilter = chip.dataset.order || null; const y = scrollY; route(false); scrollTo(0, y); }
});
route();
