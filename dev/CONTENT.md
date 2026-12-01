# Writing the observances

The Canon holds 72 archetypes of mundane experience (`data/taxonomy.js`), each with exactly
14 observed instances: 1,008 panels of a graphic novel about ordinary life in Brooklyn and
the rest of New York City. Each instance is one caption box and one drawing instruction.

## The record

```js
{ a: 'II.4', t: '07:42', h: 'Sunset Park', w: 'marisol',
  x: 'Marisol holds the pole of the R with two fingers, coffee in the other hand, eyes closed between 45th and 36th.',
  v: { scene: 'subwaycar', pose: 'reach', prop: 'coffee', crowd: 3, sign: 'R' } },
{ a: 'II.4', t: '17:55', h: 'Jackson Heights, Queens',
  x: 'A man in a paint-flecked sweatshirt hooks one elbow around the pole so both thumbs are free for his phone.',
  v: { scene: 'subwaycar', who: 'm-adult', pose: 'stand', prop: 'phone', crowd: 3, sign: '7' } },
```

- `a` archetype id. `t` 24-hour clock time; spread each archetype across the plausible day and
  night, and use odd exact minutes. `h` neighbourhood; add the borough when it is not Brooklyn.
  About 60% Brooklyn, the rest across Queens, the Bronx, Manhattan and Staten Island. Use many
  different neighbourhoods, not only the famous ones.
- `w` one of the 24 named people (`data/people.js`), or omitted for an anonymous New Yorker.
- `x` the caption: one or two sentences, 12–30 words, present tense, third person.
- `v` the drawing instruction, from the fixed vocabulary in `dev/vocab.json` (read it). The
  archetype's own `v` in taxonomy.js is a starting point, but vary it: an archetype's 14 panels
  should use several different scenes, kinds, props, hours and weathers, so the page is a
  mosaic and not a stamp. Anonymous entries MUST set `v.who` (`f|m|x` + optional
  `-child|-teen|-adult|-elder`) to match the caption. Set `wear` when the caption implies it
  (scrubs, apron, coat in winter, vest…), `wx` when weather matters, `with` for anyone the
  caption puts beside the protagonist (a named person's id is allowed there, e.g.
  `with: ['mateo']`), `sign` for the route/line/shop sign (max 12 characters, no real brand
  names), `staff: true` when the protagonist is the one working the counter/chair,
  `crowd` 0–3. `phone` scenes need `screen`; `still` scenes (an object alone, in close-up)
  need `prop`. Choose the scene that actually shows the caption; the drawing must not
  contradict the words (if the caption says kitchen at night, the scene is kitchen and the
  time is night).

## Voice

A graphic novel's narration box: exact, deadpan, tender. It reports what a camera and a
neighbour would know. Concrete nouns, real geography (train lines, avenues, bridges, housing
developments, parks, the specific bodega order), the small physical fact that proves someone
was looking. No moral, no punchline, no "little did she know", no adjectives of praise, no
summarising what it means. No em dashes. Vary sentence shape: do not start every caption with
"A man" / "A woman"; use trades, ages, objects, places as subjects too.

The point of the whole work is that everyone's life is built of the same few rites, performed
in ten thousand local dialects. So within one archetype show the SAME structure in very
different lives: a night-shift nurse and a hedge-fund analyst and a nine-year-old and a
grandmother from Guangdong each doing The Pat-Down. Range across age, work, income, origin,
language, faith, household, borough and hour. Write people with dignity and specificity;
avoid stock ethnic shorthand (a person is not their cuisine), avoid poverty-as-colour and
wealth-as-villainy. Nothing lurid: no crime, no medical catastrophe, no politics. Mundane
means mundane. All people are invented; do not name real individuals, and keep business
names generic or invented.

## The 24 named people

Read `data/people.js` for who they are. Extra facts for continuity (all four writers have these):

