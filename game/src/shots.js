// GREYMAW — shots.js. The four staged screenshots: cover (day gather),
// night (wolves at the firelight edge), ledger (the proof screen), dawn
// (the victory card). Each one stages the real scene from the real DAY 3
// sim state — the same numbers on every shot.
import { syncHUD, fillLedger, fillDawn } from './hud.js';

const $ = (id) => document.getElementById(id);

function hideScreens() {
  for (const id of ['screen-title', 'screen-ledger', 'screen-end', 'screen-pause']) {
    const el = $(id);
    if (el) el.classList.add('hidden');
  }
}

/**
 * The save state for a shot: the record's final, with the fire's fuel set
 * to that shot's moment — the fire is the one live value that moves
 * between shots (3 m at midday, 9 m in the night, 6 m at dusk on the
 * ledger, 3 m at dawn). Everything else is identical on all four shots.
 */
export function stateForShot(name, record) {
  const fl = record.firelight;
  const fuel = name === 'night' ? fl.night.fuel
    : name === 'ledger' ? fl.dusk.fuel
    : name === 'dawn' ? fl.dawn.fuel
    : fl.midday.fuel;
  return { ...record.final, fireFuel: fuel };
}

/**
 * Stage the named shot and return the HUD mode. `record` is the seeded
 * three-day run — its final state is the one save state on all four shots.
 */
export function stageShot(name, renderer, record) {
  hideScreens();
  const state = stateForShot(name, record);
  const hud = $('hud');
  if (name === 'ledger') {
    renderer.stage('ledger', state);
    syncHUD(state, 'ledger', record.firelight);
    fillLedger(record);
    $('screen-ledger').classList.remove('hidden');
    if (hud) hud.classList.add('hidden');
  } else if (name === 'dawn') {
    renderer.stage('dawn', state);
    syncHUD(state, 'dawn', record.firelight);
    fillDawn(record);
    $('screen-end').classList.remove('hidden');
    if (hud) hud.classList.add('hidden');
  } else if (name === 'night') {
    renderer.stage('night', state);
    syncHUD(state, 'night', record.firelight);
    if (hud) hud.classList.remove('hidden');
  } else {
    // cover (and any unknown name)
    renderer.stage('cover', state);
    syncHUD(state, 'cover', record.firelight);
    if (hud) hud.classList.remove('hidden');
  }
  renderer.draw();
  return name;
}
