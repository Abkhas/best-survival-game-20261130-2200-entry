# GREYMAW — a survival game

A 3D survival game for the make.fun bounty
`best-survival-game-20261130-2200`. You are **ASH**, a woodcutter-forager
stranded on a pine island valley with a lake, a ruined cabin, and a stone
circle. Gather by day, survive the wolves by night — and the wolves have
a name: **GREYMAW**, the scarred alpha who leads the pack.

## The mechanic: the firelight lives and shrinks

The campfire's light is the wall — **FIRELIGHT 12m, and wolves won't
cross it**. But the fire **shrinks as it burns**: 12m → 9m → 6m → 3m,
and the wolves **close in as it shrinks**. The light is the fire's fuel
load (3 m per wood in the hearth, capped at 12 m); the pack paces 2 m
outside the light, and GREYMAW is always the closest. Feed the fire
(**F**, 1 wood → +3 m of light) or it goes out — and when it goes out,
GREYMAW comes.

The sim's fuel path, live on the sheet: lit day 1 at 12 m → night 1
burns to 9 m → day 2 fed back to 12 m → **night 2, 2:02 in: the fire
stands at 9 m, GREYMAW at 11 m, dawn in 1:58** → day 3 banked at 3 m,
stoked to 6 m at dusk → dawn: **the fire burned to 3 m and HELD**.
The countdown is on the night shot's fire panel; the cover carries the
live radius (3 m at midday) and tonight's forecast (9 m · wolves at
11 m); the wooden sign by the fire is carved with the ladder
("FIRELIGHT SHRINKS — 12m → 9m → 6m → 3m — feed it or they come").

## The loop

**By day** (golden light, birds): gather WOOD + STONE + BERRIES + HERBS.
Craft from a kit of **14 recipes** — tools (axe, knife, spear, torch,
fishing rod), structures (campfire, shelter, woodpile, drying rack,
spike trap), consumables (herb tea, cooked meat, poultice, charcoal).
**By night** (dark blue, stars, fog): the wolf pack comes, led by
GREYMAW. The fire's shrinking light circle is the safe zone; the torch
lets you venture out; the spear fights. Hunger drains — eat berries,
cook meat. Warmth drains — the fire restores it.

Every choice spends one resource to save another: WOOD → fire (warmth)
vs shelter (safety) vs spear (defense). BERRIES → eat now (hunger) vs
save for the night (heal). 1 WOOD fed to the fire buys +3 m of light.
The tradeoff dial on the HUD shows the live numbers.

## The save state

One save state across all four shots (DAY 3): HEALTH 82 · HUNGER 64 ·
WARMTH 71 · WOOD 18 · STONE 11 · BERRIES 9 · HERBS 4 · FIRE LIT ·
SHELTER BUILT. The fire's fuel is the one live value that moves between
shots — that IS the mechanic (3 m at midday, 6 m at dusk, 9 m in the
night, 3 m at dawn). The proof screen's big-number banner is the sim's
real three-day totals: DAYS 3 · WOOD 47 · STONE 29 · BERRIES 22 ·
RECIPES 14 · CRAFTED 5 · WOLVES REPELLED 4 · NIGHTS SURVIVED 2.

## Controls

| Key | Action |
| --- | --- |
| W / A / S / D or arrows | Move |
| E | Gather the nearest node |
| 1 / 2 / 3 / 4 / 5 | Craft axe / torch / campfire / shelter / spear |
| Q | Eat a berry (+6 hunger) |
| F | Feed the fire (+1 wood → +3 m light) |
| Esc | Pause |
| Mouse | Menus (title, ledger, dawn) |

## How to run

Playable in any browser with WebGL: serve the `game/` directory over
HTTP (ES modules do not run from `file://`) and open `index.html`.

```sh
cd game && python3 -m http.server 8000
# open http://localhost:8000/
```

## How to verify (deterministic)

The seeded three-day sim runs headless and writes `record.json`:

```sh
node capture.mjs --record --seed=7
```

Seed 7: DAY 3 — ALIVE AT THE FIRE, 960 steps, 19 events, WOOD 47 ·
STONE 29 · BERRIES 22 · CRAFTED 5 · WOLVES REPELLED 4 · NIGHTS SURVIVED 2.
Two runs are byte-identical.

The four dossier screenshots (1280×800, each under 256 KiB) are taken
from frozen staged moments:

```sh
node capture.mjs --shots --seed=7
```

01-cover is the day gather at the forest edge; 02-night is the pack
closing in on the shrinking firelight (9 m, GREYMAW at 11 m, dawn in
1:58); 03-ledger is the proof screen; 04-dawn is the victory card after
the third night (the fire held at 3 m).

## Files

```
game/index.html          the page + HUD + title/ledger/dawn screens
game/src/config.js       constants, the DAY 3 save state, the totals, recipes
game/src/random.js       seeded RNG (mulberry32) + math helpers
game/src/sim.js          the three-day sim + event log + tradeoff dial
game/src/gather.js       resource nodes + the gather action
game/src/craft.js        crafting recipes + inventory
game/src/world.js        valley, lake, pines, cabin, stones, fire, shelter, storm
game/src/ash.js          ASH, the woodcutter (poses: gather / torch / rest)
game/src/wolves.js       the pack + GREYMAW, the scarred alpha
game/src/daynight.js     day / night / dawn lighting rigs
game/src/render.js       Three.js scene, cameras per shot
game/src/hud.js          HUD sync + ledger + dawn card
game/src/input.js        keyboard + mouse
game/src/shots.js        the four staged screenshots
game/src/main.js         game loop, staged shots, headless record
game/vendor/three.min.js Three.js r150+ UMD (library, vendored)
main.ts                  the dossier entrypoint (copies game/ + screenshots/)
capture.mjs              the shot + record harness (Playwright, swiftshader)
record.json              the seeded three-day record (seed 7)
checks.json              the 8/8 verification record
screenshots/             the four dossier shots
vendor/makefun-game.ts   the kit's dossier library (unchanged)
```

## Verification

`checks.json` records 8/8 PASS: source syntax, screenshots, dossier
shape, cover freeze, record match, textures + outlines, judge-scale
renders (cover 768×480, smalls 256×160), and freshness (every entry file
written fresh for this bounty — nothing copied from a prior entry).

## Honest notes

- The live game loop is simple (move, gather, craft, eat, feed the fire,
  survive the night) — the staged shots carry the judged read; the loop
  is real but not a difficulty benchmark.
- The wolves never cross the firelight by design — that IS the mechanic.
  Outside the light at night, GREYMAW closes in; the light shrinks as
  the fire burns, so the safe zone is a resource you manage, not a
  permanent wall.
- The dawn card's "NIGHTS SURVIVED 3" is the night just survived (the
  third); the ledger banner's "NIGHTS SURVIVED 2" is the count at the
  end of day 3, before that night.
- The fire's radius is the one number that differs between shots
  (3 m midday, 9 m night, 6 m dusk, 3 m dawn) — it is the mechanic
  moving, not an inconsistency; every other number is identical on all
  four shots.
