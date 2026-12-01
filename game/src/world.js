// GREYMAW — world.js. The pine island valley: terrain, lake, forest,
// ruined cabin, stone circle, campfire, shelter, and the storm front on
// the horizon. One job: build the place. Everything is seeded — the same
// seed builds the same valley.
import { mulberry32, clamp } from './random.js';
import { WORLD, PALETTE } from './config.js';

/** Small value-noise heightfield: smooth hills, a flat camp, a lake bowl. */
function heightAt(x, z, rng) {
  // Two octaves of value noise from a seeded hash grid.
  const hash = (ix, iz) => {
    let h = (ix * 374761393 + iz * 668265263) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1;
  };
  const noise = (nx, nz) => {
    const ix = Math.floor(nx);
    const iz = Math.floor(nz);
    const fx = nx - ix;
    const fz = nz - iz;
    const sx = fx * fx * (3 - 2 * fx);
    const sz = fz * fz * (3 - 2 * fz);
    const a = hash(ix, iz);
    const b = hash(ix + 1, iz);
    const c = hash(ix, iz + 1);
    const d = hash(ix + 1, iz + 1);
    return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
  };
  let h = noise(x * 0.045 + 7, z * 0.045 + 3) * 2.2 + noise(x * 0.11 + 2, z * 0.11 + 9) * 0.7;
  // Flatten the camp clearing and the lake bowl; raise the valley rim.
  const dCamp = Math.sqrt(x * x + z * z);
  const dLake = Math.sqrt((x - WORLD.lakeCenter.x) ** 2 + (z - WORLD.lakeCenter.z) ** 2);
  const rim = Math.max(0, (Math.abs(x) + Math.abs(z)) / 2 - 46) * 0.35;
  h = h * clamp((dCamp - 10) / 14, 0, 1) + rim;
  if (dLake < WORLD.lakeRadius + 4) h = -1.4 + (dLake - WORLD.lakeRadius) * 0.25;
  return h;
}

/** A soft radial-gradient canvas texture (smoke, embers, fire glow). */
function radialTexture(inner, outer, size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/** A wooden sign's face, drawn as game art: the fire's own label — the
 * shrinking ladder, carved, not an annotation box. */
function signTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6a4a28';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#4a3220';
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 240);
  g.fillStyle = '#ffe9a8';
  g.textAlign = 'center';
  g.font = 'bold 58px Georgia, serif';
  g.fillText('FIRELIGHT SHRINKS', 256, 96);
  g.font = 'bold 46px Georgia, serif';
  g.fillText('12m → 9m → 6m → 3m', 256, 162);
  g.font = 'italic 28px Georgia, serif';
  g.fillStyle = '#e8d9a0';
  g.fillText('— feed it or they come —', 256, 214);
  return new THREE.CanvasTexture(c);
}

/** Set the firelight's live radius (metres): the ground ring, the glow
 * pool and the point light all shrink with the fire's fuel. The ring is
 * built at 12 m, so it scales by r/12. At 0 the fire is out: ring, glow,
 * flame and light all go dark. */
export function setFirelightRadius(world, radius) {
  const r = Math.max(0, radius);
  const s = r / 12;
  if (world.fireRing) world.fireRing.scale.setScalar(s);
  if (world.fireGlow) world.fireGlow.scale.setScalar(s);
  if (world.flame) world.flame.visible = r > 0;
  if (world.flameCore) world.flameCore.visible = r > 0;
  if (world.fireLight) {
    world.fireLight.distance = r + 14;
    world.fireLight.visible = r > 0;
  }
}

