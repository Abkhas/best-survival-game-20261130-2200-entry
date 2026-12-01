// GREYMAW — render.js. The Three.js scene: one valley, four cameras.
// One job: assemble the world, Ash, the wolves and the nodes, and paint
// each staged shot from its own camera. The scene is built once; shots
// only move the camera, the light and the poses.
import { buildWorld, setFirelightRadius } from './world.js';
import { buildAsh, poseAsh } from './ash.js';
import { placePack, stepPack, setPackRadius } from './wolves.js';
import { applyTimeOfDay } from './daynight.js';
import { placeNodes } from './gather.js';
import { SEED, firelightRadius } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(1280, 800, false);
    this.renderer.setPixelRatio(1);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, 1280 / 800, 0.1, 400);
    this.world = buildWorld(this.scene, SEED);
    this.ash = buildAsh();
    this.scene.add(this.ash.group);
    this.wolves = placePack(this.scene, SEED);
    this.nodes = placeNodes(SEED);
    this.nodeMeshes = this.buildNodes();
    this.time = 0;
    this.shot = null;
  }

  /** Build the resource-node meshes: woodpiles, stones, berry bushes, herbs. */
  buildNodes() {
    const T = THREE;
    const group = new T.Group();
    const woodMat = new T.MeshLambertMaterial({ color: 0x6a4a28 });
    const stoneMat = new T.MeshLambertMaterial({ color: 0x7a7a74 });
    const bushMat = new T.MeshLambertMaterial({ color: 0x2a4a22 });
    const berryMat = new T.MeshBasicMaterial({ color: 0xc0392b });
    const herbMat = new T.MeshLambertMaterial({ color: 0x5a7a3a });
    const meshes = [];
    for (const n of this.nodes) {
      let m = null;
      const y = this.world.heightAt(n.x, n.z);
      if (n.kind === 'woodpile') {
        m = new T.Group();
        for (let i = 0; i < 3; i += 1) {
          const log = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 1.8, 6), woodMat);
          log.rotation.z = Math.PI / 2;
          log.rotation.y = i * 0.5;
          log.position.y = 0.25 + i * 0.35;
          m.add(log);
        }
      } else if (n.kind === 'stone') {
        m = new T.Mesh(new T.BoxGeometry(1.1, 0.9, 0.9), stoneMat);
        m.position.y = 0.45;
        m.rotation.y = n.x;
      } else if (n.kind === 'berries') {
        m = new T.Group();
        const bush = new T.Mesh(new T.SphereGeometry(0.9, 8, 6), bushMat);
        bush.scale.y = 0.7;
        bush.position.y = 0.55;
        m.add(bush);
        for (let i = 0; i < 7; i += 1) {
          const b = new T.Mesh(new T.SphereGeometry(0.09, 6, 6), berryMat);
          const a = (i / 7) * Math.PI * 2;
          b.position.set(Math.cos(a) * 0.7, 0.7 + (i % 2) * 0.25, Math.sin(a) * 0.7);
          m.add(b);
        }
      } else if (n.kind === 'herbs') {
        m = new T.Group();
        for (let i = 0; i < 5; i += 1) {
          const h = new T.Mesh(new T.ConeGeometry(0.16, 0.7, 4), herbMat);
          h.position.set((i - 2) * 0.3, 0.35, ((i * 7) % 3 - 1) * 0.3);
          m.add(h);
        }
      }
      if (m) {
        m.position.set(n.x, y, n.z);
        m.scale.setScalar(n.scale);
        m.userData.node = n;
        group.add(m);
        meshes.push(m);
      }
    }
    this.scene.add(group);
    return meshes;
  }

  /** Stage one shot: time of day, camera, poses, wolf visibility. */
  stage(shot, state) {
    this.shot = shot;
    const W = this.world;
    const ash = this.ash.group;
    // Reset wolves: visible at night, retreating at dawn, hidden by day.
    const wolvesVisible = shot === 'night' || shot === 'dawn';
    for (const w of this.wolves) w.visible = wolvesVisible;
    if (shot === 'cover') {
      applyTimeOfDay(this.scene, W, 'day');
      // Ash at the forest edge, axe raised, gathering a pine.
      ash.position.set(-8.5, W.heightAt(-8.5, 9), 9);
      ash.rotation.y = 0.9;
      poseAsh(this.ash, 'gather');
      // The pack is out of frame by day; the fire is lit but small.
      this.camera.position.set(-16, 7.5, 26);
      this.camera.lookAt(2, 2.5, -6);
    } else if (shot === 'night') {
      applyTimeOfDay(this.scene, W, 'night');
      // Ash at the fire, torch up, spear level — GREYMAW at the edge.
      ash.position.set(-2.2, W.heightAt(-2.2, 1.5), 1.5);
      ash.rotation.y = 2.4;
      poseAsh(this.ash, 'torch');
      // The fire stands at 9 m and the pack has closed in to 11 m —
      // GREYMAW (index 0) closest to camera, at the firelight edge.
      // stepPack places wolves from userData.angle/radius, so set those
      // (a direct position set would be overwritten by the step).
      const nightRadius = firelightRadius(state.fireFuel ?? 0);
      const wolvesAt = nightRadius + 2; // the pack paces 2 m outside the light
      setPackRadius(this.wolves, wolvesAt);
      const gm = this.wolves[0];
      gm.userData.angle = Math.atan2(9.1, -6.2);
      gm.userData.radius = wolvesAt;
      stepPack(this.wolves, 12, 0);
      this.camera.position.set(-13, 5.5, 20);
      this.camera.lookAt(1, 2, -4);
    } else if (shot === 'ledger') {
      applyTimeOfDay(this.scene, W, 'day');
      // Ash gathers on the RIGHT: the ledger card covers the left 780 px,
      // so the forest-edge gather has to live in the visible strip.
      ash.position.set(7, W.heightAt(7, 8), 8);
      ash.rotation.y = 2.2;
      poseAsh(this.ash, 'gather');
      // The ledger card covers the left; the camera looks straight down
      // the valley axis from the south so no pine blocks the right side.
      this.camera.position.set(0, 12, 28);
      this.camera.lookAt(0, 2, -16);
    } else {
      // dawn
      applyTimeOfDay(this.scene, W, 'dawn');
      ash.position.set(-1.2, W.heightAt(-1.2, 2.0), 2.0);
      ash.rotation.y = -2.2;
      poseAsh(this.ash, 'rest');
      // Wolves retreating into the treeline — between the fire and the
      // trees, close enough to read: their amber eyes are the last thing
      // the night leaves behind.
      const retreat = [[8, -12], [14, -16], [4, -18], [18, -10], [0, -22]];
      for (let i = 0; i < this.wolves.length; i += 1) {
        const w = this.wolves[i];
        const [rx, rz] = retreat[i];
        w.position.set(rx, W.heightAt(rx, rz), rz);
        w.rotation.y = Math.atan2(-rx, -rz) + Math.PI / 2;
      }
      this.camera.position.set(-18, 8, 22);
      this.camera.lookAt(3, 2.5, -8);
    }
    // The firelight is the one live value that moves between shots: the
    // ring + glow + light shrink with the fire's fuel (3 m midday, 9 m in
    // the night, 6 m at dusk on the ledger, 3 m at dawn — it held).
    setFirelightRadius(W, firelightRadius(state.fireFuel ?? 0));
    // Animate the fire + smoke + embers a little so the still holds motion.
    this.time = shot === 'night' ? 12 : shot === 'dawn' ? 24 : 6;
    this.animateStill();
  }

  /** One frozen moment of motion: flame flicker, smoke drift, ember rise. */
  animateStill() {
    const t = this.time;
    const W = this.world;
    const flick = 1 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.06;
    W.flame.scale.set(flick, 1 + Math.sin(t * 11) * 0.15, flick);
    W.flameCore.scale.set(flick, 1 + Math.sin(t * 13) * 0.12, flick);
    W.fireLight.intensity *= flick;
    for (let i = 0; i < W.smoke.length; i += 1) {
      const sp = W.smoke[i];
      sp.position.x += Math.sin(t + i) * 0.15;
      sp.position.y += 0.1;
    }
    W.chimneySmoke.position.y += 0.2;
    const ep = W.embers.geometry.attributes.position;
    for (let i = 0; i < ep.count; i += 1) {
      ep.array[i * 3 + 1] += 0.15;
    }
    ep.needsUpdate = true;
    // Pines sway a breath: rotate the cone instanced meshes a touch.
    W.pines.cones.rotation.z = Math.sin(t * 0.5) * 0.004;
  }

  draw() {
    this.renderer.render(this.scene, this.camera);
  }
}
