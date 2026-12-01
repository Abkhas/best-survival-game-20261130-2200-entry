// GREYMAW — daynight.js. The day-night rhythm: golden day, dark blue
// night with stars and moon, pink-orange dawn. One job: the light, the
// sky and the fog for each time of day — the rhythm that changes what is
// safe.
import { PALETTE } from './config.js';

/** Apply a time-of-day lighting rig to the scene. `when` is 'day' | 'night' | 'dawn'. */
export function applyTimeOfDay(scene, world, when) {
  const T = THREE;
  // Remove any previous rig.
  if (scene.userData.rig) {
    const rig = scene.userData.rig;
    scene.remove(rig.sun);
    scene.remove(rig.hemi);
    if (rig.moonLight) scene.remove(rig.moonLight);
  }
  let sun;
  let hemi;
  let moonLight = null;
  if (when === 'day') {
    scene.background = new T.Color(PALETTE.daySky);
    scene.fog = new T.Fog(PALETTE.dayFog, 55, 130);
    sun = new T.DirectionalLight(PALETTE.daySun, 1.5);
    sun.position.set(30, 42, 18);
    hemi = new T.HemisphereLight(0xbfd8e8, 0x5a6a3a, 0.85);
    world.stars.material.opacity = 0;
    world.moon.material.opacity = 0;
    world.birds.visible = true;
    world.mist.children.forEach((m) => { m.material.opacity = 0; });
    world.glint.material.opacity = 0.5;
    world.glint.material.color.setHex(0xffd98a);
    world.lake.material.color.setHex(PALETTE.lake);
    world.fireLight.intensity = 0.7;
    world.fireRing.material.opacity = 0.35;
    world.fireGlow.material.opacity = 0.35;
  } else if (when === 'night') {
    scene.background = new T.Color(PALETTE.nightSky);
    scene.fog = new T.Fog(PALETTE.nightFog, 30, 95);
    sun = new T.DirectionalLight(PALETTE.nightMoon, 0.22);
    sun.position.set(-24, 30, -14);
    hemi = new T.HemisphereLight(0x1a2a4a, 0x0a0f14, 0.5);
    moonLight = new T.DirectionalLight(0xcfd8ff, 0.35);
    moonLight.position.set(38, 42, -70);
    scene.add(moonLight);
    world.stars.material.opacity = 0.9;
    world.moon.material.opacity = 0.95;
    world.birds.visible = false;
    world.mist.children.forEach((m) => { m.material.opacity = 0; });
    world.glint.material.opacity = 0.12;
    world.lake.material.color.setHex(0x16283e);
    world.fireLight.intensity = 2.6;
    world.fireRing.material.opacity = 0.95;
    world.fireGlow.material.opacity = 0.9;
  } else {
    // dawn
    scene.background = new T.Color(PALETTE.dawnSky);
    scene.fog = new T.Fog(PALETTE.dawnFog, 40, 120);
    sun = new T.DirectionalLight(0xffb070, 1.8);
    sun.position.set(-42, 12, -20);
    hemi = new T.HemisphereLight(0xe8b890, 0x4a5a3a, 0.9);
    world.stars.material.opacity = 0.12;
    world.moon.material.opacity = 0.25;
    world.birds.visible = true;
    world.mist.children.forEach((m) => { m.material.opacity = 0.55; });
    world.glint.material.opacity = 0.8;
    world.glint.material.color.setHex(0xffb060);
    world.lake.material.color.setHex(PALETTE.lakeDawn);
    world.fireLight.intensity = 1.4;
    world.fireRing.material.opacity = 0.5;
    world.fireGlow.material.opacity = 0.5;
  }
  scene.add(sun);
  scene.add(hemi);
  scene.userData.rig = { sun, hemi, moonLight };
  return scene.userData.rig;
}