- **marisol** up 5:10; R train; clients in Bay Ridge (morning) and Borough Park (afternoon); kids Mateo (9) and Camila (5); mother Elena upstairs. Home by 6:30 pm.
- **mateo** P.S. 94, 4th grade; walked to school by grandmother Elena or Marisol; after-school till 5:30; shares a room with Camila.
- **desmond** depot 4:30 am, B41 on Flatbush Ave, done 1:30 pm; wife Paulette; dominoes in the evening; church Sunday.
- **weiling** tai chi in Sunset Park at 6; market on Eighth Avenue; picks up grandchildren Kevin and Amy at 3; lives with son's family; a daughter in Guangzhou.
- **yusuf** sleeps late; on the bike 11 am–midnight around Kensington, Ditmas Park, Park Slope; three roommates; mother in Sylhet; Friday prayer on McDonald Avenue.
- **rachel** F/G train or bike to school in Windsor Terrace by 7:40; class 5-203; cat named Latke; a walk-up, fourth floor.
- **mendel** opens the store 8:30, closes 6 (early Friday); wife Rivky; six children; closed Saturday.
- **andre** classes at City Tech late morning; the 3 train from New Lots; stocks shelves 10 pm–6 am four nights; lives with mother and little sister Kayla.
- **oksana** pharmacy 9–6 under the Q/B el; lives alone, ninth floor of a co-op tower; son in New Jersey; boardwalk walk at dusk.
- **lucho** leaves Bushwick 1:30 pm, L train; on the line 3 pm–midnight; wife Gloria cleans offices; daughter Daniela in high school.
- **priya** works from home Mon/Fri; A/C to the office Tue–Thu; high-rise with doorman and elevator; parents in Bangalore (9.5 hours ahead); a climbing gym.
- **dolores** up at 6; lives on the parlor floor, rents the top floors; tenant upstairs; grandson Jamal visits; church Wednesday night and Sunday; a cane on bad days.
- **tyrell** boiler room at 6:30; garbage nights Sun/Tue/Thu; daughter Nia (7); always on call; basement workshop.
- **fatima** salon 10 am–8 pm; C train; roommate Aminata; mother and son Ibrahim (6) in Conakry (4–5 hours ahead).
- **joe** shop Tue/Thu/Sat 8–5; widower; daughter in Staten Island; a fig tree in the yard; the D train overhead.
- **minji** opens the café at 6:30 (L then G); done 2:30; draws at night; roommates Tess, Marco, Dana.
- **abdul** at the deli 5 am–5 pm, brother Nasser takes nights; wife Samira, four children; a deli cat named Simsim.
- **nadia** leaves 6:10 pm (bus then 2/5), shift 7 pm–7:30 am; daughters Chioma (12) and Ada (8); husband Emeka does mornings; sleeps 9–3.
- **sam** home with baby Juno (5 months); husband Daniel works in Midtown; edits during naps and after 8 pm; a third-floor walk-up; the stroller lives in the hallway.
- **rosa** on the corner 7:30–9 and 2–3:30; lives alone, fifth-floor walk-up; sister in Santurce; a novela at 8.
- **imran** in the Camry 6 am–6 pm; airport runs; wife Shazia; three children, eldest at Brooklyn College; mosque on Coney Island Avenue.
- **malik** court by 9; G train or walks; son Isaiah (11) alternate weeks; mother in the Ingersoll Houses; a run in Fort Greene Park.
- **jade** B61 then a walk to school; mother Carmen; little brother Leo (8) whom she picks up some days; bakery register Sat/Sun.
- **tenzin** leaves Jackson Heights 6:45, 7 to the G; works 8:30–6:30 for a family on 6th Street (children Theo, 4, and Margot, 1); daughter Dolma (10) with grandparents in Kathmandu; home 8 pm.

Named people: use first names in captions. Each of the 24 must appear exactly 3 times in your
file, in archetypes that suit their lives, at hours consistent with the facts above. Their
entries together (12 per person across the four files) will be read as one day of that
person's life in time order, so write each as a single clear moment that could belong to an
ordinary weekday (or their Sabbath/Sunday where the archetype is The Service), and give each
person three clearly different times of day within your file. Use at most 4 named people in
any one archetype.

## Format and checking

Write `data/exp-<LETTER>.js` as `export default [ ... ];`, grouped by archetype in id order,
14 records per archetype, one record per line or wrapped. Run
`node dev/validate.mjs data/exp-<LETTER>.js` and fix until it prints `ok`. Then reread your
own file once for sameness: repeated openings, repeated props, three subway captions in a row,
captions that explain. Rewrite the weak ones. Do not run git; edit only your own file.
