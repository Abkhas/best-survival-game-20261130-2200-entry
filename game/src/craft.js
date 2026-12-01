// GREYMAW — craft.js. Crafting: what each item costs, what it answers,
// and whether the player can afford it. Every cost is a named constant in
// config.js — the ledger shows the same numbers the sim spends.
import { RECIPES } from './config.js';

/** The resource fields a recipe can cost. */
const COST_FIELDS = ['wood', 'stone', 'berries', 'herbs', 'meat'];

/** The cost of a recipe as the ledger prints it ("4 WOOD · 2 STONE"). */
export function costString(r) {
  const label = (f, n) => {
    if (f === 'berries') return n === 1 ? 'BERRY' : 'BERRIES';
    if (f === 'herbs') return n === 1 ? 'HERB' : 'HERBS';
    return f.toUpperCase();
  };
  return COST_FIELDS
    .filter((f) => (r[f] ?? 0) > 0)
    .map((f) => `${r[f]} ${label(f, r[f])}`)
    .join(' · ') || 'FREE';
}

/** Can the inventory afford this recipe? Returns the missing part, or null. */
export function canCraft(state, key) {
  const r = RECIPES[key];
  if (!r) return 'no such craft';
  if (state.crafted.includes(key)) return 'already crafted';
  for (const f of COST_FIELDS) {
    if ((r[f] ?? 0) > 0 && (state[f] ?? 0) < r[f]) return `needs ${r[f]} ${f.toUpperCase()}`;
  }
  return null;
}

/** Craft it: spend the cost, add the item. Returns the recipe or null. */
export function craftItem(state, key) {
  const blocked = canCraft(state, key);
  if (blocked) return null;
  const r = RECIPES[key];
  for (const f of COST_FIELDS) state[f] = (state[f] ?? 0) - (r[f] ?? 0);
  state.crafted.push(key);
  if (key === 'campfire') { state.fireLit = true; state.fireFuel = r.fuel; }
  if (key === 'shelter') state.shelterBuilt = true;
  return r;
}

/** The crafting list as the ledger shows it: name, cost, done or not. */
export function craftList(state) {
  return Object.entries(RECIPES).map(([key, r]) => ({
    key,
    name: r.name,
    cost: costString(r),
    answers: r.answers,
    done: state.crafted.includes(key),
  }));
}
