import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const cube = new T.BoxGeometry();
const soft = new RoundedBoxGeometry(1, 1, 1, 2, 0.18);
const round = new T.CylinderGeometry(0.5, 0.5, 1, 16);
const oval = new T.SphereGeometry(0.5, 16, 12);
const simplified = new Map<T.BufferGeometry, T.BufferGeometry>([
  [oval, new T.SphereGeometry(0.5, 7, 5)],
  [soft, new RoundedBoxGeometry(1, 1, 1, 1, 0.17)],
  [round, new T.CylinderGeometry(0.5, 0.5, 1, 7)],
]);
export function distantGeometry(geo: T.BufferGeometry) {
  return simplified.get(geo) ?? geo;
}
const materials = new Map<number, T.MeshStandardMaterial>();
export function shape(
  g: T.Object3D,
  geo: T.BufferGeometry,
  c: number,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  d = 1,
) {
  if (!materials.has(c))
    materials.set(c, new T.MeshStandardMaterial({ color: c }));
  const m = new T.Mesh(geo, materials.get(c)!);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
type Part = [
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
];
export const box = (...p: Part) =>
  shape(p[0], cube, p[1], p[2], p[3], p[4], p[5], p[6], p[7]);
export const cushion = (...p: Part) =>
  shape(p[0], soft, p[1], p[2], p[3], p[4], p[5], p[6], p[7]);
export const disc = (...p: Part) =>
  shape(p[0], round, p[1], p[2], p[3], p[4], p[5], p[6], p[7]);
export const ball = (...p: Part) =>
  shape(p[0], oval, p[1], p[2], p[3], p[4], p[5], p[6], p[7]);
// Elliptical cross-sections from bottom to top. Each ring can shift front to back.
export function profile(...rings: [number, number, number, number?][]) {
  const geo = new T.BufferGeometry(),
    points: number[] = [],
    indices: number[] = [],
    n = 24;
  rings.forEach(([y, rx, rz, dz = 0], row) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      points.push(rx * Math.sin(a), y, dz + rz * Math.cos(a));
      const k = row * n + i,
        j = row * n + ((i + 1) % n);
      if (row) indices.push(k - n, j - n, k, j - n, j, k);
    }
  });
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
export function rod(
  g: T.Group,
  c: number,
  from: number[],
  to: number[],
  width: number,
  depth = width,
) {
  const a = new T.Vector3().fromArray(from),
    b = new T.Vector3().fromArray(to);
  const m = ball(g, c, 0, 0, 0, width, a.distanceTo(b) + width * 0.55, depth);
  m.position.lerpVectors(a, b, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  return m;
}
export function texture(
  size: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  paint(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function surface(
  geo: T.BufferGeometry,
  material: T.Material,
  cast = false,
) {
  geo.userData.material = material;
  geo.userData.cast = cast;
  return geo;
}
export const lamp = surface(new T.BoxGeometry(), new T.MeshBasicMaterial());
export const metal = surface(
  new T.CylinderGeometry(0.5, 0.5, 1, 20),
  new T.MeshStandardMaterial({ metalness: 0.38, roughness: 0.28 }),
  true,
);
const contact = surface(
  new T.PlaneGeometry().rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "#17131be0");
      g.addColorStop(0.45, "#251e2966");
      g.addColorStop(1, "#271f2900");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }),
  }),
);
export function shadow(g: T.Group, w: number, d: number) {
  shape(g, contact, 0xffffff, 0, 0.008, 0, w, 1, d);
}
export const wood = surface(
  new T.BoxGeometry(),
  new T.MeshStandardMaterial({
    map: texture(256, (ctx) => {
      ctx.fillStyle = "#f7ead7";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = "rgba(96,52,14," + Math.random() * 0.14 + ")";
        ctx.fillRect(
          Math.random() * 300 - 120,
          Math.random() * 256,
          Math.random() * 240,
          0.25 + Math.random() * 1.6,
        );
      }
    }),
    roughness: 0.48,
  }),
  true,
);
