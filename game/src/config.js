// GREYMAW — config.js. Every tuning number and colour in one place.
// The save state is DAY 3, and every number on the sheet traces to a
// named constant here or a live sim value — nothing is invented.
export const STEP = 1 / 60;

/** The seed every staged shot and the record run share. */
export const SEED = 7;

/** The named mechanic, live from the sim: the campfire's light radius. */
export const FIRELIGHT_RADIUS = 12;

/** FIRELIGHT, LIVING AND SHRINKING: the fire's light is its fuel load.
 * Radius = 3 m per wood in the fire, capped at 12 m. The fire starts
 * loaded (5 wood = 12 m) and shrinks as it burns: 12 → 9 → 6 → 3 → out.
 * The wolves pace 2 m outside the light, and close in as it shrinks. */
export const FIRELIGHT_MAX = 12;
export const FIRELIGHT_STEP_M = 3;
export const WOLF_STANDOFF = 2;
/** The night, in story seconds: 4:00, two watches of 2:00. The staged
 * night moment is 2:02 in — dawn in 1:58, the fire at 9 m, GREYMAW at 11 m. */
export const NIGHT_LENGTH_S = 240;
export const NIGHT_STAGED_T = 122;
export const DAWN_IN_S = NIGHT_LENGTH_S - NIGHT_STAGED_T; // 118 s = 1:58
/** Wood the fire burns per watch (2:00): 2 while tended, banked to 1. */
export const WATCH_BURN = [2, 2];

/** The light radius, in metres, for a fuel load (wood in the fire). */
export function firelightRadius(fuel) {
  if (fuel <= 0) return 0;
  return Math.min(FIRELIGHT_MAX, FIRELIGHT_STEP_M * fuel);
}

