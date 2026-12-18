import * as T from "three";
import { FLOORS, TOTAL_DISTANCE } from "../types/game";
import {
  groundHeight,
  RISE,
  DESCENT,
  getTrackPoint,
  type TrackData,
} from "../game/track";
import { surface, texture, box, wood, shape, lamp } from "./shapes";

function flooring(index: number) {
  return texture(512, (c) => {
    c.fillStyle = "#fafafa";
    c.fillRect(0, 0, 512, 512);
    const cols = index === 1 ? 12 : 4;
    for (let x = 0; x < cols; x++)
      for (let y = -1; y < 4; y++) {
        const top = y * 128 + (index === 1 ? (x % 3) * 42 : 0);
        c.fillStyle = "rgba(20,25,31," + Math.random() * 0.065 + ")";
        c.fillRect((x * 512) / cols, top, 512 / cols, 128);
        c.strokeStyle = "#00000027";
        c.strokeRect((x * 512) / cols, top, 512 / cols, 128);
      }
    for (let i = 0; i < 26000; i++) {
      c.fillStyle =
        "rgba(30,19,14," + Math.random() * (index === 3 ? 0.25 : 0.079) + ")";
      c.fillRect(
        Math.random() * 512,
        Math.random() * 512,
        1,
        index === 1 ? Math.random() * 84 : index === 3 ? 8 : 2,
      );
    }
    const strip = c.createLinearGradient(0, 0, 512, 0);
    strip.addColorStop(0, "#151b293e");
    strip.addColorStop(0.14, "#151b2900");
    strip.addColorStop(0.86, "#151b2900");
    strip.addColorStop(1, "#151b293e");
    c.fillStyle = strip;
    c.fillRect(0, 0, 512, 512);
  });
}
const soffit = surface(
  new T.BoxGeometry(),
  new T.MeshStandardMaterial({ roughness: 0.96 }),
);
const windowPane = surface(
  new T.BoxGeometry(),
  new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  }),
);
const facade = surface(
  new T.BoxGeometry(),
  new T.MeshBasicMaterial({
    map: texture(512, (c) => {
      const sky = c.createLinearGradient(0, 0, 0, 512);
      sky.addColorStop(0, "#90b6d4");
      sky.addColorStop(0.62, "#e0edf2");
      sky.addColorStop(1, "#6893ad");
      c.fillStyle = sky;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 24; j++) {
          c.fillStyle =
            Math.random() < 0.21
              ? "#d4e3ec83"
              : "#1d4259" + (Math.random() > 0.4 ? "5d" : "88");
          c.fillRect(i * 57 + 2, j * 21.33 + 1, 53, 18);
          c.fillStyle = "#43576598";
          c.fillRect(i * 57, j * 21.33 + 18, 57, 3);
        }
    }),
  }),
);

