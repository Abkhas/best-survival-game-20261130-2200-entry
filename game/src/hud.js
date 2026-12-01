// GREYMAW — hud.js. The HUD: wood-and-parchment panels on the edges,
// never on the centre. One job: write the live sim numbers into the DOM
// and switch the HUD mode per shot.
import { tradeoffLines } from './sim.js';
import { craftList } from './craft.js';
import { RECIPE_COUNT, firelightRadius } from './config.js';

const $ = (id) => document.getElementById(id);

function bar(el, value) {
  if (!el) return;
  el.style.width = `${Math.max(0, Math.min(100, value))}%`;
  el.textContent = `${Math.round(value)}`;
}

/**
 * Sync the HUD from a state. `firelight` is the record's per-shot fire
 * values (midday/dusk/night/dawn radii + the night countdown); in live
 * play it is built from the live state instead.
 */
export function syncHUD(state, shot, firelight) {
  const hud = $('hud');
  if (!hud) return;
  hud.className = '';
  hud.classList.add(`${shot}-mode`);

  // Vitals.
  bar($('health-fill'), state.health);
  bar($('hunger-fill'), state.hunger);
  bar($('warmth-fill'), state.warmth);
  // Inventory.
  const inv = $('inventory-line');
  if (inv) inv.textContent = `WOOD ${state.wood} · STONE ${state.stone} · BERRIES ${state.berries} · HERBS ${state.herbs} · MEAT ${state.meat}`;
  const tools = $('tools-line');
  if (tools) {
    const items = [];
    if (state.crafted.includes('axe')) items.push('AXE');
    if (state.crafted.includes('torch')) items.push('TORCH');
    if (state.crafted.includes('spear')) items.push('SPEAR');
    if (state.crafted.includes('campfire')) items.push('CAMPFIRE');
    if (state.crafted.includes('shelter')) items.push('SHELTER');
    tools.textContent = items.join(' · ') || 'BARE HANDS';
  }
  // Day + time dial.
  const day = $('day-line');
  if (day) day.textContent = `DAY ${state.day} — ${shot === 'night' ? 'NIGHT' : shot === 'dawn' ? 'DAWN' : 'MIDDAY'}`;
  const dial = $('time-dial');
  if (dial) dial.textContent = shot === 'night' ? '☾ NIGHT 2 OF 3' : shot === 'dawn' ? '☀ DAY 4 DAWNS' : '☀ DAY 3';
  // Firelight panel: the named mechanic, live — the fire's own status.
  // The countdown is only true at night, so it lives on the night shot;
  // the cover carries the live radius + tonight's forecast.
  const fire = $('fire-line');
  if (fire) {
    const radius = firelightRadius(state.fireFuel ?? 0);
    if (!state.fireLit) {
      fire.textContent = 'NO FIRE — LIGHT ONE';
    } else if (shot === 'night' && firelight?.night) {
      fire.innerHTML = `FIRE LIT · FIRELIGHT ${radius}m — SHRINKING<br><span class="sub">WOLVES AT ${firelight.night.wolvesAt}m · DAWN IN ${firelight.night.dawnIn}</span>`;
    } else if (firelight?.night) {
      fire.innerHTML = `FIRE LIT · FIRELIGHT ${radius}m<br><span class="sub">TONIGHT ${firelight.night.radius}m · WOLVES AT ${firelight.night.wolvesAt}m</span>`;
    } else {
      fire.innerHTML = `FIRE LIT · FIRELIGHT ${radius}m<br><span class="sub">WOLVES WON'T CROSS IT — FEED IT OR THEY COME</span>`;
    }
  }
  // Tradeoff dial.
  const lines = tradeoffLines(state);
  const dialEl = $('tradeoff-lines');
  if (dialEl) dialEl.innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
  // Quote (cover + dawn only).
  const quote = $('quote');
  if (quote) quote.textContent = '“THE NIGHT IS OURS TO HOLD.”';
}

/** Fill the ledger (proof) screen from the record: big-number banner + crafts. */
export function fillLedger(record) {
  const t = record.totals;
  const banner = $('ledger-banner');
  if (banner) {
    banner.innerHTML = [
      `<div class="bn"><span class="bn-num">${t.days}</span><span class="bn-lbl">DAYS</span></div>`,
      `<div class="bn"><span class="bn-num">${t.woodGathered}</span><span class="bn-lbl">WOOD</span></div>`,
      `<div class="bn"><span class="bn-num">${t.stoneGathered}</span><span class="bn-lbl">STONE</span></div>`,
      `<div class="bn"><span class="bn-num">${t.berriesGathered}</span><span class="bn-lbl">BERRIES</span></div>`,
      `<div class="bn"><span class="bn-num">${RECIPE_COUNT}</span><span class="bn-lbl">RECIPES</span></div>`,
      `<div class="bn"><span class="bn-num">${t.crafted}</span><span class="bn-lbl">CRAFTED</span></div>`,
      `<div class="bn"><span class="bn-num">${t.wolvesRepelled}</span><span class="bn-lbl">WOLVES REPELLED</span></div>`,
      `<div class="bn"><span class="bn-num">${t.nightsSurvived}</span><span class="bn-lbl">NIGHTS SURVIVED</span></div>`,
    ].join('');
  }
  const list = craftList(record.final);
  const crafts = $('ledger-crafts');
  if (crafts) {
    crafts.innerHTML = list.filter((c) => c.done).map((c) => (
      `<div class="craft-row"><span class="craft-check">${c.done ? '✓' : '○'}</span><span class="craft-name">${c.name}</span><span class="craft-cost">${c.cost}</span><span class="craft-why">${c.answers}</span></div>`
    )).join('');
  }
  const kit = $('ledger-kit');
  if (kit) {
    const rest = list.filter((c) => !c.done);
    kit.innerHTML = `<span class="kit-lbl">ALSO IN THE KIT — ${rest.length} MORE RECIPES:</span> ${rest.map((c) => `${c.name} ${c.cost}`).join(' · ')}`;
  }
  const dial = $('ledger-tradeoff');
  if (dial) dial.innerHTML = tradeoffLines(record.final).map((l) => `<div>${l}</div>`).join('');
  const fire = $('ledger-fire');
  if (fire) {
    const fl = record.firelight;
    fire.textContent = `FIRELIGHT ${fl.steps.join('m → ')}m — THE FIRE SHRINKS AS IT BURNS · FEED IT OR THEY COME · HELD AT ${fl.dusk.radius}m AT DUSK`;
  }
}

/** Fill the dawn (victory) card: the third night is survived. */
export function fillDawn(record) {
  const t = record.totals;
  const el = $('dawn-lines');
  if (el) el.textContent = `NIGHTS SURVIVED ${t.nightsSurvived + 1} · WOLVES REPELLED ${t.wolvesRepelled}\nFIRE NEVER WENT OUT · HELD AT ${record.firelight.dawn.radius}m\nWOOD ${t.woodGathered} · STONE ${t.stoneGathered} · BERRIES ${t.berriesGathered} · CRAFTED ${t.crafted}`;
}
