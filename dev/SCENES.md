# Drawing contract

Every panel in the Canon is drawn by a scene function from one experience record.
Read `js/ink.js`, `js/figure.js`, `js/props.js`, `js/panel.js` and the reference scene
`js/scenes/subway.js` before writing anything. `dev/vocab.json` is the fixed vocabulary.

## A scene

```js
export const scenes = { bedroom(c) { ...; return svgString; }, ... };
```

- Draw into the box 0,0 – 400,300. Panels are shown at many aspect ratios with the edges
  cropped (`slice`), so keep the hero and the point of the picture inside x 90–310, y 40–270,
  and let background run to every edge.
- Style: flat colour from `P`, one ink line (the helpers add it), no gradients, no filters,
  no text smaller than 4 units. Ligne claire: clean, exact, a little diagrammatic, and
  packed with small true details of New York life (the more specific the better: the
  chain lock, the takeout menus under the door, the MTA yellow strip, the lotto sign).
  Use `shade()`/`pat()` patterns for texture.
- Paint back to front. Return one string.

### The context `c`

| field | meaning |
|---|---|
| `c.r` | seeded random: `r()`, `r.int(a,b)`, `r.range(a,b)`, `r.pick(arr)`, `r.chance(p)`. Use it for every variation so a panel is stable. Never `Math.random`. |
| `c.o` | the options from the record (below). Any may be missing: choose with `c.r`. |
| `c.hero` | the look of the protagonist. Draw with `person(c.hero, {...})`. |
| `c.comp` | companions from `o.with`: `[{kind:'child'|'teen'|'elder'|'adult'|'baby', look}, {kind:'dog'|'cat', color}]`. Draw all of them near the hero (`baby()` at the hero's chest or in a stroller; `animal()` on a leash line). |
| `c.extra(code?)` | a fresh random look for a background person, e.g. `c.extra()`, `c.extra('f-elder')`. |
| `c.t` | `late, dawn, morning, midday, afternoon, dusk, night`. `c.dark` (night/late), `c.dim` (dawn/dusk). |
| `c.T.sky` | `[top, bottom]` sky colours for the hour. Prefer `sky(c,x,y,w,h)` which draws the whole sky incl. weather and a skyline. |
| `c.wx` | `clear, rain, snow, heat, gray`. Outdoor scenes end with `+ precip(c)`. Show weather on people too where easy (umbrella prop in rain). |
| `c.lit(svg)` | draws svg ABOVE the night tint, at full brightness: lamp shades, lit windows, screens, signs. Returns ''. Call it only when `c.dark` (or `c.dim` for street lamps). |
| `c.glow(svg)` | like lit but blended as light (screen). Use `pool(c,cx,cy,rx,ry)` for a soft pool of lamp or screen light. |
| `c.clip(shape, inner)` | clips `inner` to `shape` (e.g. a view through a window, a mirror). |
| `c.noTint = true` | set this in scenes that are artificially lit the same at all hours (subway, a supermarket, an office at work). Otherwise after dark the whole panel is multiplied blue and you add `lit`/`pool` light sources: a dark room with one lamp or one phone glow is exactly right. |

### Options every scene must respect (when they make sense)

- `kind` — the variant, listed per scene in `dev/vocab.json`. A missing kind means pick one with `c.r`.
- `pose` — `stand walk sit bend lean crouch lie reach`. `reach` = standing, one arm up or out to something. `lie` = lying down (bed, couch); draw it yourself with `head()` and blankets or a rotated figure.
- `prop` — the object the moment is about. The hero holds it (`carry`), or it sits where the eye lands. In kitchen/doorway/etc. let it steer the action (dishes → at the sink).
- `crowd` — 0 none, 1 one or two others, 2 several, 3 packed.
- `with` — companions, see `c.comp`.
- `sign` — short text for the sign that names the place (awning, route number, store name, line bullet via `bullet()` in `kit.js`). If missing, invent a plausible one with `c.r` from a list of generic names (no real brands or chains).
- `staff` — true when the hero is the worker in a place that has workers and customers.
- `wx`, `wear`, `who` are handled by the framework (`wear` is already applied to `c.hero`).

### People

`person(look, {x, y, s, pose, arm, arm2, face, carry})` — feet at x,y; an adult is `100*s` tall.
See the header comment in `figure.js`. `face`: 1 right, -1 left, 0 toward us, 2 away.
Seated figures: the seat surface is `32*s` above the feet. `head(look, x, y, view)` draws a head
alone (inside `scaled()`), for mirrors and pillows. Typical sizes: hero 150–210 units tall;
people behind are smaller and higher. Give the hero's body something to do.

### Props

`prop(name, x, y, s)` puts the bottom-centre of the object at x,y. Use the same `s` as the
figures near it. Names are in `dev/vocab.json`; `PROPS[name].w/.h` give its size. Until the
props file is complete an unknown name draws a small box; that is fine, do not draw your own
copies of vocabulary props.

## Checking your work

A server runs at http://localhost:8765 (repo root). Render and look:

```sh
dev/shot.sh "dev/gallery.html?scene=kitchen&kinds=stove,sink,fridge" /abs/path/out.png 1600 1100
```

Gallery parameters are documented at the top of `dev/gallery.html` (`kinds=`, `props=`, `poses=`,
`screens=`, `v={json}`, `cols=`). Each row runs the seven times of day with rotating weather,
crowd and companions. Then Read the PNG and fix what looks wrong: overlaps, floating feet,
figures cropped at the head, illegible night panels, things outside the safe area. Iterate
until every kind reads at a glance as its place. Check the browser has no errors: a scene that
throws shows a flat fallback with the scene name.

Only edit the file you were assigned. Do not run git. Do not edit ink.js, figure.js, panel.js,
props.js or other scene files; if you need something from them that is missing, work around it
in your own file and mention it in your report.
