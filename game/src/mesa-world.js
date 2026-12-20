// The canyon itself: a turquoise river winding between layered red mesas,
// a valley runway, five courier rings and the ranch that wants its cargo.
// Everything is a pure function of position, so the world is identical on
// every load and every machine.

export const WORLD = {
  start: { x: 180, y: 178, z: 540, heading: -0.14 },
  runway: { x: 40, zNear: 820, zFar: 180, width: 46, y: 5 },
  ranch: { x: -300, z: -2520, y: 6 },
  ceiling: 720,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Deterministic hash noise in [0,1) for scatter and surface grain.
export function hash2(x, z) {
  let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// The river's centre line: two lazy sine bends down the canyon.
export function riverX(z) {
  return 260 * Math.sin(z * 0.0016) + 120 * Math.sin(z * 0.0007 + 2.0);
}

// Flat-topped mesa blobs scattered on both banks.
const MESAS = [
  [-620, -300, 430, 210], [720, -700, 520, 250], [-780, -1250, 560, 270],
  [820, -1650, 600, 290], [-700, -2150, 520, 240], [760, 250, 480, 220],
  [-760, 650, 540, 230], [900, -2600, 700, 320], [-950, -2900, 720, 330],
  [0, -3450, 900, 360], [-1150, -700, 620, 300], [1200, -1150, 680, 310],
];

function flatten(h, x, z, cx, cz, rx, rz, target) {
  const d = Math.max(Math.abs(x - cx) / rx, Math.abs(z - cz) / rz);
  return mix(target, h, smooth(0.72, 1.25, d));
}

export function terrainHeight(x, z) {
  const bank = Math.abs(x - riverX(z));
  // Valley floor, then canyon walls climbing away from the water.
  let h = 4 + 95 * smooth(170, 680, bank) + 150 * smooth(620, 1450, bank);
  // Rolling desert undulation so no slope is a perfect ramp.
  h += 14 * Math.sin(x * 0.004 + z * 0.0021) + 9 * Math.sin(z * 0.006 - x * 0.0016);
  for (const [mx, mz, r, top] of MESAS) {
    const d = Math.hypot(x - mx, z - mz) / r;
    if (d < 1.35) h = Math.max(h, mix(top, h, smooth(0.58, 1.12, d)));
  }
  // Far rim mountains close the horizon on every side.
  const rim = Math.hypot(x, z + 1100);
  h += 330 * smooth(2100, 3400, rim);
  // Sediment strata: partly terrace the height so walls read as layers.
  h = mix(h, Math.round(h / 17) * 17, 0.17);
  // The river carves its bed back down through everything.
  h = mix(1.5, h, smooth(26, 120, bank));
  // Hand-flattened places people actually use.
  const r = WORLD.runway;
  h = flatten(h, x, z, r.x, (r.zNear + r.zFar) / 2, 150, 430, r.y - 1);
  h = flatten(h, x, z, WORLD.ranch.x, WORLD.ranch.z, 240, 240, WORLD.ranch.y - 1);
  h = flatten(h, x, z, 330, 860, 190, 170, 5); // home strip apron + hangar
  return h;
}

// Five glowing rings threaded down the canyon, alternating banks.
export const RINGS = [150, -350, -850, -1350, -1850].map((z, i) => ({
  x: riverX(z) + (i % 2 ? -95 : 95),
  y: 158 + (i % 3) * 26,
  z,
  radius: 42,
}));

// Scattered set dressing, seeded once: cacti, rocks, cottonwoods by the
// water, scrub on the slopes. Positions only; the renderer dresses them.
export const PROPS = (() => {
  const props = [];
  for (let i = 0; i < 900; i++) {
    const z = 1250 - hash2(i, 7) * 4600;
    const side = hash2(i, 13) < 0.5 ? -1 : 1;
    const bank = 55 + Math.pow(hash2(i, 21), 1.6) * 1050;
    const x = riverX(z) + side * bank;
    const y = terrainHeight(x, z);
    if (y > 300) continue;
    const kind = bank < 130 ? 'tree' : hash2(i, 31) < 0.42 ? 'cactus' : hash2(i, 37) < 0.55 ? 'rock' : 'scrub';
    props.push({ kind, x, y, z, s: 0.7 + hash2(i, 41) * 0.9, seed: i });
  }
  return props;
})();

// Buildings: home hangar by the runway, the ranch barn and its windmill.
export const BUILDINGS = [
  { kind: 'hangar', x: 215, z: 745, w: 92, d: 70, h: 34, rot: 0.12 },
  { kind: 'tower', x: 150, z: 620, w: 26, d: 26, h: 62, rot: 0 },
  { kind: 'barn', x: WORLD.ranch.x - 95, z: WORLD.ranch.z - 40, w: 84, d: 58, h: 38, rot: -0.2 },
  { kind: 'house', x: WORLD.ranch.x + 120, z: WORLD.ranch.z + 70, w: 52, d: 42, h: 26, rot: 0.3 },
  { kind: 'windmill', x: WORLD.ranch.x + 40, z: WORLD.ranch.z - 110, w: 10, d: 10, h: 74, rot: 0 },
  { kind: 'house', x: 330, z: 905, w: 56, d: 44, h: 27, rot: -0.15 },
];

export { clamp, smooth, mix };
