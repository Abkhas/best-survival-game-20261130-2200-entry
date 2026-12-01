// GREYMAW — gather.js. The valley's resources: where they grow, what
// they give, and the gather action. Positions are seeded — the same seed
// puts the same pine, stone and berry bush in the same place every run.
import { mulberry32, dist2d } from './random.js';
import { WORLD } from './config.js';

/** Resource node kinds: what they look like and what they yield. */
export const NODE_KINDS = {
  pine: { yield: 'wood', amount: 2, label: 'PINE — FELL FOR WOOD' },
  woodpile: { yield: 'wood', amount: 3, label: 'FALLEN LOG — WOOD' },
  stone: { yield: 'stone', amount: 2, label: 'STONE OUTCROP' },
  berries: { yield: 'berries', amount: 2, label: 'BERRY BUSH' },
  herbs: { yield: 'herbs', amount: 1, label: 'HERB PATCH' },
};

/**
 * Place the valley's resource nodes (seeded). Pines ring the camp at the
 * treeline; woodpiles, stone, berries and herbs scatter between camp and
 * lake, never inside the firelight circle or the lake.
 */
export function placeNodes(seed) {
  const rng = mulberry32(seed * 31 + 7);
  const nodes = [];
  const clearOf = (x, z) => dist2d(x, z, 0, 0) > 14 && dist2d(x, z, WORLD.lakeCenter.x, WORLD.lakeCenter.z) > WORLD.lakeRadius + 3;

  // Pines: the forest ring, denser to the north and east.
  for (let i = 0; i < 64; i += 1) {
    const a = rng() * Math.PI * 2;
    const r = 30 + rng() * 26;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r * 0.85;
    if (dist2d(x, z, WORLD.lakeCenter.x, WORLD.lakeCenter.z) < WORLD.lakeRadius + 2) continue;
    if (dist2d(x, z, WORLD.cabin.x, WORLD.cabin.z) < 7) continue;
    nodes.push({ kind: 'pine', x, z, scale: 0.8 + rng() * 0.7, sway: rng() * Math.PI * 2, gathered: false });
  }
  // Fallen logs, stone outcrops, berry bushes, herb patches.
  const scatter = (kind, n, rMin, rMax) => {
    for (let i = 0; i < n; i += 1) {
      const a = rng() * Math.PI * 2;
      const r = rMin + rng() * (rMax - rMin);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!clearOf(x, z)) continue;
      nodes.push({ kind, x, z, scale: 0.8 + rng() * 0.5, gathered: false });
    }
  };
  scatter('woodpile', 7, 16, 40);
  scatter('stone', 8, 16, 44);
  scatter('berries', 9, 15, 38);
  scatter('herbs', 8, 14, 34);
  return nodes;
}

/** The nearest ungathered node within reach of (x, z), or null. */
export function nearestNode(nodes, x, z, reach = 3.2) {
  let best = null;
  let bestD = reach;
  for (const n of nodes) {
    if (n.gathered) continue;
    const d = dist2d(x, z, n.x, n.z);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

/** Gather a node: mark it spent and return what it yields. */
export function gatherNode(node, hasAxe) {
  if (!node || node.gathered) return null;
  node.gathered = true;
  const kind = NODE_KINDS[node.kind];
  const amount = node.kind === 'pine' && hasAxe ? kind.amount * 2 : kind.amount;
  return { resource: kind.yield, amount, label: kind.label };
}
