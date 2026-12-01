// GREYMAW — main.js. The game loop and the capture hooks.
// One job: own the state, step the sim, drive the renderer + HUD, and
// stage the four screenshots + the seeded record run.
// Capture: ?shot=cover|night|ledger|dawn stages one frozen moment and sets
// window.__shotReady; ?record=1 runs the seeded three days headless and
// sets window.__record / window.__recordDone. Otherwise the game plays.
import { SEED, STEP, WORLD, WOLF_STANDOFF, firelightRadius, formatCountdown } from './config.js';
import { runSim } from './sim.js';
import { Renderer } from './render.js';
import { stageShot, stateForShot } from './shots.js';
import { syncHUD } from './hud.js';
import { createInput, ACTION } from './input.js';
import { nearestNode, gatherNode } from './gather.js';
import { craftItem, canCraft } from './craft.js';
import { stepPack, setPackRadius } from './wolves.js';
import { setFirelightRadius } from './world.js';
import { applyTimeOfDay } from './daynight.js';
import { clamp, dist2d } from './random.js';

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot') || null;
const RECORD = params.get('record') === '1';
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/** The seeded three-day run — the record and the one save state. */
const record = runSim(seed);

function runShot(name) {
  const renderer = new Renderer(canvas);
  stageShot(name, renderer, record);
  // Paint twice (the first WebGL frame after staging needs shader time),
  // then signal the capture harness.
  let painted = 0;
  function paint() {
    renderer.draw();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runRecord() {
  // The record is pure sim — no scene is built, so it runs headless fast.
  window.__record = record;
  window.__recordDone = true;
}

function runGame() {
  const renderer = new Renderer(canvas);
  const input = createInput(canvas);
  const state = {
    day: 1, health: 100, hunger: 100, warmth: 100,
    wood: 0, stone: 0, berries: 0, herbs: 0, meat: 0,
    fireLit: false, fireFuel: 0, shelterBuilt: false, crafted: [],
    wolvesRepelled: 0, nightsSurvived: 0,
    gathered: { wood: 0, stone: 0, berries: 0, herbs: 0 }, meatCooked: 0,
  };
  const ash = renderer.ash.group;
  let px = -6;
  let pz = 8;
  let heading = 0;
  let clock = 0; // seconds of story time: 0..120 day, 120..180 night
  let night = false;
  let lastPhase = null; // applyTimeOfDay rebuilds its light rig — only on change
  let message = '';
  let messageT = 0;
  let paused = false;
  let over = false;

  const title = document.getElementById('screen-title');
  const pauseEl = document.getElementById('screen-pause');
  const hud = document.getElementById('hud');
  const msgEl = document.getElementById('message');
  const btnStart = document.getElementById('btn-start');
  if (btnStart) btnStart.addEventListener('click', () => startGame());
  const btnResume = document.getElementById('btn-resume');
  if (btnResume) btnResume.addEventListener('click', () => { paused = false; pauseEl.classList.add('hidden'); });

  function startGame() {
    title.classList.add('hidden');
    hud.classList.remove('hidden');
    syncHUD({ ...state, day: state.day }, 'cover');
    status.textContent = 'Playing. Gather wood, stone, berries and herbs. Light the fire before night.';
  }

  function say(text) {
    message = text;
    messageT = 3;
    if (msgEl) msgEl.textContent = text;
  }

  function step(dt) {
    clock += dt;
    // Day 120 s, night 60 s, then the next day.
    const dayLen = 120;
    const nightLen = 60;
    const cycle = dayLen + nightLen;
    const t = clock % cycle;
    const wasNight = night;
    night = t >= dayLen;
    if (night && !wasNight) {
      say('NIGHT FALLS — the wolves come. Stay in the firelight.');
      status.textContent = 'Night. Wolves circle the firelight.';
    }
    if (!night && wasNight) {
      state.nightsSurvived += 1;
      state.day += 1;
      say(`DAY ${state.day} DAWNS — you survived the night.`);
    }
    // Hunger + warmth drain; the fire restores warmth inside its light.
    // The light is LIVE: it shrinks as the fire burns (1 fuel per 15 s of
    // night — 4 a night, two watches of two), and the wolves close in
    // with it. Feed it (F) or it goes out.
    const radius = firelightRadius(state.fireFuel);
    const inLight = state.fireLit && dist2d(px, pz, 0, 0) <= radius;
    if (night && state.fireLit) {
      state.fireFuel = Math.max(0, state.fireFuel - dt / 15);
      if (state.fireFuel <= 0) {
        state.fireLit = false;
        say('THE FIRE IS OUT — light it again before the wolves come.');
      }
    }
    setFirelightRadius(renderer.world, radius);
    state.hunger = Math.max(0, state.hunger - dt * 0.12);
    if (night) state.warmth = Math.max(0, state.warmth - dt * (inLight && state.fireLit ? 0.06 : 0.35));
    else state.warmth = Math.max(0, state.warmth - dt * 0.03);
    if (inLight && state.fireLit) state.warmth = Math.min(100, state.warmth + dt * 0.4);
    if (state.hunger <= 0) state.health = Math.max(0, state.health - dt * 0.8);
    if (state.warmth <= 0) state.health = Math.max(0, state.health - dt * 0.8);
    // Wolves at night: they pace the edge; if Ash is outside the light
    // and has no spear, they close in and bite.
    if (night) {
      setPackRadius(renderer.wolves, radius + WOLF_STANDOFF);
      stepPack(renderer.wolves, clock, dt);
      const gm = renderer.wolves[0];
      const d = dist2d(px, pz, gm.position.x, gm.position.z);
      if (!inLight && d < 2.5 && !state.crafted.includes('spear')) {
        state.health = Math.max(0, state.health - dt * 6);
        say('GREYMAW IS ON YOU — get to the firelight or raise a spear!');
      } else if (!inLight && d < 2.5 && state.crafted.includes('spear')) {
        state.wolvesRepelled += 1;
        say('SPEAR UP — the pack falls back. GREYMAW will not cross the firelight.');
        gm.position.x *= 1.6;
        gm.position.z *= 1.6;
      }
    }
    // Movement.
    const dir = input.direction();
    if (dir.moving) {
      const speed = 6;
      px = clamp(px + dir.x * speed * dt, -WORLD.treeline, WORLD.treeline);
      pz = clamp(pz + dir.z * speed * dt, -WORLD.treeline, WORLD.treeline);
      heading = Math.atan2(dir.x, dir.z);
    }
    ash.position.set(px, renderer.world.heightAt(px, pz), pz);
    ash.rotation.y = heading;
    // Actions.
    const actions = input.takeActions();
    if (actions & ACTION.PAUSE) {
      paused = true;
      pauseEl.classList.remove('hidden');
    }
    if (actions & ACTION.GATHER) {
      const node = nearestNode(renderer.nodes, px, pz);
      if (node) {
        const got = gatherNode(node, state.crafted.includes('axe'));
        state[got.resource] += got.amount;
        state.gathered[got.resource] += got.amount;
        say(`${got.label} — +${got.amount} ${got.resource.toUpperCase()}`);
      } else say('Nothing to gather here.');
    }
    if (actions & ACTION.CRAFT_AXE) tryCraft('axe');
    if (actions & ACTION.CRAFT_TORCH) tryCraft('torch');
    if (actions & ACTION.CRAFT_CAMPFIRE) tryCraft('campfire');
    if (actions & ACTION.CRAFT_SHELTER) tryCraft('shelter');
    if (actions & ACTION.CRAFT_SPEAR) tryCraft('spear');
    if (actions & ACTION.EAT) {
      if (state.berries > 0) {
        state.berries -= 1;
        state.hunger = Math.min(100, state.hunger + 6);
        say('Ate a berry. +6 HUNGER.');
      } else say('No berries. Gather some first.');
    }
    if (actions & ACTION.FEED) {
      const dFire = dist2d(px, pz, 0, 0);
      if (!state.fireLit) say('No fire lit — craft a campfire first (3).');
      else if (dFire > 3) say('Get to the fire to feed it.');
      else if (state.wood < 1) say('No wood. Gather some first.');
      else if (state.fireFuel >= 5) say('THE FIRE IS FULL — it burns at 12m.');
      else {
        state.wood -= 1;
        state.fireFuel = Math.min(5, state.fireFuel + 1);
        say(`FED THE FIRE +1 WOOD — FIRELIGHT ${firelightRadius(state.fireFuel)}m.`);
      }
    }
    if (state.health <= 0 && !over) {
      over = true;
      say('ASH FALLS — the valley keeps the fire. Press Space to try again.');
    }
    if (messageT > 0) messageT -= dt;
    // Camera: third-person, behind Ash, looking across the camp.
    const cam = renderer.camera;
    cam.position.set(px - Math.sin(heading) * 10, renderer.world.heightAt(px, pz) + 6.5, pz - Math.cos(heading) * 10);
    cam.lookAt(px + Math.sin(heading) * 6, 2, pz + Math.cos(heading) * 6);
    // Light follows the clock — only rebuild the rig when the phase changes.
    const phase = night ? 'night' : (t > dayLen - 20 ? 'dawn' : 'day');
    if (phase !== lastPhase) {
      applyTimeOfDay(renderer.scene, renderer.world, phase);
      lastPhase = phase;
    }
    const liveFire = night ? { night: { radius, wolvesAt: radius + WOLF_STANDOFF, dawnIn: formatCountdown(nightLen - (t - dayLen)) } } : {};
    syncHUD({ ...state, day: state.day }, night ? 'night' : 'cover', liveFire);
    renderer.draw();
  }

  function tryCraft(key) {
    const blocked = canCraft(state, key);
    if (blocked) { say(`Cannot craft: ${blocked}.`); return; }
    const r = craftItem(state, key);
    say(`CRAFTED ${r.name} — ${r.answers}.`);
  }

  // Title screen over the day camp.
  renderer.stage('cover', stateForShot('cover', record));
  syncHUD(stateForShot('cover', record), 'cover', record.firelight);
  hud.classList.add('hidden');
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (title.classList.contains('hidden') && !paused && !over) {
      acc += dt;
      while (acc >= STEP) { step(STEP); acc -= STEP; }
    } else {
      renderer.draw();
    }
  }
  requestAnimationFrame(frame);
}

if (RECORD) runRecord();
else if (SHOT) runShot(SHOT);
else runGame();
