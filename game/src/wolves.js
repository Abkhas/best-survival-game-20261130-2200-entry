// GREYMAW — wolves.js. The wolf pack and the named alpha GREYMAW:
// bigger, scarred, glowing amber eyes. One job: the threat the fire holds
// back. Wolves circle the firelight edge at night, never crossing it —
// and they CLOSE IN as the light shrinks.
import { mulberry32 } from './random.js';
import { FIRELIGHT_RADIUS, PALETTE } from './config.js';
import { PACK } from './sim.js';

/** Build one wolf. `alpha` makes GREYMAW: 1.35×, grey-white, scarred. */
export function buildWolf(def) {
  const T = THREE;
  const g = new T.Group();
  const coat = new T.MeshLambertMaterial({ color: def.alpha ? PALETTE.greymaw : PALETTE.wolf });
  const dark = new T.MeshLambertMaterial({ color: PALETTE.wolfDark });
  const scale = def.size || 1;

  // Body: low, long, prowling.
  const body = new T.Mesh(new T.BoxGeometry(1.5, 0.55, 0.5), coat);
  body.position.y = 0.62;
  g.add(body);
  // Chest + haunch shading.
  const chest = new T.Mesh(new T.BoxGeometry(0.4, 0.6, 0.52), dark);
  chest.position.set(0.55, 0.6, 0);
  g.add(chest);
  // Head: muzzle forward, ears up.
  const head = new T.Mesh(new T.BoxGeometry(0.55, 0.42, 0.42), coat);
  head.position.set(0.95, 0.85, 0);
  g.add(head);
  const muzzle = new T.Mesh(new T.BoxGeometry(0.35, 0.22, 0.26), dark);
  muzzle.position.set(1.3, 0.78, 0);
  g.add(muzzle);
  for (const sz of [-0.14, 0.14]) {
    const ear = new T.Mesh(new T.ConeGeometry(0.09, 0.28, 4), dark);
    ear.position.set(0.85, 1.14, sz);
    g.add(ear);
  }
  // Glowing eyes: two small amber points, the read at night.
  const eyeMat = new T.MeshBasicMaterial({ color: PALETTE.eye });
  for (const sz of [-0.12, 0.12]) {
    const eye = new T.Mesh(new T.SphereGeometry(0.08, 6, 6), eyeMat);
    eye.position.set(1.2, 0.92, sz);
    g.add(eye);
  }
  // GREYMAW's scar: a dark slash across the muzzle.
  if (def.scar) {
    const scar = new T.Mesh(new T.BoxGeometry(0.02, 0.3, 0.05), new T.MeshBasicMaterial({ color: 0x2a1a12 }));
    scar.position.set(1.24, 0.85, 0.1);
    scar.rotation.z = 0.5;
    g.add(scar);
  }
  // Tail: raised, bristling.
  const tail = new T.Mesh(new T.CylinderGeometry(0.07, 0.12, 0.8, 5), dark);
  tail.position.set(-0.9, 0.85, 0);
  tail.rotation.z = 0.9;
  g.add(tail);
  // Legs.
  for (const [lx, lz] of [[0.55, -0.18], [0.55, 0.18], [-0.55, -0.18], [-0.55, 0.18]]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.07, 0.06, 0.55, 5), dark);
    leg.position.set(lx, 0.28, lz);
    g.add(leg);
  }
  g.scale.setScalar(scale);
  g.userData = { def, head };
  return g;
}

/** Place the pack circling the fire's edge (radius just outside 12m). */
export function placePack(scene, seed) {
  const rng = mulberry32(seed * 53 + 11);
  const wolves = [];
  for (let i = 0; i < PACK.length; i += 1) {
    const def = PACK[i];
    const w = buildWolf(def);
    const angle = (i / PACK.length) * Math.PI * 2 + rng() * 0.5;
    const r = FIRELIGHT_RADIUS + 1.5 + rng() * 2.5;
    w.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    w.rotation.y = -angle + Math.PI / 2 + Math.PI; // face the fire
    w.userData.angle = angle;
    w.userData.radius = r;
    w.userData.phase = rng() * Math.PI * 2;
    scene.add(w);
    wolves.push(w);
  }
  return wolves;
}

/** Advance the pack one step: they pace the firelight edge, never crossing. */
export function stepPack(wolves, t, dt) {
  for (const w of wolves) {
    const a = w.userData.angle + dt * 0.05 * (w.userData.def.alpha ? 0.6 : 1);
    w.userData.angle = a;
    const r = w.userData.radius + Math.sin(t * 0.7 + w.userData.phase) * 0.6;
    w.position.x = Math.cos(a) * r;
    w.position.z = Math.sin(a) * r;
    w.rotation.y = -a + Math.PI / 2 + Math.PI;
    // Prowl bob.
    w.position.y = Math.abs(Math.sin(t * 2 + w.userData.phase)) * 0.05;
  }
}

/** Move the whole pack to a given radius from the fire (the alpha
 * closest, the rest fanned out behind it): the wolves approach as the
 * light shrinks. Positions follow on the next stepPack call. */
export function setPackRadius(wolves, radius) {
  for (let i = 0; i < wolves.length; i += 1) {
    wolves[i].userData.radius = radius + i * 0.5;
  }
}
