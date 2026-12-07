// The shape of the mountain and of the trail that spirals down it.
export const PEAK = 30; // summit height
export const TOP = 7.5; // flat summit radius
export const FOOT = 36; // where the mountain meets the valley
export const START = Math.PI / 2; // trail head faces the first camera (+z)
export const TURNS = 2.2;
const R0 = 6.2;
const R1 = 34;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number, z: number) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), u), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
};

const profile = (r: number) => (r <= TOP ? PEAK : PEAK * Math.pow(Math.max(0, 1 - (r - TOP) / (FOOT - TOP)), 1.3));

export const trailAngle = (s: number) => START + s * TURNS * Math.PI * 2;
export const trailRadius = (s: number) => lerp(R0, R1, s);

/** Nearest trail point (radially) to a ground position. */
export function nearestTrail(x: number, z: number) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), span = TURNS * Math.PI * 2;
  let d = Infinity, radius = 0;
  for (let k = -1; k <= 4; k++) {
    const s = (a - START + k * Math.PI * 2) / span;
    if (s < -0.01 || s > 1) continue;
    const rt = trailRadius(Math.max(0, s));
    if (Math.abs(r - rt) < d) { d = Math.abs(r - rt); radius = rt; }
  }
  return { d, radius };
}

/** Flat pads (stalls, base camp) carved into the slope. */
export type Pad = { x: number; z: number; y: number; r: number };
export const pads: Pad[] = [];

export function height(x: number, z: number) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  const slope = smooth(TOP, TOP + 4, r) * (1 - smooth(FOOT - 5, FOOT + 3, r));
  let y = profile(r);
  y += slope * ((noise(x * 0.17, z * 0.17) - 0.5) * 4 + (noise(x * 0.5, z * 0.5) - 0.5) * 1.1 + Math.sin(a * 9 + r * 0.22) * 0.55);
  y += (1 - slope) * (noise(x * 0.12, z * 0.12) - 0.5) * (r > FOOT ? 1.1 : 0.15);
  const t = nearestTrail(x, z);
  y = lerp(y, profile(t.radius), smooth(3.6, 1.3, t.d));
  for (const p of pads) y = lerp(y, p.y, smooth(p.r + 2.5, p.r, Math.hypot(x - p.x, z - p.z)));
  return y;
}

export function trailPoint(s: number) {
  const a = trailAngle(s), r = trailRadius(s);
  return { x: Math.cos(a) * r, y: profile(r), z: Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) };
}