// Follow the ramp surface with high-contrast edge strips and direction markers.
export function rampMarkings(scene: T.Scene, t: TrackData) {
  const vertices: number[] = [],
    colors: number[] = [];
  function quad(points: number[][], color: number) {
    const c = new T.Color(color);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, z] = points[i];
      vertices.push(getTrackPoint(t, z).x + x, groundHeight(t, z) + 0.012, -z);
      colors.push(c.r, c.g, c.b);
    }
  }
  for (const r of t.ramps) {
    const w = getTrackPoint(t, r.z).halfWidth;
    for (const side of [-1, 1]) {
      for (let d = -RISE; d < DESCENT; d += 0.5) {
        const z = r.z + d,
          a = w * side,
          b = (w - 0.165) * side;
        quad(
          [
            [a, z],
            [b, z],
            [b, z + 0.5],
            [a, z + 0.5],
          ],
          d % 1 ? 0xffbf18 : 0x242b35,
        );
        const c = new T.Color(0x394655);
        for (const i of [0, 1, 2, 0, 2, 3]) {
          const zz = z + (i >= 2 ? 0.5 : 0);
          vertices.push(
            getTrackPoint(t, zz).x + a,
            i === 1 || i === 2 ? groundHeight(t, zz) : 0,
            -zz,
          );
          colors.push(c.r, c.g, c.b);
        }
      }
      for (const d of [-5, -3.5, -2]) {
        const z = r.z + d;
        quad(
          [
            [0, z],
            [0.82 * side, z - 0.56],
            [0.82 * side, z - 0.25],
            [0, z + 0.31],
          ],
          0xffad0d,
        );
      }
    }
    quad(
      [
        [-w, r.z - 0.15],
        [w, r.z - 0.15],
        [w, r.z],
        [-w, r.z],
      ],
      0xffdb48,
    );
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  scene.add(
    new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
}
// Continuous aisle follows the same centreline as the two collision rails.
export function addFloor(scene: T.Scene, t: TrackData) {
  for (const f of FLOORS) {
    const start = f.index ? f.index * 500 : -40,
      end = f.index === 3 ? TOTAL_DISTANCE + 40 : (f.index + 1) * 500;
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (let z = start; z <= end; z += 0.5) {
      const { x, halfWidth: w } = getTrackPoint(t, z),
        i = pos.length / 3;
      const y = groundHeight(t, z);
      pos.push(x - w, y, -z, x + w, y, -z);
      uv.push(0, z / 3.6, 1, z / 3.6);
      if (z !== start) idx.push(i - 2, i - 1, i, i - 1, i + 1, i);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const floor = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({
        map: flooring(f.index),
        color: f.floor,
        roughness: f.index === 3 ? 0.88 : 0.48,
      }),
    );
    floor.receiveShadow = true;
    scene.add(floor);
  }
}
export function architecture(t: TrackData, z: number) {
  const p = getTrackPoint(t, z),
    floor = FLOORS[p.floorIndex],
    g = new T.Group();
  const slope = (getTrackPoint(t, z + 2).x - getTrackPoint(t, z - 2).x) / 4;
  // Match the two adjacent cross-sections exactly, including at S-bends.
  const shell = new T.Group();
  const mid = (getTrackPoint(t, z - 2).x + getTrackPoint(t, z + 2).x) / 2 - p.x;
  shell.matrixAutoUpdate = false;
  shell.matrix.makeShear(0, 0, 0, 0, -slope, 0).setPosition(mid, 0, 0);
  g.add(shell);
  box(shell, 0x888883, 0, -0.092, 0, 10.44, 0.17, 4.004);
  shape(shell, soffit, 0xf0ebe2, 0, 3.66, 0, 10.44, 0.12, 4.007);
  for (const side of [-1, 1]) {
    const w = p.halfWidth * side;
    const edge = new T.Group();
    edge.position.x = w;
    shell.add(edge);
    box(edge, floor.accent, side * 0.011, 0.002, 0, 0.066, 0.008, 4.016);
    box(edge, 0xe6d3a8, -side * 0.055, 0.003, 0, 0.012, 0.007, 4.012);
    if (z % 12 === 0) {
      for (let j = 0; j < 3; j++)
        box(
          edge,
          floor.accent,
          -side * 0.178,
          0.005,
          j * 0.117,
          0.128,
          0.005,
          0.041,
        ).rotation.y = side * 0.41;
    }
    shape(shell, lamp, 0xfff4db, side * 1.12, 3.555, 0, 0.145, 0.028, 3.76);
    shape(shell, soffit, 0x424b4f, side * 1.12, 3.58, 0, 0.196, 0.034, 3.83);
    for (let j = 0; j < 5; j++)
      shape(
        shell,
        soffit,
        0xbc875c,
        side * (2.25 + j * 0.157),
        3.524,
        0,
        0.078,
        0.146,
        4.012,
      );
    for (let j = 0; j < 4; j++)
      shape(
        shell,
        soffit,
        0xb5b6af,
        side * 2.8,
        3.596,
        j - 1.5,
        5.6,
        0.008,
        0.012,
      );
    const wall = side * 5.16;
    shape(shell, windowPane, 0x749ac0, wall, 1.84, 0, 0.016, 3.48, 4);
    for (const y of [0.122, 2.921, 3.51])
      box(shell, 0x415362, wall, y, 0, 0.136, y < 1 ? 0.244 : 0.066, 4.04);
    for (const dz of [-1, 1])
      box(shell, 0x3f505d, wall, 1.793, dz, 0.139, 3.59, 0.069);
    if (z % 12 === 0) {
      box(g, 0xede9de, side * 4.52, 1.8, 0, 0.54, 3.6, 0.59);
      shape(g, wood, 0xb28257, side * 4.245, 1.8, 0, 0.047, 3.6, 0.598);
    }
    if (z % 8 === 0) {
      const h = 3 + Math.sin(z * 0.843 + side) * 6;
      const x = side * (18 + 6 * Math.cos(z * 3.77));
      shape(g, facade, 0xd7e6ea, x, h - 10, 0, 5, 20, 6.1);
      shape(g, facade, 0xc3d6de, x + side * 15, h - 3, 0, 10, 30, 10);
      box(g, 0x93aab3, x, h + 0.273, 0, 2.8, 0.583, 2.5);
    }
  }
  return g;
}
