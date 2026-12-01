// GREYMAW — input.js. Keyboard + mouse. One job: read the player's
// intent each frame (move, gather, craft, eat, feed the fire, pause) and
// hand it to the loop.
export const ACTION = {
  GATHER: 1,
  CRAFT_AXE: 2,
  CRAFT_TORCH: 4,
  CRAFT_CAMPFIRE: 8,
  CRAFT_SHELTER: 16,
  CRAFT_SPEAR: 32,
  EAT: 64,
  PAUSE: 128,
  CONFIRM: 256,
  FEED: 512,
};

const KEYMAP = {
  KeyE: ACTION.GATHER,
  Digit1: ACTION.CRAFT_AXE,
  Digit2: ACTION.CRAFT_TORCH,
  Digit3: ACTION.CRAFT_CAMPFIRE,
  Digit4: ACTION.CRAFT_SHELTER,
  Digit5: ACTION.CRAFT_SPEAR,
  KeyQ: ACTION.EAT,
  KeyF: ACTION.FEED,
  Escape: ACTION.PAUSE,
  Space: ACTION.CONFIRM,
  Enter: ACTION.CONFIRM,
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let clicked = false;

  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code] !== undefined) {
      actions |= KEYMAP[e.code];
      e.preventDefault();
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', () => { clicked = true; });

  /** WASD / arrows movement vector, normalised. */
  function direction() {
    let x = 0;
    let z = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) z -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) z += 1;
    const len = Math.hypot(x, z) || 1;
    return { x: x / len, z: z / len, moving: x !== 0 || z !== 0 };
  }

  function takeActions() {
    const a = actions | (clicked ? ACTION.CONFIRM : 0);
    actions = 0;
    clicked = false;
    return a;
  }

  return { direction, takeActions };
}
