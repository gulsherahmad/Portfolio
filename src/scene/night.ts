// What only exists after dark: stars, a moon, the odd shooting star and some fireflies.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Group, Line, LineBasicMaterial, Mesh,
  MeshBasicMaterial, Points, PointsMaterial, Vector3, type PerspectiveCamera, type Scene,
} from 'three';
import { glowTexture, halo } from './props';

let seed = 11;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const buffer = (data: number[]) => new BufferAttribute(new Float32Array(data), 3);

function stars(count: number, size: number, color: string) {
  const pos: number[] = [];
  for (let i = 0; i < count; i++) {
    // A band from just under the horizon to high overhead: the part the views can see.
    const a = rand() * Math.PI * 2, y = -0.26 + rand() * 1.19, r = Math.sqrt(1 - y * y);
    pos.push(Math.cos(a) * r * 300, y * 300, Math.sin(a) * r * 300);
  }
  const geo = new BufferGeometry().setAttribute('position', buffer(pos));
  return new Points(geo, new PointsMaterial({ color, size, map: glowTexture(), sizeAttenuation: false, transparent: true, depthWrite: false, fog: false }));
}

export function nightSky(scene: Scene, camps: Vector3[]) {
  const dome = new Group(); // follows the camera, so the stars never get nearer
  const layers = [stars(1500, 3, '#cdd8ff'), stars(420, 4.5, '#ffffff'), stars(80, 7.5, '#fff2cf')];
  dome.add(...layers);

  const moon = new Group();
  const face = (r: number, color: string, x = 0, y = 0, z = 0) => {
    const m = new Mesh(new CircleGeometry(r, 24), new MeshBasicMaterial({ color, fog: false, transparent: true }));
    m.position.set(x, y, z);
    moon.add(m);
    return m.material;
  };
  const faces = [face(6, '#f4f1de'), face(1.5, '#d9d6c4', -1.8, 1.6, 0.1), face(1, '#d9d6c4', 2, -0.4, 0.1), face(0.8, '#d9d6c4', -0.6, -2.4, 0.1)];
  const moonGlow = halo('#aebfff', 38, 0.55, false);
  moonGlow.position.z = -0.5;
  moon.add(moonGlow);

  const streakGeo = new BufferGeometry().setAttribute('position', buffer([0, 0, 0, 0, 0, 0])).setAttribute('color', buffer([1, 1, 1, 0, 0, 0]));
  const streak = new Line(streakGeo, new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }));
  streak.frustumCulled = false;

  // Fireflies around both camps.
  const homes = camps.flatMap((c) => Array.from({ length: 22 }, () => ({
    x: c.x + (rand() - 0.5) * 12, y: c.y + 0.4 + rand() * 2.2, z: c.z + (rand() - 0.5) * 12, p: rand() * 6.3,
  })));
  const flyGeo = new BufferGeometry().setAttribute('position', buffer(homes.flatMap((h) => [h.x, h.y, h.z])));
  const flies = new Points(flyGeo, new PointsMaterial({ color: '#e9ff8f', size: 0.32, map: glowTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending }));

  const all = [dome, moon, streak, flies];
  scene.add(...all);

  const from = new Vector3(), to = new Vector3();
  /** A point far away that sits at this spot on the screen (-1..1 each way). */
  const onSky = (camera: PerspectiveCamera, x: number, y: number, out: Vector3) =>
    out.set(x, y, 0.5).unproject(camera).sub(camera.position).setLength(260).add(camera.position);

  return {
    /** `n` is how far into the night we are, 0 to 1. */
    update(t: number, n: number, camera: PerspectiveCamera, narrow: boolean) {
      for (const o of all) o.visible = n > 0.01;
      moonGlow.visible = n > 0.01;
      if (n <= 0.01) return;
      camera.updateMatrixWorld();
      dome.position.copy(camera.position);
      dome.rotation.y = t * 0.004;
      layers.forEach((l, i) => { (l.material as PointsMaterial).opacity = n * (0.8 + 0.2 * Math.sin(t * (1.1 + i * 0.8) + i * 2)); });
      onSky(camera, narrow ? 0.38 : 0.12, narrow ? 0.65 : 0.7, moon.position);
      moon.quaternion.copy(camera.quaternion);
      for (const m of faces) m.opacity = n;
      moonGlow.material.opacity = n * 0.55;

      // A shooting star every seven seconds or so.
      const k = (t % 7) / 0.9, which = Math.floor(t / 7);
      streak.visible = k < 1;
      if (k < 1) {
        const x = ((which * 0.37) % 1) * 1.2 - 0.3, y = 0.92 - ((which * 0.61) % 1) * 0.2;
        onSky(camera, x + k * 0.4, y - k * 0.2, to);
        onSky(camera, x + Math.max(0, k - 0.35) * 0.4, y - Math.max(0, k - 0.35) * 0.2, from);
        const a = streakGeo.getAttribute('position') as BufferAttribute;
        a.setXYZ(0, to.x, to.y, to.z);
        a.setXYZ(1, from.x, from.y, from.z);
        a.needsUpdate = true;
        (streak.material as LineBasicMaterial).opacity = n * Math.sin(Math.PI * k);
      }

      const f = flyGeo.getAttribute('position') as BufferAttribute;
      homes.forEach((h, i) => f.setXYZ(i, h.x + Math.sin(t * 0.6 + h.p) * 0.6, h.y + Math.sin(t * 0.9 + h.p * 2) * 0.35, h.z + Math.cos(t * 0.5 + h.p) * 0.6));
      f.needsUpdate = true;
      (flies.material as PointsMaterial).opacity = n * (0.7 + 0.3 * Math.sin(t * 2.3));
    },
  };
}
