# mundane-archetypes

**Mundane Archetypes: a canon of ordinary rites.** A graphic novel of everyday life in Brooklyn and New York City, published with GitHub Pages at <https://crumplabsandbox.github.io/mundane-archetypes/>.

The book sorts ordinary experience into a taxonomy of 12 Orders and 72 Archetypes (The Pat-Down, The Platform Lean, The Fridge Stare, The Hold Music…). Each archetype has a fixed rite and 14 observances of it in different lives: 1,008 captioned panels. Twenty-four invented New Yorkers recur, and each one's twelve panels read in time order as a single day.

Three ways to read it:

- **The Canon** — by archetype: the taxonomy, each rite, its fourteen observances.
- **The Lives** — by person: one day as twelve archetypal stations.
- **The Hours** — by the clock: every observance from 4 a.m. around to 4 a.m.

Everything is fiction. See the Colophon page on the site.

## How it works

A static site with no build step. Panels are not images: each is an SVG drawn in the browser from a short record.

```
index.html, css/style.css
js/app.js            views and routing
js/panel.js          one experience record -> one SVG panel
js/ink.js            drawing primitives, palette, sky, weather, seeded random
js/figure.js         people (poses, looks, clothing) and animals
js/props.js          objects (coffee, keys, granny cart, …)
js/scenes/*.js       places (subway car, bodega, stoop, kitchen, …)
data/taxonomy.js     the 12 Orders and 72 Archetypes
data/people.js       the 24 recurring people
data/exp-A..D.js     the 1,008 observances
dev/                 contracts and tools for adding scenes and text
```

An observance looks like this:

```js
{ a: 'II.4', t: '07:42', h: 'Sunset Park', w: 'marisol',
  x: 'Marisol holds the pole of the R with two fingers, coffee in the other hand…',
  v: { scene: 'subwaycar', pose: 'reach', prop: 'coffee', crowd: 3, sign: 'R' } }
```

## The Studio

`studio.html` lets visitors make their own pages with the same drawing engine: build characters (or start from the book's 24 people), compose panels (location, time, weather, cast, poses, props, animals, camera, balloons), and lay them out as comic pages. Stories autosave in the browser and export as JSON, PNG pages or print/PDF. Each step can also be described in words to Claude, using the visitor's own Anthropic API key (kept in their browser's localStorage only) or a proxy URL; every dropdown works without one. Code: `js/studio/*.js`, `css/studio.css`; contract in `dev/STUDIO.md`.

Test hooks: `studio.html?demo=1` loads a demo story, `&test=1` runs a JSON round trip and PNG export, `&uitest=1` drives the controls, `?dry=panel` shows a Claude request without sending it.

The Studio draws from a shared library: 535 named NYC locations built on 97 set bases (`js/sets/`), 846 objects (`js/props/`), 210 animals (`js/animals/`), and character looks with 40 hair styles, 21 kinds of headwear, 16 tops, 15 outer layers, 20 accessories, 12 expressions and 11 poses (`js/figure.js`). `js/stage.js` composes a story panel from a set, a cast, a camera shot and balloons; `js/catalog.js` lists every option for the dropdowns and for Claude.

## Working on it

```sh
python3 -m http.server 8765          # serve the repo root
node dev/validate.mjs                # check every observance against dev/vocab.json
open "http://localhost:8765/dev/gallery.html?scene=kitchen&kinds=stove,sink,fridge"
```

`dev/SCENES.md` is the drawing contract for scenes and props. `dev/CONTENT.md` is the brief for writing observances. `dev/vocab.json` is the fixed vocabulary both sides share.
