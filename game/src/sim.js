// GREYMAW — sim.js. The survival simulation: three deterministic days.
// One job: own the numbers (health, hunger, warmth, inventory, totals) and
// the event log, so every number on the sheet is a real sim value.
// The seeded three-day run is fully scripted by day — the RNG only jitters
// positions and minor flavour, never the totals.
//
// THE FIRELIGHT, LIVING AND SHRINKING. The fire's fuel is wood loaded into
// the hearth; the radius is 3 m per wood, capped at 12 m. The campfire
// recipe loads 5 wood (radius 12 m); the fire burns 2 wood a watch (the
// night is 4:00, two watches of 2:00) and Ash feeds it from the pack. The
// fuel path: lit day 1: 5 → night 1: fed 2, burned 4 → 3 → day 2: fed 2 →
// 5 → night 2: burned 2 by 2:02 → 3 (radius 9 m, GREYMAW at 11 m, dawn in
// 1:58) → burned 2 more → 1 → day 3: stoked 1 → 2 (3 m at midday, 6 m at
// dusk) → night 3: fed 3, burned 4 → 1 at dawn (radius 3 m — the fire
// never went out, it HELD at 3 m). The five fuel wood the pack spends are
// the two feeds (night 1, day 2) and the day-3 stoke — the same 5 wood the
// old sim spent, so the inventory totals are unchanged.
import {
  FIRE_FUEL_PER_NIGHT,
  WATCH_BURN,
  WOLF_STANDOFF,
  DAWN_IN_S,
  firelightRadius,
  formatCountdown,
  RECIPES,
  SAVE_STATE,
  TOTALS,
} from './config.js';

/** The three-day schedule: what Ash gathers, crafts, eats and survives. */
const DAYS = [
  {
    day: 1,
    gather: { wood: 15, stone: 9, berries: 7, herbs: 3 },
    craft: ['axe', 'campfire'],
    eatBerries: 4, eatMeat: 0, cookMeat: 0, teas: 0,
    hungerDrain: 34, warmthDrain: 4, warmthTea: 0,
    night: { wolves: 2, repelled: 2, healthHit: 8, hungerDrain: 12, warmthDrain: 14, fuel: FIRE_FUEL_PER_NIGHT },
    note: 'First pine felled. Campfire lit as the light fails.',
  },
  {
    day: 2,
    gather: { wood: 16, stone: 10, berries: 8, herbs: 3 },
    craft: ['torch', 'shelter'],
    feed: 2, // morning feed: the fire is loaded back to 5 before night 2
    eatBerries: 4, eatMeat: 1, cookMeat: 1, teas: 2,
    hungerDrain: 34, warmthDrain: 5, warmthTea: 8,
    night: { wolves: 2, repelled: 2, healthHit: 6, hungerDrain: 12, warmthDrain: 10, fuel: 0 },
    note: 'Shelter raised. The pack tests the fire and turns away.',
  },
  {
    day: 3,
    gather: { wood: 16, stone: 10, berries: 7, herbs: 3 },
    craft: ['spear'],
    eatBerries: 5, eatMeat: 0, cookMeat: 2, teas: 3,
    hungerDrain: 36, warmthDrain: 16, warmthTea: 12,
    night: null, // the third night is the one the dawn shot survives
    note: 'Spear hafted. Thorn scratch on the last gather. The fire is stoked for the night to come.',
  },
];

/** The wolf pack: five wolves, the alpha GREYMAW among them. */
export const PACK = [
  { name: 'GREYMAW', alpha: true, size: 1.35, scar: true, eyes: 'amber' },
  { name: 'ASHFOOT', alpha: false, size: 1.0, scar: false, eyes: 'amber' },
  { name: 'BRAMBLE', alpha: false, size: 0.95, scar: false, eyes: 'amber' },
  { name: 'FENRIS', alpha: false, size: 1.05, scar: false, eyes: 'amber' },
  { name: 'WILLOW', alpha: false, size: 0.9, scar: false, eyes: 'amber' },
];

function newState() {
  return {
    day: 1, health: 100, hunger: 100, warmth: 100,
    wood: 0, stone: 0, berries: 0, herbs: 0, meat: 0,
    fireLit: false, fireFuel: 0, shelterBuilt: false,
    crafted: [], wolvesRepelled: 0, nightsSurvived: 0,
    gathered: { wood: 0, stone: 0, berries: 0, herbs: 0 },
    meatCooked: 0, teasBrewed: 0,
  };
}

