# Brief for set illustrators

You are drawing **set bases** and **named NYC locations** for the Studio: the backgrounds that
visitors put their own characters into. Read, in order:

1. `dev/STUDIO.md` §5 (the set contract) and §6 (how a story panel uses it).
2. `dev/SCENES.md` (style, the context `c`, lighting with `c.lit` / `c.glow` / `c.hole` / `pool`, weather).
3. `js/sets/reference.js` (the reference base `avenue-block`: follow its conventions for slots, crowd spots, front layer, night).
4. `js/stage.js` (how slots, crowd, cast, camera and balloons are composed) and `js/ink.js`.
5. Skim one or two finished book scenes in `js/scenes/` (e.g. `transit.js`, `shops.js`, `home.js`) for the level of detail expected.
   You may copy helper ideas from them into your own file; do not import from or edit them.

Rules:
- Your file exports `bases` and `locations` exactly as in STUDIO.md §5. Base ids are global: prefix nothing, but keep them specific (`bodega-interior`, not `store`).
- A base draws **no cast**. It returns `slots` with at least `left center right back-left back-center back-right`
  (feet positions and scales; near figures about s 1.7–2.0, back ones 1.2–1.5), plus place-specific slots (seats with `seat: true`,
  `behind-counter` with `cut` at the counter top, `at-window`, `in-doorway`…), and `crowd` spots (far to near, 8–10 of them) so
  `crowd` 0–3 fills naturally. Leave the central band x 120–280, y 120–280 clear enough for people to read.
- Anything that should overlap people goes in `front` (counter fronts, poles, railings, foreground furniture, a tree canopy, `precip(c)`).
- Every option a location passes in `opts` has a default in the base. Locations of one base must look clearly different:
  signage text, palette, layout flags, furniture, window views. Use real NYC neighbourhoods and real public places (parks,
  bridges, stations, streets); invent business names; no real brands or logos.
- Indoors lit the same all day: set `c.noTint = true` (but show the hour in windows). Outdoors: `sky()`, weather on the ground,
  `precip(c)` in `front`, lamps and lit windows after dark.
- Props from `js/props.js` (`prop(name, x, y, s)`) and animals (`animal(kind, …)` from `js/figure.js`) may dress a set; check the
  name exists in `PROPS` first, since the object library is still being drawn by others (fall back to your own drawing).

Checking:
- A server runs at http://localhost:8765. `dev/stage.html?location=<id>` renders one location with a test cast across camera
  shots, times and weather; `dev/stage.html?all=1&cols=4` renders every location. Screenshot with
  `dev/shot.sh "dev/stage.html?location=<id>" /abs/out.png 1500 1250` and Read the PNG. Also check slots by placing the cast in
  each one (write a small scratch page or node script if useful).
- `node --input-type=module -e "import('./js/sets/index.js').then(m=>console.log(m.LOCATIONS.length))"` must stay error-free,
  with no "duplicate" or "unknown base" warnings, at every save: the Studio imports your file live.
- Work base by base; save after each one.
