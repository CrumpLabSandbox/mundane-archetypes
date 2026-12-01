# Studio architecture (v2)

The Studio lets a visitor build characters, compose panels and assemble short stories, by
dropdowns or by describing what they want to Claude. Everything is drawn by the same engine
as the book. This file is the shared contract. `dev/SCENES.md` still describes the drawing
style and the context object `c`; read it too.

```
js/ink.js            primitives (unchanged API)
js/figure.js         people: look v2, poses, arms, expressions, RECORD hook
js/props.js          PROPS registry = core props + js/props/*.js
js/animals.js        ANIMALS registry = js/animals/*.js ; animal() draws from it
js/sets/*.js         set bases + named NYC locations (the 400 scenes)
js/stage.js          composes a story panel: set + cast + camera + balloons
js/catalog.js        every option list (for dropdowns and for Claude's prompt)
js/studio/*.js       the Studio app (characters, panels, story, export, Claude)
```

Units everywhere: a standing adult is 100 tall; panels are 400 x 300.

---

## 1. Character look v2

A look is a plain JSON object. Every field is optional; `normalize(look)` in figure.js fills
defaults and maps legacy (v1) fields, so the book's existing people keep working.

| field | values |
|---|---|
| `age` | `baby toddler child preteen teen young adult middle elder old` (v1 had baby child teen adult elder) |
| `build` | `slight slim average athletic broad heavy round lanky` |
| `height` | `short average tall` |
| `skin` | hex; presets `SKIN12` (12 tones, light to deep) |
| `hair` | style id, 40 styles: v1 `long bob bun pony afro braids curly locs short buzz bald` plus `fade high-top cornrows twists bantu-knots puff pigtails space-buns top-knot high-pony side-part slick-back pompadour mohawk mullet bowl crop wavy shag pixie undercut receding comb-over shoulder waist-length dreadlocks-up french-braid half-up headband-hair` (the agent may rename a few but must reach 40) |
| `hairC` | hex; presets `HAIR14` |
| `headwear` | `none cap cap-back beanie bucket fedora hat hardhat hijab turban kufi kippah wrap durag beret hood helmet bandana sunhat chef visor` (v1 put cap/beanie/hijab/wrap/hat/kufi/kippah/hood in `hair`; normalize moves them) |
| `headC` | hex for headwear (v1 used `cloth`) |
| `facial` | `none stubble mustache goatee beard long-beard chinstrap sideburns` (v1 `beard: true` → `beard`) |
| `eyewear` | `none round square cat-eye sunglasses reading` (v1 `glasses: true` → `round`) |
| `topKind` | `tee longsleeve tank polo buttonup blouse sweater turtleneck hoodie sweatshirt jersey blazer tunic kurta dress uniform` |
| `top` | hex colour of the top (same name as v1) |
| `pattern` | `solid stripes check dots floral camo colorblock` |
| `botKind` | `pants jeans shorts skirt long-skirt sweatpants leggings overalls cargo` (a `dress` top hides the bottom) |
| `bot` | hex (v1 name) |
| `outer` | `none coat puffer trench raincoat peacoat denim-jacket leather-jacket cardigan fleece parka hi-vis apron lab-coat robe` |
| `outerC` | hex |
| `shoeKind` | `sneakers high-tops boots work-boots heels flats sandals loafers slippers rain-boots barefoot` |
| `shoe` | hex (v1 name) |
| `acc` | array, any of `earrings hoops necklace chain watch scarf tie bowtie crossbody tote backpack headphones earbuds mask lanyard bracelets gloves nose-ring tattoos pin` |
| `cloth` | accent hex (bags, scarf, tie; v1 name) |
| `g` | `f m x` — only used to bias random looks |

Wear presets (v1 `applyWear`) still exist: `scrubs vest apron whites suit coat uniform hoodie pajamas robe backpack headphones` set the v2 fields.

A **character** (what the builder saves and exports):

