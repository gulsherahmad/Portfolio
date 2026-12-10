// Low-poly props, all built from primitives: no downloaded models.
import {
  BoxGeometry, BufferAttribute, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide,
  AdditiveBlending, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, PointLight, SphereGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace, type BufferGeometry, type Material,
} from 'three';

const cache = new Map<string, MeshLambertMaterial>();
export function mat(color: string) {
  let m = cache.get(color);
  if (!m) { m = new MeshLambertMaterial({ color, flatShading: true }); cache.set(color, m); }
  return m;
}
const glow = (color: string) => new MeshBasicMaterial({ color });

let soft: CanvasTexture | null = null;
/** A round dot, bright in the middle and fading out. */
export function glowTexture() {
  if (soft) return soft;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (soft = new CanvasTexture(c));
}

// Everything that changes after dark registers here; the world calls lightUp() with 0..1.
const afterDark: ((n: number) => void)[] = [];
export const lightUp = (n: number) => { for (const fn of afterDark) fn(n); };

/** A soft light around a lamp or a flame. With `auto` it fades in by itself at night. */
export function halo(color: string, size: number, strength = 1, auto = true) {
  const s = new Sprite(new SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, fog: false }));
  s.scale.setScalar(size);
  s.visible = false;
  if (auto) afterDark.push((n) => { s.visible = n > 0.01; s.material.opacity = n * strength; });
  return s;
}
function lamp(parent: Group, color: string, size: number, strength: number, x: number, y: number, z: number) {
  const s = halo(color, size, strength);
  s.position.set(x, y, z);
  parent.add(s);
}

