// GREYMAW — ash.js. ASH, the woodcutter-forager: a hooded figure built
// from authored shapes — cloak, hood, belt, boots, pack — with an outline
// dark under-layer so the silhouette reads at 256px. One job: the hero.
import { PALETTE } from './config.js';

/**
 * Build Ash as a group. `pose` is 'gather' (axe raised, mid-swing),
 * 'torch' (torch in the left hand, spear in the right) or 'rest'
 * (hands at the fire). Returns { group, axe, torch, spear, flame }.
 */
export function buildAsh() {
  const T = THREE;
  const g = new T.Group();
  const cloakMat = new T.MeshLambertMaterial({ color: PALETTE.ashCloak });
  const hoodMat = new T.MeshLambertMaterial({ color: PALETTE.ashHood });
  const skinMat = new T.MeshLambertMaterial({ color: 0xc89a6a });
  const leatherMat = new T.MeshLambertMaterial({ color: 0x5a3a20 });
  const darkMat = new T.MeshLambertMaterial({ color: 0x14100a });

  // Outline under-layer: a slightly larger dark copy of the cloak.
  const outline = new T.Mesh(new T.ConeGeometry(0.72, 2.3, 7), darkMat);
  outline.position.y = 1.15;
  g.add(outline);
  // Cloak body.
  const cloak = new T.Mesh(new T.ConeGeometry(0.62, 2.2, 7), cloakMat);
  cloak.position.y = 1.18;
  g.add(cloak);
  // Belt + buckle.
  const belt = new T.Mesh(new T.CylinderGeometry(0.5, 0.55, 0.16, 7), leatherMat);
  belt.position.y = 1.35;
  g.add(belt);
  // Head + hood.
  const head = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), skinMat);
  head.position.y = 2.5;
  g.add(head);
  const hood = new T.Mesh(new T.ConeGeometry(0.42, 0.75, 7), hoodMat);
  hood.position.y = 2.62;
  g.add(hood);
  // Beard.
  const beard = new T.Mesh(new T.ConeGeometry(0.22, 0.4, 6), new T.MeshLambertMaterial({ color: 0x6a4a28 }));
  beard.position.set(0, 2.28, 0.22);
  beard.rotation.x = 0.25;
  g.add(beard);
  // Backpack + bedroll.
  const pack = new T.Mesh(new T.BoxGeometry(0.5, 0.6, 0.3), leatherMat);
  pack.position.set(0, 1.7, -0.42);
  g.add(pack);
  // Boots.
  for (const sx of [-0.2, 0.2]) {
    const boot = new T.Mesh(new T.BoxGeometry(0.24, 0.3, 0.42), darkMat);
    boot.position.set(sx, 0.15, 0.05);
    g.add(boot);
  }
  // Arms: right arm holds the axe (or spear), left arm holds the torch.
  const armR = new T.Group();
  armR.position.set(0.5, 2.1, 0);
  const armMeshR = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.9, 6), cloakMat);
  armMeshR.position.y = -0.4;
  armR.add(armMeshR);
  g.add(armR);
  const armL = new T.Group();
  armL.position.set(-0.5, 2.1, 0);
  const armMeshL = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.9, 6), cloakMat);
  armMeshL.position.y = -0.4;
  armL.add(armMeshL);
  g.add(armL);

  // Axe: haft + steel head.
  const axe = new T.Group();
  const haft = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.3, 6), leatherMat);
  axe.add(haft);
  const head2 = new T.Mesh(new T.BoxGeometry(0.42, 0.3, 0.06), new T.MeshLambertMaterial({ color: 0x9aa2a8 }));
  head2.position.set(0.2, 0.55, 0);
  axe.add(head2);
  axe.position.set(0, -0.85, 0.1);
  armR.add(axe);

  // Torch: haft + burning head + its own small light.
  const torch = new T.Group();
  const th = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.9, 6), leatherMat);
  torch.add(th);
  const flame = new T.Mesh(
    new T.ConeGeometry(0.16, 0.5, 6),
    new T.MeshBasicMaterial({ color: PALETTE.fire }),
  );
  flame.position.y = 0.6;
  torch.add(flame);
  const tLight = new T.PointLight(0xff8c1a, 1.1, 12, 1.8);
  tLight.position.y = 0.6;
  torch.add(tLight);
  torch.position.set(0, -0.85, 0.1);
  torch.visible = false;
  armL.add(torch);

  // Spear: long haft + stone point.
  const spear = new T.Group();
  const sh = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 2.4, 6), leatherMat);
  spear.add(sh);
  const point = new T.Mesh(new T.ConeGeometry(0.09, 0.35, 4), new T.MeshLambertMaterial({ color: 0x8a8a86 }));
  point.position.y = 1.35;
  spear.add(point);
  spear.position.set(0, -0.6, 0.1);
  spear.visible = false;
  armR.add(spear);

  g.userData = { armR, armL, axe, torch, spear, flame };
  return { group: g, ...g.userData };
}

/** Pose Ash: 'gather' (axe raised), 'torch' (torch + spear), 'rest'. */
export function poseAsh(ash, pose) {
  const { armR, armL, axe, torch, spear } = ash;
  if (pose === 'gather') {
    armR.rotation.x = -2.4; // axe raised high, mid-swing
    armR.rotation.z = -0.4;
    armL.rotation.x = -0.5;
    axe.visible = true;
    torch.visible = false;
    spear.visible = false;
  } else if (pose === 'torch') {
    armR.rotation.x = -0.9; // spear level, ready
    armR.rotation.z = -0.2;
    armL.rotation.x = -1.1; // torch held up
    axe.visible = false;
    torch.visible = true;
    spear.visible = true;
  } else {
    armR.rotation.x = -0.4;
    armL.rotation.x = -0.4;
    axe.visible = true;
    torch.visible = false;
    spear.visible = false;
  }
}