/** Format a story-seconds countdown as m:ss ("1:58"). */
export function formatCountdown(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** The valley, in metres. The camp sits at the origin; the lake is west. */
export const WORLD = {
  size: 130,
  lakeCenter: { x: -34, z: -18 },
  lakeRadius: 22,
  cabin: { x: -20, z: 26 },
  stones: { x: 18, z: -26 },
  shelter: { x: 5.5, z: 4.5 },
  fire: { x: 0, z: 0 },
  treeline: 52,
};

/** ONE SAVE STATE across all four shots (zor-vink rule): DAY 3.
 * The fire's fuel is the one live value that moves between shots — that
 * IS the mechanic (3 m at midday, 6 m at dusk, 9 m in the night, 3 m at
 * dawn). Everything else (health, hunger, warmth, inventory, totals) is
 * identical on all four shots. */
export const SAVE_STATE = {
  day: 3,
  health: 82,
  hunger: 64,
  warmth: 71,
  wood: 18,
  stone: 11,
  berries: 9,
  herbs: 4,
  fireFuel: 2,
  fireLit: true,
  shelterBuilt: true,
  axe: true,
  torch: true,
  spear: true,
  campfire: true,
};

/** The sim's real three-day totals — the proof screen's big-number banner. */
export const TOTALS = {
  days: 3,
  woodGathered: 47,
  stoneGathered: 29,
  berriesGathered: 22,
  herbsGathered: 9,
  crafted: 5,
  wolvesRepelled: 4,
  nightsSurvived: 2,
  meatCooked: 3,
};

/** Crafting recipes: what each item costs, what it answers. 14 recipes
 * across three categories — the full kit the ledger shows. Costs use only
 * the sim's own resources (wood, stone, berries, herbs, meat). */
export const RECIPES = {
  // Tools — what Ash carries.
  axe: { wood: 4, stone: 2, category: 'TOOLS', name: 'AXE', answers: 'fells pines — 2× wood' },
  knife: { wood: 1, stone: 1, category: 'TOOLS', name: 'KNIFE', answers: 'cleans game, cuts cord' },
  spear: { wood: 4, stone: 2, category: 'TOOLS', name: 'SPEAR', answers: 'repel wolves at the fire edge' },
  torch: { wood: 2, stone: 0, category: 'TOOLS', name: 'TORCH', answers: 'carry the light out past the fire' },
  fishingRod: { wood: 3, stone: 0, herbs: 1, category: 'TOOLS', name: 'FISHING ROD', answers: 'the lake feeds you — herb-fibre line' },
  // Structures — what Ash builds.
  campfire: { wood: 6, stone: 7, category: 'STRUCTURES', name: 'CAMPFIRE', answers: 'warmth + light, FIRELIGHT 12m — loads 5 fuel', fuel: 5 },
  shelter: { wood: 8, stone: 7, category: 'STRUCTURES', name: 'SHELTER', answers: 'sleep safe — warmth holds overnight' },
  woodpile: { wood: 3, stone: 0, category: 'STRUCTURES', name: 'WOODPILE', answers: 'dry wood for the fire, close at hand' },
  dryingRack: { wood: 3, stone: 1, category: 'STRUCTURES', name: 'DRYING RACK', answers: 'meat keeps — no more hunger at night' },
  spikeTrap: { wood: 3, stone: 1, category: 'STRUCTURES', name: 'SPIKE TRAP', answers: 'wounds a wolf that tests the edge' },
  // Consumables — what Ash makes and uses up.
  herbTea: { wood: 0, stone: 0, herbs: 1, category: 'CONSUMABLES', name: 'HERB TEA', answers: 'brew 1 herb — +4 warmth' },
  cookedMeat: { wood: 0, stone: 0, meat: 1, category: 'CONSUMABLES', name: 'COOKED MEAT', answers: 'cook 1 meat at the fire — +14 hunger' },
  poultice: { wood: 0, stone: 0, berries: 2, herbs: 1, category: 'CONSUMABLES', name: 'POULTICE', answers: '2 berries + 1 herb — +6 health' },
  charcoal: { wood: 2, stone: 0, category: 'CONSUMABLES', name: 'CHARCOAL', answers: 'burn 2 wood slow — feeds the fire longer' },
};

/** How many recipes the kit holds (the proof screen's banner number). */
export const RECIPE_COUNT = Object.keys(RECIPES).length; // 14

/** Fire fuel: what a night at the fire costs, in wood. */
export const FIRE_FUEL_PER_NIGHT = 2;

/** The tradeoff dial, live: one resource spent to save another. */
export const TRADEOFFS = [
  { spend: '1 WOOD', get: '+12 WARMTH · 1h at the fire' },
  { spend: '8 WOOD + 7 STONE', get: 'SHELTER — warmth holds all night' },
  { spend: '4 WOOD + 2 STONE', get: 'SPEAR — wolves repelled at the edge' },
  { spend: '1 BERRY', get: '+8 HUNGER now · or save it: +2 HEALTH a night' },
];

export const PALETTE = {
  daySky: 0x9fc3e0,
  dayFog: 0xc8d8c8,
  daySun: 0xffe0a0,
  dayGround: 0x6a7a4a,
  nightSky: 0x0a1428,
  nightFog: 0x0d1a2e,
  nightMoon: 0xcfd8ff,
  dawnSky: 0xe8a86a,
  dawnFog: 0xd8b898,
  pine: 0x2a4a28,
  pineDark: 0x1e3620,
  trunk: 0x4a3220,
  lake: 0x3a6a8a,
  lakeDawn: 0x8a5a6a,
  fire: 0xff8c1a,
  ember: 0xffc93c,
  ashCloak: 0x3a4a2e,
  ashHood: 0x2e3a24,
  wolf: 0x5a5148,
  wolfDark: 0x3a332c,
  greymaw: 0x8a8a86,
  eye: 0xffc93c,
  parchment: 0xe8d9a0,
  ink: 0x2a1a12,
  wood: 0x6a4a28,
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'Georgia, "Times New Roman", serif';
