// One renderer and one world, created once and kept across page changes.
// `u` is the only input that matters: 0 = summit, 1..n = project stops, n+1 = base camp.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CubicBezierCurve3, CylinderGeometry, DirectionalLight, Fog, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D,
  PerspectiveCamera, Raycaster, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { FOOT, PEAK, START, TOP, clamp, height, lerp, nearestTrail, pads, smooth, trailAngle, trailPoint } from './terrain';
import { CHAIR, balloon, camp, car, cloud, hiker, lightUp, mat, pine, stall } from './props';
import { nightSky } from './night';

export type Stop = { title: string; kind: string; color: string };
export type Pick = 'car' | 'balloon' | null;

// Views are turned off the straight line to the peak, so sky and valley show past its flank.
const YAW_STOP = 0.62;
const YAW_BASE = 0.4;
const view = (s: number, yaw: number) => ({ x: Math.cos(trailAngle(s) + yaw), z: Math.sin(trailAngle(s) + yaw) });

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const SKY = [
  ['#8fbfe3', '#f7e4cc'], // summit: early light
  ['#7fb6e0', '#dcedf0'], // on the way down: clear day
  ['#8d9fd0', '#f8c88e'], // base camp: evening
].map(([a, b]) => [new Color(a), new Color(b)] as const);

// After dark the same lights turn cool and low.
const NIGHT_SKY = [new Color('#060b20'), new Color('#27395f')];
const SUN = { day: new Color('#fff1d6'), dusk: new Color('#ffb46a'), moon: new Color('#b4c6ff') };
const AIR = { day: new Color('#eaf4ff'), night: new Color('#7f96d8') };
const GROUND = { day: new Color('#5b6b45'), night: new Color('#222c48') };