export function buildWorld(scene, seed) {
  const rng = mulberry32(seed * 17 + 3);
  const T = THREE;
  const handles = {};

  // ---- terrain ----
  const seg = 72;
  const geo = new T.PlaneGeometry(WORLD.size, WORLD.size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const grass = new T.Color(0x5a7038);
  const grassDry = new T.Color(0x7a7a44);
  const dirt = new T.Color(0x6a5138);
  const sand = new T.Color(0x9a8a62);
  const tmp = new T.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z, rng);
    pos.setY(i, h);
    const dCamp = Math.sqrt(x * x + z * z);
    const dLake = Math.sqrt((x - WORLD.lakeCenter.x) ** 2 + (z - WORLD.lakeCenter.z) ** 2);
    tmp.copy(grass).lerp(grassDry, clamp(rng() * 0.5 + (h > 1 ? 0.3 : 0), 0, 0.6));
    if (dCamp < 13) tmp.lerp(dirt, clamp((13 - dCamp) / 6, 0, 0.8));
    if (dLake < WORLD.lakeRadius + 3) tmp.lerp(sand, clamp((WORLD.lakeRadius + 3 - dLake) / 4, 0, 0.9));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrain = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
  terrain.receiveShadow = true;
  scene.add(terrain);
  handles.terrain = terrain;
  handles.heightAt = (x, z) => heightAt(x, z, rng);

  // ---- lake ----
  const lake = new T.Mesh(
    new T.CircleGeometry(WORLD.lakeRadius, 40),
    new T.MeshLambertMaterial({ color: PALETTE.lake, transparent: true, opacity: 0.92 }),
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(WORLD.lakeCenter.x, -0.9, WORLD.lakeCenter.z);
  scene.add(lake);
  handles.lake = lake;
  // Sun-glint path on the lake (day + dawn): a bright additive strip.
  const glint = new T.Mesh(
    new T.PlaneGeometry(26, 4),
    new T.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }),
  );
  glint.rotation.x = -Math.PI / 2;
  glint.rotation.z = 0.6;
  glint.position.set(WORLD.lakeCenter.x + 6, -0.8, WORLD.lakeCenter.z);
  scene.add(glint);
  handles.glint = glint;

  // ---- pines (instanced: trunk + two cone layers) ----
  const pineCount = 64;
  const pineRng = mulberry32(seed * 31 + 7);
  const trunkGeo = new T.CylinderGeometry(0.28, 0.42, 3.2, 6);
  const coneGeo = new T.ConeGeometry(2.2, 4.6, 7);
  const cone2Geo = new T.ConeGeometry(1.5, 3.4, 7);
  const trunkMat = new T.MeshLambertMaterial({ color: PALETTE.trunk });
  const pineMat = new T.MeshLambertMaterial({ color: PALETTE.pine });
  const pineMat2 = new T.MeshLambertMaterial({ color: PALETTE.pineDark });
  const trunks = new T.InstancedMesh(trunkGeo, trunkMat, pineCount);
  const cones = new T.InstancedMesh(coneGeo, pineMat, pineCount);
  const cones2 = new T.InstancedMesh(cone2Geo, pineMat2, pineCount);
  const m = new T.Matrix4();
  const q = new T.Quaternion();
  const s = new T.Vector3();
  const p = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  let placed = 0;
  for (let i = 0; i < pineCount + 40 && placed < pineCount; i += 1) {
    const a = pineRng() * Math.PI * 2;
    const r = 30 + pineRng() * 26;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r * 0.85;
    const dLake = Math.sqrt((x - WORLD.lakeCenter.x) ** 2 + (z - WORLD.lakeCenter.z) ** 2);
    if (dLake < WORLD.lakeRadius + 2) continue;
    if (Math.sqrt((x - WORLD.cabin.x) ** 2 + (z - WORLD.cabin.z) ** 2) < 7) continue;
    const sc = 0.8 + pineRng() * 0.7;
    const y = heightAt(x, z, rng);
    const sway = pineRng() * Math.PI * 2;
    q.setFromAxisAngle(up, sway);
    s.set(sc, sc, sc);
    p.set(x, y + 1.6 * sc, z);
    m.compose(p, q, s);
    trunks.setMatrixAt(placed, m);
    p.set(x, y + (3.2 + 2.0) * sc, z);
    m.compose(p, q, s);
    cones.setMatrixAt(placed, m);
    p.set(x, y + (3.2 + 4.4) * sc, z);
    m.compose(p, q, s);
    cones2.setMatrixAt(placed, m);
    placed += 1;
  }
  trunks.count = placed;
  cones.count = placed;
  cones2.count = placed;
  scene.add(trunks, cones, cones2);
  handles.pines = { trunks, cones, cones2, count: placed };

  // ---- ruined cabin ----
  const cabin = new T.Group();
  const wallMat = new T.MeshLambertMaterial({ color: 0x5a4632 });
  const roofMat = new T.MeshLambertMaterial({ color: 0x3a2e22 });
  const mkBox = (w, h, d, x, y, z, ry = 0) => {
    const b = new T.Mesh(new T.BoxGeometry(w, h, d), wallMat);
    b.position.set(x, y, z);
    b.rotation.y = ry;
    cabin.add(b);
    return b;
  };
  mkBox(7, 3.4, 0.4, 0, 1.7, -2.4); // back wall
  mkBox(7, 3.4, 0.4, 0, 1.7, 2.4); // front wall (door gap is faked by a dark inset)
  mkBox(0.4, 3.4, 5.2, -3.4, 1.7, 0); // west wall
  mkBox(0.4, 2.2, 5.2, 3.4, 1.1, 0); // east wall, half-collapsed
  const roof = new T.Mesh(new T.BoxGeometry(8.4, 0.3, 6.4), roofMat);
  roof.position.set(0.6, 3.9, -0.4);
  roof.rotation.z = 0.22;
  roof.rotation.x = -0.08;
  cabin.add(roof);
  const chimney = new T.Mesh(new T.BoxGeometry(0.9, 3.2, 0.9), new T.MeshLambertMaterial({ color: 0x6a6a66 }));
  chimney.position.set(-2.4, 3.4, -1.6);
  cabin.add(chimney);
  // dark doorway
  const door = new T.Mesh(new T.PlaneGeometry(1.4, 2.4), new T.MeshBasicMaterial({ color: 0x0a0806 }));
  door.position.set(0, 1.2, 2.62);
  cabin.add(door);
  cabin.position.set(WORLD.cabin.x, heightAt(WORLD.cabin.x, WORLD.cabin.z, rng), WORLD.cabin.z);
  cabin.rotation.y = 0.5;
  scene.add(cabin);
  handles.cabin = cabin;
  handles.chimneyTop = new T.Vector3(WORLD.cabin.x - 2.4, heightAt(WORLD.cabin.x, WORLD.cabin.z, rng) + 5, WORLD.cabin.z - 1.6);

  // ---- stone circle ----
  const stones = new T.Group();
  const stoneMat = new T.MeshLambertMaterial({ color: 0x7a7a74 });
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const st = new T.Mesh(new T.BoxGeometry(0.9, 2.2 + rng() * 1.2, 0.6), stoneMat);
    st.position.set(WORLD.stones.x + Math.cos(a) * 5, heightAt(WORLD.stones.x + Math.cos(a) * 5, WORLD.stones.z + Math.sin(a) * 5, rng) + 1.1, WORLD.stones.z + Math.sin(a) * 5);
    st.rotation.y = a + rng() * 0.4;
    st.rotation.z = (rng() - 0.5) * 0.16;
    stones.add(st);
  }
  scene.add(stones);
  handles.stones = stones;

  // ---- campfire: stone ring, logs, fire cone, light, embers, smoke ----
  const fire = new T.Group();
  const fireY = heightAt(0, 0, rng);
  fire.position.set(0, fireY, 0);
  const ringMat = new T.MeshLambertMaterial({ color: 0x6a6a66 });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const st = new T.Mesh(new T.BoxGeometry(0.5, 0.4, 0.4), ringMat);
    st.position.set(Math.cos(a) * 1.1, 0.2, Math.sin(a) * 1.1);
    st.rotation.y = a;
    fire.add(st);
  }
  const logMat = new T.MeshLambertMaterial({ color: 0x3a2412 });
  for (let i = 0; i < 3; i += 1) {
    const log = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 1.6, 6), logMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 3) * Math.PI;
    log.position.y = 0.25;
    fire.add(log);
  }
  const flame = new T.Mesh(
    new T.ConeGeometry(0.55, 1.5, 8),
    new T.MeshBasicMaterial({ color: PALETTE.fire, transparent: true, opacity: 0.95 }),
  );
  flame.position.y = 1.0;
  fire.add(flame);
  const flameCore = new T.Mesh(
    new T.ConeGeometry(0.28, 0.9, 8),
    new T.MeshBasicMaterial({ color: PALETTE.ember }),
  );
  flameCore.position.y = 0.85;
  fire.add(flameCore);
  const fireLight = new T.PointLight(0xff8c1a, 2.2, 26, 1.6);
  fireLight.position.set(0, 1.6, 0);
  fire.add(fireLight);
  scene.add(fire);
  handles.fire = fire;
  handles.flame = flame;
  handles.flameCore = flameCore;
  handles.fireLight = fireLight;

  // Firelight circle: the 12m safe zone, drawn on the ground.
  const ring = new T.Mesh(
    new T.RingGeometry(11.6, 12, 64),
    new T.MeshBasicMaterial({ color: PALETTE.ember, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, fireY + 0.12, 0);
  scene.add(ring);
  handles.fireRing = ring;
  const glowTex = radialTexture('rgba(255,180,60,0.55)', 'rgba(255,140,26,0)');
  const glow = new T.Mesh(
    new T.PlaneGeometry(24, 24),
    new T.MeshBasicMaterial({ map: glowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, fireY + 0.1, 0);
  scene.add(glow);
  handles.fireGlow = glow;

  // Embers: small bright points rising from the fire.
  const emberCount = 26;
  const emberGeo = new T.BufferGeometry();
  const emberPos = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i += 1) {
    emberPos[i * 3] = (rng() - 0.5) * 1.2;
    emberPos[i * 3 + 1] = rng() * 3;
    emberPos[i * 3 + 2] = (rng() - 0.5) * 1.2;
  }
  emberGeo.setAttribute('position', new T.BufferAttribute(emberPos, 3));
  const embers = new T.Points(emberGeo, new T.PointsMaterial({ color: PALETTE.ember, size: 0.22, transparent: true, opacity: 0.95 }));
  embers.position.set(0, fireY + 0.6, 0);
  scene.add(embers);
  handles.embers = embers;

  // Smoke: soft sprites rising from the fire and the cabin chimney.
  const smokeTex = radialTexture('rgba(200,200,200,0.35)', 'rgba(200,200,200,0)');
  const smokeMat = new T.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false });
  const smoke = [];
  for (let i = 0; i < 5; i += 1) {
    const sp = new T.Sprite(smokeMat);
    sp.position.set((rng() - 0.5) * 0.4, fireY + 2 + i * 1.1, (rng() - 0.5) * 0.4);
    sp.scale.set(1.2 + i * 0.5, 1.2 + i * 0.5, 1);
    sp.material = smokeMat;
    scene.add(sp);
    smoke.push(sp);
  }
  const chimneySmoke = new T.Sprite(smokeMat.clone());
  chimneySmoke.position.copy(handles.chimneyTop);
  chimneySmoke.scale.set(2.4, 2.4, 1);
  scene.add(chimneySmoke);
  handles.smoke = smoke;
  handles.chimneySmoke = chimneySmoke;

  // Wooden sign by the fire: the fire's own label, carved game art.
  const sign = new T.Group();
  const post = new T.Mesh(new T.BoxGeometry(0.18, 2.2, 0.18), new T.MeshLambertMaterial({ color: 0x4a3220 }));
  post.position.y = 1.1;
  sign.add(post);
  const board = new T.Mesh(
    new T.BoxGeometry(3.1, 1.55, 0.12),
    new T.MeshLambertMaterial({ map: signTexture() }),
  );
  board.position.y = 2.2;
  sign.add(board);
  sign.position.set(2.6, heightAt(2.6, 2.2, rng), 2.2);
  sign.rotation.y = -0.7;
  scene.add(sign);
  handles.sign = sign;

  // ---- shelter: lean-to of planks + pine boughs ----
  const shelter = new T.Group();
  const plankMat = new T.MeshLambertMaterial({ color: 0x7a5a34 });
  const boughMat = new T.MeshLambertMaterial({ color: PALETTE.pineDark });
  const postMat = new T.MeshLambertMaterial({ color: 0x4a3220 });
  for (const sx of [-1.4, 1.4]) {
    const post2 = new T.Mesh(new T.CylinderGeometry(0.12, 0.14, 2.2, 6), postMat);
    post2.position.set(sx, 1.1, 0);
    shelter.add(post2);
  }
  const roof2 = new T.Mesh(new T.BoxGeometry(3.6, 0.16, 2.6), plankMat);
  roof2.position.set(0, 2.1, 0.2);
  roof2.rotation.x = -0.5;
  shelter.add(roof2);
  for (let i = 0; i < 5; i += 1) {
    const bough = new T.Mesh(new T.ConeGeometry(0.9, 1.8, 5), boughMat);
    bough.position.set(-1.4 + i * 0.7, 2.5, 0.1);
    bough.rotation.x = -0.9;
    shelter.add(bough);
  }
  const bedroll = new T.Mesh(new T.BoxGeometry(1.8, 0.25, 0.8), new T.MeshLambertMaterial({ color: 0x8a2a22 }));
  bedroll.position.set(0, 0.35, 0.4);
  shelter.add(bedroll);
  shelter.position.set(WORLD.shelter.x, heightAt(WORLD.shelter.x, WORLD.shelter.z, rng), WORLD.shelter.z);
  shelter.rotation.y = -0.9;
  scene.add(shelter);
  handles.shelter = shelter;

  // ---- storm front: the dark wall on the north-east horizon ----
  // Flat, low and far — a cloud wall on the horizon, not boulders in the sky.
  const storm = new T.Group();
  const cloudMat = new T.MeshLambertMaterial({ color: 0x2e2e38, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 9; i += 1) {
    const cl = new T.Mesh(new T.SphereGeometry(7 + rng() * 5, 8, 6), cloudMat);
    cl.position.set(-42 + i * 9.5 + (rng() - 0.5) * 3, 4 + rng() * 4, -68 - rng() * 6);
    cl.scale.y = 0.22;
    storm.add(cl);
  }
  scene.add(storm);
  handles.storm = storm;

  // ---- birds (day): small dark V shapes in the sky ----
  const birds = new T.Group();
  const birdMat = new T.MeshBasicMaterial({ color: 0x1a1a1a });
  for (let i = 0; i < 5; i += 1) {
    const b = new T.Group();
    const w1 = new T.Mesh(new T.BoxGeometry(0.9, 0.06, 0.18), birdMat);
    w1.rotation.z = 0.5;
    const w2 = new T.Mesh(new T.BoxGeometry(0.9, 0.06, 0.18), birdMat);
    w2.rotation.z = -0.5;
    b.add(w1, w2);
    b.position.set(-20 + rng() * 40, 16 + rng() * 8, -30 - rng() * 20);
    birds.add(b);
  }
  scene.add(birds);
  handles.birds = birds;

  // ---- stars + moon (night) ----
  const starCount = 220;
  const starGeo = new T.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const a = rng() * Math.PI * 2;
    const e = 0.15 + rng() * 1.2;
    const r = 120;
    starPos[i * 3] = Math.cos(a) * Math.cos(e) * r;
    starPos[i * 3 + 1] = Math.sin(e) * r;
    starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
  const stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xdde4ff, size: 0.5, transparent: true, opacity: 0 }));
  scene.add(stars);
  handles.stars = stars;
  const moon = new T.Mesh(
    new T.CircleGeometry(3.2, 24),
    new T.MeshBasicMaterial({ color: 0xe8ecff, transparent: true, opacity: 0 }),
  );
  moon.position.set(38, 42, -70);
  moon.lookAt(0, 0, 0);
  scene.add(moon);
  handles.moon = moon;

  // ---- dawn mist: soft low planes over the valley ----
  const mistTex = radialTexture('rgba(230,210,190,0.5)', 'rgba(230,210,190,0)');
  const mist = new T.Group();
  for (let i = 0; i < 6; i += 1) {
    const mp = new T.Mesh(
      new T.PlaneGeometry(26, 7),
      new T.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0, depthWrite: false }),
    );
    mp.position.set(-24 + rng() * 48, 1.2 + rng() * 1.2, -26 + rng() * 40);
    mp.rotation.y = rng() * Math.PI;
    mist.add(mp);
  }
  scene.add(mist);
  handles.mist = mist;

  return handles;
}