function add(parent: Group, geo: BufferGeometry, material: Material, x = 0, y = 0, z = 0) {
  const m = new Mesh(geo, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const cyl = (r: number, h: number, n = 7) => new CylinderGeometry(r, r, h, n);

export function pine(scale = 1) {
  const g = new Group();
  add(g, cyl(0.12, 0.6, 5), mat('#6b4a2f'), 0, 0.3, 0);
  add(g, new ConeGeometry(0.75, 1.3, 7), mat('#2f5d43'), 0, 1.1, 0);
  add(g, new ConeGeometry(0.55, 1.1, 7), mat('#3a6f4d'), 0, 1.75, 0);
  g.scale.setScalar(scale);
  return g;
}

/** Where the hiker sits at the summit, and which way they face (towards the fire). */
export const CHAIR = { x: 2.15, z: 1.35, turn: -1.05 };

function chair() {
  const g = new Group();
  add(g, box(0.78, 0.09, 0.62), mat('#2f7d8c'), 0, 0.2, 0.02);
  const back = add(g, box(0.78, 0.6, 0.09), mat('#2f7d8c'), 0, 0.6, -0.4);
  back.rotation.x = -0.12;
  for (const x of [-0.36, 0.36]) {
    add(g, box(0.07, 0.2, 0.07), mat('#6b4a2f'), x, 0.08, 0.27);
    add(g, box(0.07, 0.8, 0.07), mat('#6b4a2f'), x, 0.4, -0.36);
  }
  return g;
}

export function camp() {
  const g = new Group();
  // Tent: a three-sided prism lying down, with a dark doorway.
  const tent = new Group();
  const body = add(tent, new CylinderGeometry(1.25, 1.25, 2.4, 3), mat('#e0662b'), 0, 0.62, 0);
  body.rotation.set(-Math.PI / 2, 0, 0);
  const inside = new MeshLambertMaterial({ color: '#3b2318', emissive: '#ffb257', emissiveIntensity: 0 });
  afterDark.push((n) => { inside.emissiveIntensity = n * 0.85; });
  const door = add(tent, new CylinderGeometry(0.7, 0.7, 0.06, 3), inside, 0, 0.35, 1.22);
  door.rotation.set(-Math.PI / 2, 0, 0);
  tent.position.set(-2.4, 0, -0.6);
  tent.rotation.y = 0.55;
  g.add(tent);

  const fire = new Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    add(fire, new IcosahedronGeometry(0.17), mat('#8f8a83'), Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55);
  }
  for (let i = 0; i < 3; i++) {
    const log = add(fire, cyl(0.08, 0.8, 5), mat('#5b3d27'), 0, 0.12, 0);
    log.rotation.set(Math.PI / 2, 0, (i / 3) * Math.PI);
  }
  const flame = new Group();
  add(flame, new ConeGeometry(0.28, 0.75, 6), glow('#ff8a2a'), 0, 0.5, 0);
  add(flame, new ConeGeometry(0.16, 0.45, 6), glow('#ffd54a'), 0, 0.38, 0.1);
  fire.add(flame);
  const light = new PointLight('#ff9a40', 9, 9);
  light.position.y = 0.8;
  fire.add(light);
  lamp(fire, '#ff9a40', 3.6, 0.5, 0, 0.55, 0);
  fire.position.set(0.5, 0, 1.1);
  g.add(fire);

  const log = add(g, cyl(0.2, 1.4, 6), mat('#7a5334'), 0.2, 0.2, 2.9);
  log.rotation.set(0, 0.1, Math.PI / 2);
  const seat = chair();
  seat.position.set(CHAIR.x, 0, CHAIR.z);
  seat.rotation.y = CHAIR.turn;
  g.add(seat);
  add(g, cyl(0.05, 3.2, 5), mat('#6b4a2f'), 2.9, 1.6, -1.8);
  const flag = add(g, new PlaneGeometry(1.1, 0.7), new MeshLambertMaterial({ color: '#d8451f', emissive: '#4a1206', side: DoubleSide }), 3.47, 2.8, -1.8);
  return {
    group: g,
    tick(t: number, night: number) {
      flame.scale.set(1 + Math.sin(t * 11) * 0.08, 1 + Math.sin(t * 8.3) * 0.16 + Math.sin(t * 17) * 0.07, 1);
      light.intensity = (9 + Math.sin(t * 9) * 1.6) * (1 + night * 1.6);
      light.distance = 9 + night * 5;
      flag.rotation.y = Math.sin(t * 2.4) * 0.22;
    },
  };
}

function boardTexture(title: string, kind: string, color: string) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 384;
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff8ea';
  x.fillRect(0, 0, 640, 384);
  x.fillStyle = color;
  x.fillRect(0, 0, 640, 250);
  // A small ridge line drawn on every board.
  x.fillStyle = 'rgba(255,255,255,0.35)';
  x.beginPath(); x.moveTo(0, 250); x.lineTo(190, 70); x.lineTo(300, 180); x.lineTo(420, 40); x.lineTo(640, 250); x.fill();
  x.fillStyle = '#14251f';
  let size = 68;
  do { x.font = `800 ${size}px Archivo, sans-serif`; size -= 4; } while (x.measureText(title).width > 580 && size > 30);
  x.fillText(title, 30, 322);
  x.font = '500 28px Archivo, sans-serif';
  x.fillText(kind, 32, 362);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A trailside stall that shows one project. */
export function stall(title: string, kind: string, color: string) {
  const g = new Group();
  for (const x of [-2.2, 2.2]) add(g, cyl(0.12, 4.7, 6), mat('#7a5334'), x, 2.35, 0);
  add(g, box(4.3, 2.6, 0.18), mat('#7a5334'), 0, 2.65, -0.05);
  add(g, new PlaneGeometry(4.1, 2.46), new MeshBasicMaterial({ map: boardTexture(title, kind, color) }), 0, 2.65, 0.06);
  for (let i = 0; i < 7; i++) {
    const slat = add(g, box(0.72, 0.1, 1.3), mat(i % 2 ? '#fff3df' : color), -2.16 + i * 0.72, 4.6, 0.35);
    slat.rotation.x = 0.28;
  }
  add(g, box(3.2, 0.14, 0.7), mat('#9a6b43'), 0, 0.62, 0.5);
  for (const x of [-1.4, 1.4]) add(g, box(0.14, 0.7, 0.14), mat('#7a5334'), x, 0.35, 0.5);
  add(g, box(0.24, 0.32, 0.24), glow('#ffd884'), 1.4, 0.86, 0.55);
  lamp(g, '#ffcf70', 2.6, 0.75, 1.4, 0.9, 0.75);
  add(g, box(0.45, 0.26, 0.4), mat('#5d7f9c'), -1.3, 0.82, 0.5);
  return g;
}

export function hiker() {
  const g = new Group();
  const body = new Group(); // everything that drops when they sit down
  g.add(body);
  const legs = [-0.13, 0.13].map((x) => {
    const hip = new Group();
    hip.position.set(x, 0.55, 0);
    add(hip, cyl(0.095, 0.29, 5), mat('#33404a'), 0, -0.14, 0);
    const knee = new Group();
    knee.position.y = -0.28;
    add(knee, cyl(0.085, 0.27, 5), mat('#33404a'), 0, -0.13, 0);
    add(knee, box(0.17, 0.09, 0.27), mat('#5b3d27'), 0, -0.225, 0.05);
    hip.add(knee);
    body.add(hip);
    return { hip, knee };
  });
  add(body, new CapsuleGeometry(0.24, 0.35, 3, 7), mat('#d8451f'), 0, 0.92, 0);
  add(body, new SphereGeometry(0.2, 8, 6), mat('#e6b58a'), 0, 1.45, 0);
  add(body, new ConeGeometry(0.23, 0.2, 8), mat('#2f5d43'), 0, 1.66, 0);
  const pack = add(body, box(0.38, 0.5, 0.26), mat('#e7b23c'), 0, 0.98, -0.3);
  g.scale.setScalar(1.15);
  return {
    group: g,
    /** `sit` 0..1 lowers into the chair; `phase` and `amount` swing the legs. */
    pose(sit: number, phase: number, amount: number) {
      legs.forEach(({ hip, knee }, i) => {
        const swing = Math.sin(phase + i * Math.PI);
        hip.rotation.x = swing * 0.6 * amount - (Math.PI / 2) * sit;
        knee.rotation.x = Math.max(0, -swing) * 0.7 * amount + (Math.PI / 2) * sit;
      });
      body.position.y = -0.27 * sit;
      // The pack comes off and rests beside the chair.
      pack.position.set(0.72 * sit, 0.98 - 0.51 * sit, -0.3 + 0.1 * sit);
    },
  };
}

export function car() {
  const g = new Group();
  add(g, box(2.9, 0.7, 1.5), mat('#d8451f'), 0, 0.72, 0);
  add(g, box(1.6, 0.7, 1.4), mat('#d8451f'), -0.25, 1.4, 0);
  add(g, box(1.35, 0.46, 1.44), mat('#2d4552'), -0.25, 1.42, 0);
  add(g, box(1.64, 0.1, 1.44), mat('#fff3df'), -0.25, 1.8, 0);
  add(g, box(0.9, 0.3, 0.8), mat('#5d7f4a'), -0.35, 2.0, 0);
  for (const x of [-0.95, 0.95]) for (const z of [-0.78, 0.78]) {
    const wheel = add(g, cyl(0.4, 0.3, 10), mat('#1f2426'), x, 0.4, z);
    wheel.rotation.x = Math.PI / 2;
    const hub = add(g, cyl(0.16, 0.32, 8), mat('#c9ccc8'), x, 0.4, z);
    hub.rotation.x = Math.PI / 2;
  }
  const lamps = [-0.45, 0.45].map((z) => add(g, box(0.08, 0.2, 0.28), new MeshBasicMaterial({ color: '#ffe9a8' }), 1.48, 0.78, z));
  for (const z of [-0.45, 0.45]) lamp(g, '#fff0b8', 1.5, 0.85, 1.62, 0.78, z);
  return { group: g, lamps };
}

export function balloon() {
  const g = new Group();
  const geo = new SphereGeometry(2.1, 18, 14).toNonIndexed();
  const pos = geo.getAttribute('position') as BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const stripes = ['#d8451f', '#fff3df', '#e7b23c', '#fff3df', '#2f7d8c', '#fff3df'].map((c) => new Color(c));
  for (let i = 0; i < pos.count; i += 3) {
    const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const c = stripes[Math.floor(((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2)) * 18) % stripes.length];
    for (let k = 0; k < 3; k++) c.toArray(colors, (i + k) * 3);
  }
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < 0) {
      const k = 1 - Math.pow(-y / 2.1, 2) * 0.62;
      pos.setXYZ(i, pos.getX(i) * k, y * 1.3, pos.getZ(i) * k);
    }
  }
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const skin = new MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#ff8a3a', emissiveIntensity: 0 });
  afterDark.push((n) => { skin.emissiveIntensity = n * 0.14; }); // lit by its own flame
  add(g, geo, skin, 0, 4.7, 0);
  add(g, box(0.95, 0.7, 0.95), mat('#8a5a35'), 0, 0.55, 0);
  for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) add(g, cyl(0.025, 1.35, 4), mat('#4a3a2c'), x, 1.5, z);
  add(g, new ConeGeometry(0.18, 0.45, 6), glow('#ffb03a'), 0, 1.85, 0);
  lamp(g, '#ff9a30', 3, 0.7, 0, 2, 0);
  return g;
}

export function cloud() {
  const g = new Group();
  const m = new MeshLambertMaterial({ color: '#ffffff', flatShading: true, transparent: true, opacity: 0.92 });
  for (const [x, y, s] of [[0, 0, 1.7], [1.7, -0.2, 1.2], [-1.6, -0.25, 1.1], [0.6, 0.55, 1.1]]) {
    const puff = add(g, new IcosahedronGeometry(s, 0), m, x, y, 0);
    puff.scale.y = 0.6;
  }
  return g;
}