/**
 * Run the seeded three-day survival and return the full record: the final
 * DAY 3 state (the one save state on all four shots), the totals, and the
 * day-by-day event log. Deterministic: the same seed gives the same record.
 */
export function runSim(seed) {
  const state = newState();
  const events = [];
  let steps = 0;
  const log = (day, t, text) => events.push({ day, t, text });
  let fuelAtDay3Dawn = null; // the fire's fuel at midday on day 3 (cover)
  let stagedFuelNight2 = null; // the fire's fuel 2:02 into night 2

  for (const d of DAYS) {
    state.day = d.day;
    if (d.day === 3) fuelAtDay3Dawn = state.fireFuel;
    steps += 240; // a day is 240 sim steps (4 minutes at 1 step/s of story time)
    // --- gather ---
    for (const [res, n] of Object.entries(d.gather)) {
      state[res] += n;
      state.gathered[res] += n;
    }
    log(d.day, 'dawn', `DAY ${d.day} — gathered WOOD ${d.gather.wood} · STONE ${d.gather.stone} · BERRIES ${d.gather.berries} · HERBS ${d.gather.herbs}`);
    // --- craft ---
    for (const key of d.craft) {
      const r = RECIPES[key];
      state.wood -= r.wood;
      state.stone -= r.stone;
      state.crafted.push(key);
      if (key === 'campfire') { state.fireLit = true; state.fireFuel = r.fuel; }
      if (key === 'shelter') state.shelterBuilt = true;
      log(d.day, 'midday', `CRAFTED ${r.name} — ${r.wood} WOOD · ${r.stone} STONE (${r.answers})`);
    }
    // --- feed the fire (a morning load from the pack) ---
    if (d.feed) {
      state.wood -= d.feed;
      state.fireFuel += d.feed;
      log(d.day, 'morning', `FED THE FIRE +${d.feed} WOOD — FIRELIGHT ${firelightRadius(state.fireFuel)}m`);
    }
    // --- eat, brew, cook ---
    state.berries -= d.eatBerries;
    state.hunger = Math.min(100, Math.max(0, state.hunger - d.hungerDrain + d.eatBerries * 6));
    if (d.teas > 0) {
      state.herbs -= d.teas;
      state.teasBrewed += d.teas;
      log(d.day, 'afternoon', `BREWED ${d.teas} HERB TEA — +${d.warmthTea} WARMTH`);
    }
    state.warmth = Math.min(100, Math.max(0, state.warmth - d.warmthDrain + d.warmthTea));
    if (d.cookMeat > 0) {
      state.meatCooked += d.cookMeat;
      state.meat += d.cookMeat;
      log(d.day, 'dusk', `COOKED ${d.cookMeat} MEAT at the fire`);
    }
    if (d.eatMeat > 0) {
      state.meat -= d.eatMeat;
      state.hunger = Math.min(100, state.hunger + d.eatMeat * 14);
    }
    if (d.day === 3) {
      state.health = Math.max(0, state.health - 4); // thorn scratch on the last gather
      state.wood -= 1; // stoke the fire for the night to come
      state.fireFuel += 1;
      log(3, 'dusk', `STOKED THE FIRE −1 WOOD — FIRELIGHT ${firelightRadius(state.fireFuel)}m — the night to come will be long`);
    }
    log(d.day, 'dusk', d.note);
    // --- night ---
    if (d.night) {
      steps += 120;
      const n = d.night;
      state.wolvesRepelled += n.repelled;
      state.nightsSurvived += 1;
      state.health = Math.max(0, state.health - n.healthHit);
      state.hunger = Math.max(0, state.hunger - n.hungerDrain);
      state.warmth = Math.max(0, state.warmth - n.warmthDrain);
      // The feed is wood from the pack into the fire; the burn is the fire
      // eating its load, 2 wood a watch. Night 2's staged moment is one
      // watch in: the fire at 9 m, GREYMAW at 11 m, dawn in 1:58.
      state.wood -= n.fuel;
      state.fireFuel += n.fuel;
      const burn = WATCH_BURN.reduce((a, b) => a + b, 0);
      if (d.day === 2) stagedFuelNight2 = state.fireFuel - WATCH_BURN[0];
      state.fireFuel -= burn;
      if (d.day === 2) {
        log(d.day, 'night', `WOLVES — ${n.wolves} at the fire's edge, ${n.repelled} REPELLED · AT 2:02 THE FIRE STOOD AT ${firelightRadius(stagedFuelNight2)}m, GREYMAW AT ${firelightRadius(stagedFuelNight2) + WOLF_STANDOFF}m, DAWN IN ${formatCountdown(DAWN_IN_S)} · −${n.healthHit} HEALTH`);
      } else {
        log(d.day, 'night', `WOLVES — ${n.wolves} at the fire's edge, ${n.repelled} REPELLED · FED THE FIRE +${n.fuel} WOOD · BURNED ${burn} — FIRELIGHT ${firelightRadius(state.fireFuel)}m · −${n.healthHit} HEALTH`);
      }
    }
  }

  const final = {
    day: 3,
    health: state.health,
    hunger: state.hunger,
    warmth: state.warmth,
    wood: state.wood,
    stone: state.stone,
    berries: state.berries,
    herbs: state.herbs,
    meat: state.meat,
    fireLit: state.fireLit,
    fireFuel: state.fireFuel,
    shelterBuilt: state.shelterBuilt,
    crafted: state.crafted.slice(),
  };

  // The firelight, per shot: the one live value that moves between shots.
  // Midday day 3 the fire is banked (3 m); at dusk it is stoked (6 m); in
  // the staged night it stands at 9 m with GREYMAW at 11 m and dawn in
  // 1:58; at dawn it has burned to 3 m and held. Night 3 is the future:
  // Ash feeds it 3 wood through the night and it burns 4.
  const firelight = {
    midday: { fuel: fuelAtDay3Dawn, radius: firelightRadius(fuelAtDay3Dawn) },
    dusk: { fuel: state.fireFuel, radius: firelightRadius(state.fireFuel) },
    night: {
      fuel: stagedFuelNight2,
      radius: firelightRadius(stagedFuelNight2),
      wolvesAt: firelightRadius(stagedFuelNight2) + WOLF_STANDOFF,
      dawnIn: formatCountdown(DAWN_IN_S),
    },
    dawn: { fuel: state.fireFuel + 3 - 4, radius: firelightRadius(state.fireFuel + 3 - 4) },
    steps: [12, 9, 6, 3],
  };

  return {
    seed,
    days: 3,
    result: 'DAY 3 — ALIVE AT THE FIRE',
    steps,
    eventCount: events.length,
    final,
    firelight,
    totals: {
      days: 3,
      woodGathered: state.gathered.wood,
      stoneGathered: state.gathered.stone,
      berriesGathered: state.gathered.berries,
      herbsGathered: state.gathered.herbs,
      crafted: state.crafted.length,
      wolvesRepelled: state.wolvesRepelled,
      nightsSurvived: state.nightsSurvived,
      meatCooked: state.meatCooked,
    },
    saveStateMatches: (
      final.health === SAVE_STATE.health
      && final.hunger === SAVE_STATE.hunger
      && final.warmth === SAVE_STATE.warmth
      && final.wood === SAVE_STATE.wood
      && final.stone === SAVE_STATE.stone
      && final.berries === SAVE_STATE.berries
      && final.herbs === SAVE_STATE.herbs
      && final.fireFuel === SAVE_STATE.fireFuel
    ),
    totalsMatch: (
      state.gathered.wood === TOTALS.woodGathered
      && state.gathered.stone === TOTALS.stoneGathered
      && state.gathered.berries === TOTALS.berriesGathered
      && state.crafted.length === TOTALS.crafted
      && state.wolvesRepelled === TOTALS.wolvesRepelled
      && state.nightsSurvived === TOTALS.nightsSurvived
      && state.meatCooked === TOTALS.meatCooked
    ),
    events,
  };
}

/** The tradeoff dial, live from a state: what a resource buys. */
export function tradeoffLines(state) {
  const r = firelightRadius(state.fireFuel ?? 0);
  return [
    `FEED THE FIRE 1 WOOD → +3m LIGHT · THE CIRCLE SHRINKS AS IT BURNS`,
    `WOOD ${state.wood} — BURN 1 → +12 WARMTH · SHELTER 8+7 · SPEAR 4+2`,
    `BERRIES ${state.berries} — EAT 1 → +6 HUNGER · SAVE → HEAL AT NIGHT`,
    `TORCH — LIGHT TO VENTURE OUT · BURNS WOOD WHILE LIT`,
    `FIRELIGHT ${r}m — WOLVES WON'T CROSS IT · FEED IT OR THEY COME`,
  ];
}