```json
{ "id": "c_marisol", "name": "Marisol Vega", "age": 34, "pronouns": "she/her",
  "hood": "Sunset Park", "role": "Home health aide", "bio": "…",
  "look": { "age": "adult", "build": "average", "skin": "#cf9a6c", "hair": "pony", … },
  "v": 2 }
```

## 2. person() v2

`person(look, { x, y, s, pose, arm, arm2, face, carry, expression })` — as v1, plus:

- `pose`: v1 `stand walk sit bend lean crouch` plus `run kneel sitfloor lie reach`.
- `arm`/`arm2`: v1 `down back low fwd out up mouth lap push hip hang` plus `wave point phone` (held to the ear) `crossed pockets hold` (both hands forward, as if holding something with two hands) `hug`.
- `expression`: `neutral smile grin frown sad angry surprised tired laugh talk shout worried` (drawn on front and side heads; the back view ignores it).
- `RECORD` (exported object `{ on: false, list: [] }`): while `RECORD.on`, every `person()` call pushes
  `{ look, head: [x, y], r, feet: [x, y], h, face, pose }` in the coordinates of the caller (the
  panel's 400 x 300 space, because scenes do not nest transforms around people), where `head`
  is the head centre, `r` its drawn radius and `h` the drawn height of the figure. The stage
  uses it to point speech balloons and aim the camera.

## 3. Props registry

`PROPS[name] = { w, h, grip, ground?, cat, label?, draw(o) }`, origin bottom-centre, y up negative
(see props.js header). Category files `js/props/<cat>.js` export `default { name: {...} }`;
props.js merges them and stamps `cat`. Names are lower-case, hyphenated, unique across all files
(`bagel`, `chopped-cheese`, `fire-hydrant`). Target ~750 in total. A prop may honour `o.color`.

## 4. Animals registry

`ANIMALS[name] = { family, w, h, fly?, draw(o) }` drawn facing right, feet (or belly, for fish and
snakes) at (0,0), in the same units (a pigeon is about 12 tall, a Labrador about 38, a horse 160).
`o.color` recolours where it makes sense, `o.pose` may be `stand sit lie walk run fly perch swim`
(an animal ignores poses it lacks). `animal(kind, x, y, s, color, flip)` in figure.js keeps its v1
signature and draws from the registry (v1 kinds `dog cat pigeon rat` must still exist). Target 200.

## 5. Sets and named locations (the scenes)

A **set base** draws an empty place and tells the stage where people can stand. A **location**
is a named, specific NYC place built from a base with options. `js/sets/<group>.js`:

```js
export const bases = {
  'deli-counter': {
    label: 'Deli counter',
    draw(c) {            // c as in SCENES.md, plus c.opts (location opts + panel overrides)
      return {
        back:  '<svg…>',  // everything behind people (walls, sky, shelves, ambient staff)
        front: '<svg…>',  // optional: drawn over people (counter front, pole, railing, rain via precip(c))
        slots: {          // where cast members stand; feet position and scale
          left:   { x: 120, y: 268, s: 1.9 }, center: { x: 200, y: 270, s: 1.95 }, right: { x: 285, y: 268, s: 1.9 },
          'back-left': { x: 110, y: 200, s: 1.3 }, 'back-center': {…}, 'back-right': {…},
          'seat-1': { x: 160, y: 262, s: 1.8, seat: true }, …   // optional seated positions (feet of a seated figure)
          'behind-counter': { x: 230, y: 250, s: 1.7, cut: 205 }, // optional named extras; cut = y above which the figure shows (counter top)
        },
        crowd: [ { x, y, s, seat?, face?, pose?, cut? }, … ],   // spots for background extras, far to near
      };
    },
  },
};
export const locations = [
  { id: 'bay-ridge-deli', name: 'Corner deli, Fifth Avenue', hood: 'Bay Ridge', borough: 'Brooklyn',
    base: 'deli-counter', opts: { sign: 'FIFTH AVE DELI', palette: 'red' }, tags: ['food', 'shop'] },
];
```

Rules: every base provides `left center right back-left back-center back-right`. Indoors set
`c.noTint = true` when lit the same at all hours. Outdoors use `sky()` and put `precip(c)` in
`front`. Draw no cast; ambient people (a cashier, distant walkers) are allowed in `back` unless
`c.o.ambient === false`. Respect `c.o.crowd` by returning more `crowd` spots (the stage fills
them). Location `opts` are free-form per base (sign text, palette, variant flags) and the base
must give every opt a default. Each base should support 4–6 distinct locations that look
clearly different (signage, colour, furniture, layout flags), not just renamed.

## 6. Story panel

```json
{ "id": "p1",
  "location": "bay-ridge-deli",                 // or a legacy book scene: { "scene": "kitchen", "kind": "stove" }
  "t": "07:42", "wx": "rain", "seed": 18342,
  "camera": { "shot": "medium", "focus": 0, "angle": "eye" },
  "cast": [
    { "who": "c_marisol", "slot": "center", "pose": "stand", "arm": "fwd", "face": 1, "prop": "coffee", "expression": "tired" },
    { "who": { "look": { … } }, "slot": "behind-counter", "pose": "stand", "face": -1, "expression": "smile" },
    { "who": "extra:m-elder", "slot": "back-right" }
  ],
  "animals": [ { "kind": "cat", "slot": "right" } ],
  "set": [ { "prop": "newspaper", "slot": "left" } ],
  "crowd": 1,
  "balloons": [
    { "type": "speech", "who": 1, "text": "The usual?" },
    { "type": "speech", "who": 0, "text": "The usual." }
  ],
  "caption": "Monday. Bay Ridge."
}
```

- `camera.at` `[x, y]` or `camera.animal` (index) aims the camera at a point or an animal instead of a cast member.
- `set[]` items take `dx`, `dy`, `scale` and `flip`.
- `camera.shot`: `wide medium close extreme-close over-shoulder`; `focus` is a cast index;
  `angle`: `eye low high` (approximated by where the frame sits vertically).
- `balloons[].type`: `speech thought whisper shout caption sfx`; `who` is a cast index
  (ignored for `caption` and `sfx`).
- `water`: optional `{ y }`, floodwater up to that line (scene units, 300 = bottom edge).
- `glare`: optional `{ x, y }`, a low sun at that point (scene units) washing out the frame.
- `rays`: optional `{ angle }`, soft beams of sunlight slanting through trees.
- `mood`: optional; `memory` draws the panel faded and warm with a soft vignette (flashbacks); `imagined` draws it cool and pale with a dashed border (what might happen).
- `seed` drives every random choice; the Studio's "reseed" button changes only the seed.

## 7. Story

```json
{ "v": 2, "title": "…", "author": "…", "characters": [ …characters… ],
  "pages": [ { "layout": "3-tier", "panels": [ …story panels… ] } ] }
```

Page layouts: `splash` (1), `two-tier` (2), `big-bottom` (2), `banner-2` (3), `two-banner` (3), `banner-3` (4), `three-tier` (3), `grid-4` (2x2), `l-shape` (3),
`five` (2+1+2), `six` (3x2), `strip-3` (one row of 3).

## 8. Claude

The Studio calls Claude from the browser with the official SDK (`@anthropic-ai/sdk` from jsDelivr,
`dangerouslyAllowBrowser: true`). Settings hold either the visitor's API key (localStorage only)
or a proxy URL (a future Cloudflare Worker; used as `baseURL`). Default model `claude-opus-5-5`.
The system prompt is built from `js/catalog.js` (all option lists) and is cached; Claude
answers with JSON matching the character or panel schema (structured outputs), and the Studio
snaps any unknown names to the nearest catalogue entry before drawing.