function terrainMesh() {
  const radii: number[] = [];
  for (let r = 0; r <= FOOT + 8; r += 0.55) radii.push(r);
  for (let r = FOOT + 11; r <= 170; r += (r - FOOT) * 0.22) radii.push(r);
  const seg = 200;
  const verts: Vector3[][] = radii.map((r) =>
    Array.from({ length: seg }, (_, j) => {
      const a = (j / seg) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      return new Vector3(x, height(x, z), z);
    }),
  );
  const pos: number[] = [], col: number[] = [];
  const c = new Color(), ab = new Vector3(), ac = new Vector3();
  const face = (a: Vector3, b: Vector3, d: Vector3) => {
    const n = ab.subVectors(b, a).cross(ac.subVectors(d, a)).normalize();
    const x = (a.x + b.x + d.x) / 3, y = (a.y + b.y + d.y) / 3, z = (a.z + b.z + d.z) / 3;
    const r = Math.hypot(x, z), t = nearestTrail(x, z);
    if (t.d < 0.75 && r < FOOT) c.set('#d3b07a');
    else if (Math.abs(n.y) < 0.56) c.set(y > 22 ? '#b9b0a0' : '#ab9f8c');
    else if (r < TOP + 0.5) c.set('#8fae5c');
    else if (y > 21) c.set('#a3b077');
    else if (y > 9) c.set('#86a85e');
    else c.set(r > FOOT ? '#97bb66' : '#7aa355');
    c.offsetHSL(0, 0, (rand() - 0.5) * 0.07);
    for (const v of [a, b, d]) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
  };
  for (let i = 0; i < radii.length - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg;
      const a = verts[i][j], b = verts[i][k], d = verts[i + 1][k], e = verts[i + 1][j];
      face(a, b, d);
      face(a, d, e);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.computeVertexNormals();
  return new Mesh(geo, new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

function forest(count: number, blocked: (x: number, z: number) => boolean) {
  const spots: { x: number; y: number; z: number; s: number }[] = [];
  for (let tries = 0; spots.length < count && tries < count * 8; tries++) {
    const a = rand() * Math.PI * 2, r = TOP + 2 + Math.pow(rand(), 0.8) * 58;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, y = height(x, z);
    if (y > 24 || nearestTrail(x, z).d < 2.3 || blocked(x, z)) continue;
    spots.push({ x, y: y - 0.15, z, s: 0.6 + rand() * 0.85 });
  }
  const parts = [
    { geo: new CylinderGeometry(0.12, 0.12, 0.6, 5).translate(0, 0.3, 0), color: '#6b4a2f' },
    { geo: new ConeGeometry(0.75, 1.3, 6).translate(0, 1.1, 0), color: '#2f5d43' },
    { geo: new ConeGeometry(0.55, 1.1, 6).translate(0, 1.75, 0), color: '#3a6f4d' },
  ];
  const group = new Group(), m = new Matrix4(), tint = new Color();
  const tints = spots.map(() => (rand() - 0.5) * 0.1);
  for (const part of parts) {
    const mesh = new InstancedMesh(part.geo, new MeshLambertMaterial({ flatShading: true }), spots.length);
    spots.forEach((p, i) => {
      mesh.setMatrixAt(i, m.makeScale(p.s, p.s, p.s).setPosition(p.x, p.y, p.z));
      mesh.setColorAt(i, tint.set(part.color).offsetHSL(0, 0, tints[i]));
    });
    group.add(mesh);
  }
  return group;
}

export function createWorld(host: HTMLElement, stops: Stop[]) {
  const handheld = matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, handheld ? 1.5 : 1.75));
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const fog = new Fog('#f7e4cc', 45, 165);
  scene.fog = fog;
  const camera = new PerspectiveCamera(40, 1, 0.5, 400);
  const hemi = new HemisphereLight('#eaf4ff', '#5b6b45', 1.9);
  const sun = new DirectionalLight('#fff1d6', 1.9);
  sun.position.set(30, 50, 25);
  scene.add(hemi, sun);

  // Trail positions of every key view. Stops are spread evenly between summit and base.
  const last = stops.length + 1;
  const S = Array.from({ length: last + 1 }, (_, i) => i / last);

  // Carve flat pads before any height is read.
  pads.length = 0;
  const stallAt = S.slice(1, -1).map((s) => {
    const p = trailPoint(s);
    const at = { x: p.x - p.nx * 2.6, z: p.z - p.nz * 2.6, y: p.y };
    pads.push({ x: at.x, z: at.z, y: p.y, r: 3.2 });
    const d = view(s, YAW_STOP);
    return { ...at, nx: d.x, nz: d.z };
  });
  const base = trailPoint(1);
  const front = view(1, YAW_BASE);
  const tx = -front.z, tz = front.x; // sideways, as seen from the base camp view
  pads.push({ x: base.x, z: base.z, y: base.y, r: 8 });

  scene.add(terrainMesh());

  // Nothing may stand between a camera and what it is looking at.
  const views = S.slice(1).map((s, i) => {
    const wide = i === last - 1;
    const d = view(s, wide ? YAW_BASE : YAW_STOP);
    return { p: { ...trailPoint(s), nx: d.x, nz: d.z }, wide };
  });
  const blocked = (x: number, z: number) =>
    views.some(({ p, wide }) => {
      const along = (x - p.x) * p.nx + (z - p.z) * p.nz;
      const side = Math.abs((x - p.x) * -p.nz + (z - p.z) * p.nx);
      return along > -5 && along < (wide ? 19 : 13) && side < (wide ? 8 : 4.2);
    });
  scene.add(forest(handheld ? 380 : 620, blocked));

  // Summit camp, ringed by trees on the far side.
  const summit = camp();
  summit.group.position.y = PEAK;
  scene.add(summit.group);
  // Angles are measured from the side facing away from the first camera.
  for (const [a, r, s] of [[-1.5, 6.2, 1.5], [-1.0, 6.6, 1.9], [-0.5, 5.4, 1.2], [0.1, 6.5, 1.6], [0.55, 5, 1.4], [1.1, 6.4, 1.7], [1.6, 5.8, 1.1], [-0.15, 4, 1]]) {
    const t = pine(s);
    const at = START + Math.PI + a;
    t.position.set(Math.cos(at) * r, PEAK - 0.05, Math.sin(at) * r);
    scene.add(t);
  }

  stallAt.forEach((at, i) => {
    const g = stall(stops[i].title, stops[i].kind, stops[i].color);
    g.position.set(at.x, at.y, at.z);
    g.rotation.y = Math.atan2(at.nx, at.nz);
    scene.add(g);
  });

  // Trail marker posts.
  const posts = new InstancedMesh(new BoxGeometry(0.14, 0.5, 0.14), mat('#8a6440'), 60);
  const m = new Matrix4();
  for (let i = 0; i < 60; i++) {
    const p = trailPoint((i + 0.5) / 60);
    posts.setMatrixAt(i, m.makeTranslation(p.x + p.nx * 1.05, p.y + 0.22, p.z + p.nz * 1.05));
  }
  scene.add(posts);

  // Rocks.
  const rocks = new InstancedMesh(new IcosahedronGeometry(0.6, 0), mat('#958e84'), 140);
  const o = new Object3D();
  for (let i = 0; i < 140; i++) {
    let x = 0, z = 0;
    for (let n = 0; n < 12; n++) {
      const a = rand() * Math.PI * 2, r = TOP + 1 + rand() * 34;
      x = Math.cos(a) * r; z = Math.sin(a) * r;
      if (nearestTrail(x, z).d > 1.8 && !blocked(x, z)) break;
    }
    o.position.set(x, blocked(x, z) ? -20 : height(x, z), z);
    o.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    o.scale.set(0.4 + rand(), 0.3 + rand() * 0.8, 0.4 + rand());
    o.updateMatrix();
    rocks.setMatrixAt(i, o.matrix);
  }
  scene.add(rocks);

  // Far range with snow caps.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand() * 0.3, r = 130 + rand() * 30, h = 24 + rand() * 24, w = h * (0.8 + rand() * 0.4);
    const body = new Mesh(new ConeGeometry(w, h, 7), mat('#6f88a0'));
    body.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r);
    const cap = new Mesh(new ConeGeometry(w * 0.3, h * 0.3, 7), mat('#f2f6f8'));
    cap.position.set(body.position.x, h - 2 - h * 0.15 + 0.15, body.position.z);
    scene.add(body, cap);
  }

  const clouds = Array.from({ length: 9 }, (_, i) => {
    const c = cloud();
    const data = { a: (i / 9) * Math.PI * 2 + rand(), r: 42 + rand() * 28, y: 10 + rand() * 20 };
    c.scale.setScalar(0.8 + rand());
    scene.add(c);
    return { c, ...data };
  });

  // Base camp: road, car, balloon, a couple of pines.
  const place = (obj: Object3D, side: number, out: number, lift = 0) =>
    obj.position.set(base.x + tx * side + front.x * out, base.y + lift, base.z + tz * side + front.z * out);
  const faceOut = Math.atan2(front.x, front.z);
  const road = new Mesh(new BoxGeometry(18, 0.08, 2.6), mat('#b59c78'));
  place(road, 0, 1.4, 0.02);
  road.rotation.y = faceOut;
  scene.add(road);
  const auto = car();
  place(auto.group, handheld ? -2.3 : -3.4, 1.6);
  auto.group.rotation.y = faceOut - 0.35;
  const air = balloon();
  const airHome = new Vector3();
  place(air, handheld ? 2.3 : 3.6, 0);
  airHome.copy(air.position);
  scene.add(auto.group, air);
  for (const [side, out, s] of [[-7.5, -2, 1.6], [-6.2, -4, 1.2], [7.8, -2.5, 1.4]]) {
    const t = pine(s);
    place(t, side, out);
    scene.add(t);
  }

  // Generous invisible targets, so a finger can hit them.
  const hitMat = new MeshBasicMaterial({ visible: false });
  const carHit = new Mesh(new SphereGeometry(2.2), hitMat);
  carHit.position.y = 1;
  auto.group.add(carHit);
  const airHit = new Mesh(new SphereGeometry(2.7), hitMat);
  airHit.position.y = 4;
  air.add(airHit);

  const walker = hiker();
  scene.add(walker.group);
  const heavens = nightSky(scene, [new Vector3(0, PEAK, 0), new Vector3(base.x, base.y, base.z)]);

  const camPos = new Vector3(), look = new Vector3(), summitCam = new Vector3(), summitLook = new Vector3(0, PEAK + 0.6, 0);
  summitCam.set(Math.cos(START) * 23, PEAK + 8.5, Math.sin(START) * 23);
  const sky = [new Color(), new Color()];
  let width = 1, viewH = 1, narrow = false, walkPhase = 0, stride = 0, heading = CHAIR.turn, hovered: Pick = null;

  // The summit: where the chair is, and where the balloon sets down to let the hiker out.
  const chairAt = new Vector3(CHAIR.x, PEAK + 0.02, CHAIR.z);
  const LAND = new Vector3(handheld || innerWidth / innerHeight < 1.45 ? 3.2 : 3.9, PEAK - 0.2, 4.3); // closer in on narrow screens
  const stepOut = new Vector3(LAND.x, PEAK + 0.02, LAND.z).lerp(chairAt, 0.4);
  const head = trailPoint(0);
  const trailHead = new Vector3(head.x + head.nx * 0.35, PEAK + 0.02, head.z + head.nz * 0.35);
  // Up first, across high above the mountain, then straight down.
  const lift0 = new Vector3(airHome.x, airHome.y + 0.35, airHome.z);
  const flightPath = new CubicBezierCurve3(lift0, new Vector3(lift0.x, lift0.y + 40, lift0.z), new Vector3(LAND.x, LAND.y + 18, LAND.z), LAND);

  const spot = new Vector3(), was = new Vector3(chairAt.x, chairAt.y, chairAt.z), airAt = new Vector3();
  let riding = false, leftAt = -1;

  /** Where the hiker is for a scroll position, and how they hold themselves. */
  function onFoot(u: number, s: number) {
    const follow = clamp(s + 0.012 * (1 - smooth(last - 0.6, last, u)));
    // Near the summit: stand up, cross to the trail head, then catch up with the view.
    if (u < 0.1) { spot.copy(chairAt); return { sit: 1 - smooth(0.015, 0.1, u), rest: CHAIR.turn }; }
    if (u < 0.3) { spot.lerpVectors(chairAt, trailHead, smooth(0.1, 0.3, u)); return { sit: 0, rest: CHAIR.turn }; }
    const h = trailPoint(follow * smooth(0.3, 0.65, u));
    spot.set(h.x + h.nx * 0.35, h.y + 0.02, h.z + h.nz * 0.35);
    return { sit: 0, rest: Math.atan2(h.nx, h.nz) };
  }

  /** The same, during the balloon flight: hop in, ride, hop out, walk over, sit. */
  function onRide(r: number, boarding: Vector3) {
    const basket = airAt.clone().add(new Vector3(0, 0.22, 0));
    if (r < 0.1) {
      const k = smooth(0, 0.1, r);
      spot.lerpVectors(boarding, basket, k).y += Math.sin(Math.PI * k) * 1.4;
      return { sit: 0, rest: faceOut, aboard: true };
    }
    if (r < 0.8) { spot.copy(basket); return { sit: 0, rest: Math.atan2(camPos.x - basket.x, camPos.z - basket.z), aboard: true }; }
    if (r < 0.86) {
      const k = smooth(0.8, 0.86, r);
      spot.lerpVectors(basket, stepOut, k).y += Math.sin(Math.PI * k) * 1.1;
      return { sit: 0, rest: CHAIR.turn, aboard: true };
    }
    spot.lerpVectors(stepOut, chairAt, smooth(0.86, 0.95, r));
    return { sit: smooth(0.95, 1, r), rest: CHAIR.turn, aboard: false };
  }

  function resize() {
    width = host.clientWidth || innerWidth;
    viewH = host.clientHeight || innerHeight;
    narrow = width < 768 || width / viewH < 0.85;
    renderer.setSize(width, viewH, false);
    camera.aspect = width / viewH;
    camera.fov = narrow ? 54 : 40;
    // Leave room for the text: subject sits right of centre on wide screens, high on tall ones.
    camera.setViewOffset(width, viewH, narrow ? 0 : -width * 0.17, narrow ? viewH * 0.17 : 0, width, viewH);
    camera.updateProjectionMatrix();
  }

  function pose(u: number) {
    const i = Math.min(last - 1, Math.floor(u)), f = u - i;
    const s = lerp(S[i], S[i + 1], f);
    const p = trailPoint(s);
    const key = (k: number) => (k === last ? [18, 6.2, 3, YAW_BASE] : k === 0 ? [14, 7, 1.5, 0] : [12.5, 5.2, 2.2, YAW_STOP]);
    const a = key(i), b = key(i + 1), lift = Math.sin(Math.PI * f);
    const far = narrow ? 1.22 : 1;
    const dist = (lerp(a[0], b[0], f) + lift * 7) * far, up = lerp(a[1], b[1], f) + lift * 5, eye = lerp(a[2], b[2], f);
    // Stops look at the stall, which stands a little way up the slope from the trail.
    const back = u >= 1 && u <= last - 1 ? 2.4 : u < 1 ? 2.4 * u : 2.4 * clamp(last - u);
    const d = view(s, lerp(a[3], b[3], f));
    camPos.set(p.x + d.x * dist, p.y + up, p.z + d.z * dist);
    look.set(p.x - p.nx * back, p.y + eye, p.z - p.nz * back);
    const top = 1 - smooth(0, 1, u);
    camPos.lerp(summitCam.clone().multiply(new Vector3(far, 1, far)), top);
    look.lerp(summitLook, top);
    return { p, s };
  }

  /** Where they stand when waiting at base camp. */
  function onFootAtBase() {
    const h = trailPoint(1);
    return new Vector3(h.x + h.nx * 0.35, h.y + 0.02, h.z + h.nz * 0.35);
  }

  return {
    last,
    resize,
    sky,
    /** `r` runs 0 to 1 while the balloon carries the hiker back up; null otherwise. `n` is night, 0 to 1. */
    frame(t: number, u: number, r: number | null, n: number) {
      const { s } = pose(r === null ? u : last);
      const ride = r !== null;
      if (ride) {
        // Leave the base camp view, travel beside the balloon, and settle into the summit view.
        const far = narrow ? 1.22 : 1;
        flightPath.getPoint(smooth(0.1, 0.8, r), airAt);
        const from = Math.atan2(front.z, front.x), to = START;
        const turn = from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * smooth(0.1, 0.75, r);
        const near = smooth(0, 0.2, r), done = smooth(0.52, 0.84, r);
        camPos.lerp(new Vector3(airAt.x + Math.cos(turn) * 24 * far, airAt.y + 8, airAt.z + Math.sin(turn) * 24 * far), near);
        look.lerp(new Vector3(airAt.x, airAt.y + 3, airAt.z), near);
        camPos.lerp(summitCam.clone().multiply(new Vector3(far, 1, far)), done);
        look.lerp(summitLook, done);
      }
      camera.position.copy(camPos);
      camera.position.x += Math.sin(t * 0.35) * 0.16;
      camera.position.y += Math.sin(t * 0.5) * 0.1;
      camera.lookAt(look);

      // Evening turns back into morning on the way up.
      const day = ride ? last * (1 - smooth(0.1, 0.8, r)) : u;
      const k = clamp(day / last) * 2;
      const j = Math.min(1, Math.floor(k)), f = k - j;
      sky[0].lerpColors(SKY[j][0], SKY[j + 1][0], f);
      sky[1].lerpColors(SKY[j][1], SKY[j + 1][1], f);
      sky[0].lerp(NIGHT_SKY[0], n);
      sky[1].lerp(NIGHT_SKY[1], n);
      fog.color.copy(sky[1]);
      sun.color.copy(SUN.day).lerp(SUN.dusk, smooth(last - 1.2, last, day)).lerp(SUN.moon, n);
      sun.intensity = lerp(1.9, 0.9, n);
      hemi.color.copy(AIR.day).lerp(AIR.night, n);
      hemi.groundColor.copy(GROUND.day).lerp(GROUND.night, n);
      hemi.intensity = lerp(1.9, 1.15, n);
      lightUp(n);

      if (ride && !riding) was.copy(walker.group.position);
      if (!ride && riding) leftAt = t;
      riding = ride;

      // The hiker: sits at the summit, walks a little ahead of the view, waits beside each stall.
      const boarding = onFootAtBase();
      const how = ride ? onRide(r, boarding) : onFoot(u, s);
      const dx = spot.x - walker.group.position.x, dz = spot.z - walker.group.position.z;
      const moved = Math.hypot(dx, dz);
      const aboard = 'aboard' in how && how.aboard === true;
      const step = aboard || moved > 4 ? 0 : moved; // no leg swinging in mid air, or after a jump
      walkPhase += step * 4.5;
      stride = lerp(stride, clamp(step * 16), 0.3);
      const face = stride > 0.12 && how.sit < 0.05 ? Math.atan2(dx, dz) : how.rest;
      heading += Math.atan2(Math.sin(face - heading), Math.cos(face - heading)) * (how.sit > 0.5 ? 0.35 : 0.18);
      walker.group.position.copy(spot);
      walker.group.position.y += Math.abs(Math.sin(walkPhase)) * 0.06 * stride;
      walker.group.rotation.y = heading;
      walker.pose(how.sit, walkPhase, stride * (1 - how.sit));

      summit.tick(t, n);
      heavens.update(t, n, camera, narrow);
      for (const c of clouds) {
        const a = c.a + t * 0.012;
        c.c.position.set(Math.cos(a) * c.r, c.y, Math.sin(a) * c.r);
        c.c.rotation.y = -a;
      }

      const leaving = leftAt >= 0 ? (t - leftAt) / 4.5 : 1;
      if (ride) {
        air.position.copy(airAt);
        if (r < 0.1) air.position.copy(lift0);
      } else if (leaving < 1 && u < 0.5) {
        // Having dropped the hiker off, it drifts away upwards.
        air.position.set(LAND.x + leaving * 8, LAND.y + leaving * leaving * 34, LAND.z - leaving * 7);
      } else {
        leftAt = -1;
        air.position.set(airHome.x, airHome.y + 0.35 + Math.sin(t * 1.1) * 0.25, airHome.z);
      }
      air.rotation.y = Math.sin(t * 0.3) * 0.2;
      air.scale.setScalar(lerp(air.scale.x, hovered === 'balloon' ? 1.08 : 1, 0.15));
      auto.group.scale.setScalar(lerp(auto.group.scale.x, hovered === 'car' ? 1.12 : 1, 0.15));

      renderer.render(scene, camera);
    },
    pick(x: number, y: number): Pick {
      const ray = new Raycaster();
      const rect = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1), camera);
      const hit = ray.intersectObjects([carHit, airHit], false)[0];
      return hit ? (hit.object === carHit ? 'car' : 'balloon') : null;
    },
    hover(what: Pick) { hovered = what; },
    /** Screen position just above the car or below the balloon, for the real buttons. */
    anchor(what: 'car' | 'balloon') {
      const v = new Vector3();
      if (what === 'car') v.copy(auto.group.position).y += 3.1;
      else v.copy(airHome).y += 8.2;
      v.project(camera);
      return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * viewH };
    },
    honk() {
      let n = 0;
      const lamps = auto.lamps.map((l) => l.material as MeshBasicMaterial);
      const id = setInterval(() => {
        lamps.forEach((l) => l.color.set(n % 2 ? '#ffe9a8' : '#ffffff'));
        auto.group.position.y = base.y + (n % 2 ? 0 : 0.22);
        if (++n > 5) clearInterval(id);
      }, 110);
    },
  };
}

export type World = ReturnType<typeof createWorld>;
