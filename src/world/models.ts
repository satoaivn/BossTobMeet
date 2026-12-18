import * as T from "three";
import type { ObstacleKind } from "../types/game";
import {
  box,
  disc,
  cushion,
  ball,
  shape,
  wood,
  lamp,
  metal,
  shadow,
  profile,
} from "./shapes";
import { chair } from "./people";
import { miniChristmasTree } from "./festive";
const ink = 0x252d36,
  white = 0xf4f2eb,
  oak = 0xd9b891,
  gold = 0xefb82c,
  steel = 0x89959d;
export function sign(
  g: T.Group,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#172832";
  ctx.fillRect(0, 0, 1024, 160);
  ctx.fillStyle = "#ffdf8d";
  ctx.font = "bold 83px Arial";
  ctx.textAlign = "center";
  ctx.fillText(text, 512, 110, 955);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map }),
  );
  mesh.position.set(x, y, z);
  g.add(mesh);
}
const ceramic = profile(
  [0, 0.145, 0.145],
  [0.018, 0.159, 0.159],
  [0.33, 0.197, 0.197],
  [0.354, 0.201, 0.201],
  [0.36, 0.185, 0.185],
  [0.33, 0.179, 0.179],
);
const leaf = new T.SphereGeometry(0.5, 8, 6);
const positions = leaf.getAttribute("position");
for (let i = 0; i < positions.count; i++) {
  const y = positions.getY(i);
  positions.setZ(i, positions.getZ(i) * 0.1 + 0.69 * y * y);
}
leaf.computeVertexNormals();
export function plant() {
  const g = new T.Group();
  shape(g, ceramic, 0xe2dfd4, 0, 0, 0);
  disc(g, 0x473120, 0, 0.334, 0, 0.36, 0.027, 0.36);
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      lean = 0.1 + i * 0.046,
      h = 1.04 - i * 0.018;
    const m = shape(
      g,
      leaf,
      [0x1f6042, 0x46824d, 0x749941, 0x2d714c][i % 4],
      Math.sin(a) * 0.144,
      0.31 + h * 0.45 * Math.cos(lean),
      Math.cos(a) * 0.144,
      0.138,
      h,
      0.57,
    );
    m.rotation.order = "YXZ";
    m.rotation.y = a;
    m.rotation.x = lean;
  }
  return g;
}
export function createObstacleMesh(kind: ObstacleKind) {
  const g = kind === "plant" ? plant() : new T.Group();
  if (kind === "chair") {
    chair(g);
    return g;
  }
  shadow(g, kind === "desk" ? 2.05 : 1.36, 1.2);
  if (kind === "desk") {
    shape(g, wood, oak, 0, 0.736, 0, 1.24, 0.048, 0.655);
    for (const i of [-1, 1]) {
      for (const j of [-1, 1])
        box(g, ink, i * 0.556, 0.36, j * 0.255, 0.045, 0.72, 0.043);
      box(g, ink, i * 0.556, 0.032, 0, 0.052, 0.048, 0.561);
    }
    box(g, 0x3a565d, 0, 0.55, -0.25, 1.1, 0.24, 0.04);
    for (let i = 0; i < 4; i++)
      box(
        g,
        i % 2 ? white : 0x617886,
        0.279,
        0.781 + 0.042 * i,
        0,
        0.341,
        0.04,
        0.23,
      ).rotation.y = 0.13 * i;
  }
  if (kind === "cart" || kind === "boxes") {
    const cart = kind === "cart";
    if (cart) {
      cushion(g, steel, 0, 0.148, 0, 0.759, 0.066, 0.59);
      for (const i of [-1, 1]) {
        for (const j of [-1, 1])
          disc(
            g,
            ink,
            i * 0.296,
            0.065,
            j * 0.202,
            0.13,
            0.05,
            0.13,
          ).rotation.z = Math.PI / 2;
        shape(g, metal, steel, -0.343, 0.497, i * 0.221, 0.033, 0.69, 0.033);
      }
      cushion(g, ink, -0.343, 0.848, 0, 0.044, 0.044, 0.5);
    }
    for (let j = 0; j < (cart ? 1 : 2); j++) {
      const y = 0.198 + j * 0.396 + (cart ? 0.18 : 0);
      box(g, 0xb38150, 0, y, 0, 0.674, 0.396, 0.513);
      box(g, 0xdbb684, 0, y, 0, 0.077, 0.398, 0.516);
      box(g, white, 0.176, y, 0.26, 0.183, 0.108, 0.004);
      for (let i = 0; i < 10; i++)
        box(
          g,
          ink,
          0.13 + i * 0.01,
          y,
          0.264,
          i % 3 ? 0.004 : 0.009,
          0.066,
          0.003,
        );
    }
  }
  if (kind === "printer" || kind === "cabinet") {
    const printer = kind === "printer",
      n = printer ? 3 : 5;
    box(g, ink, 0, n * 0.15, 0, 0.697, n * 0.3, 0.581);
    for (let i = 0; i < n; i++) {
      cushion(
        g,
        printer ? white : 0xaab6bc,
        0,
        0.157 + i * 0.3,
        0,
        0.706,
        0.292,
        0.609,
      );
      box(g, ink, 0, 0.21 + i * 0.3, 0.306, 0.225, 0.045, 0.014);
      box(g, steel, 0, 0.228 + i * 0.3, 0.326, 0.222, 0.017, 0.035);
      box(g, white, 0, 0.123 + i * 0.3, 0.306, 0.136, 0.052, 0.007);
    }
    if (printer) {
      box(g, ink, 0, 0.976, 0, 0.704, 0.151, 0.602);
      box(g, white, -0.095, 0.93, 0.22, 0.351, 0.017, 0.327);
      cushion(g, white, 0, 1.115, 0, 0.733, 0.136, 0.627);
      cushion(g, steel, 0, 1.214, 0, 0.651, 0.083, 0.408);
      box(g, 0x52c4ce, 0.228, 1.11, 0.317, 0.156, 0.075, 0.009);
    }
  }
  return g;
}
export function createWorkstationRow(accent: number) {
  const g = new T.Group();
  shadow(g, 1.6, 2.7);
  shape(g, wood, oak, 0, 0.735, 0, 0.81, 0.045, 1.89);
  for (const i of [-1, 1]) {
    box(g, 0x394854, 0, 0.36, i * 0.838, 0.697, 0.715, 0.043);
    box(g, accent, 0, 0.917, i * 0.927, 0.839, 0.369, 0.033);
  }
  box(g, ink, -0.13, 0.773, 0, 0.218, 0.024, 0.25);
  box(g, ink, -0.16, 0.93, 0, 0.044, 0.31, 0.073);
  cushion(g, ink, -0.146, 1.116, 0, 0.045, 0.408, 0.694);
  shape(g, lamp, 0xc1dfeb, -0.121, 1.116, 0, 0.008, 0.371, 0.658);
  box(g, 0x26647b, -0.114, 1.108, -0.271, 0.009, 0.355, 0.105);
  for (let i = 0; i < 7; i++)
    box(
      g,
      accent,
      -0.114,
      1.0 + i * 0.027,
      0.064,
      0.01,
      0.012,
      0.359 - (i % 3) * 0.072,
    );
  for (let j = 0; j < 4; j++)
    box(g, 0x202832, 0.132 + j * 0.032, 0.772, 0, 0.027, 0.021, 0.398);
  ball(g, ink, 0.228, 0.777, 0.315, 0.095, 0.051, 0.071);
  disc(g, white, 0.17, 0.827, -0.476, 0.092, 0.136, 0.092);
  disc(g, 0x45281b, 0.17, 0.897, -0.476, 0.081, 0.003, 0.081);
  for (let j = 0; j < 5; j++) {
    box(
      g,
      j % 2 ? accent : 0xb39369,
      -0.147,
      0.914,
      0.511 + j * 0.066,
      0.23,
      0.311,
      0.063,
    );
    box(g, white, -0.029, 0.972, 0.511 + j * 0.066, 0.008, 0.095, 0.04);
  }
  // Tiny sculpted tabletop mini Christmas tree + wrapped desk gift
  miniChristmasTree(g, 0.15, 0.755, 0.64);
  box(g, 0xd9382e, 0.16, 0.805, -0.66, 0.12, 0.1, 0.12);
  box(g, 0xffdf4a, 0.16, 0.805, -0.66, 0.126, 0.104, 0.025);
  return g;
}
export function createBoostPadMesh() {
  const g = new T.Group();
  box(g, 0x155972, 0, 0.012, 0, 1.3, 0.016, 2.6);
  for (const i of [-1, 1]) {
    shape(g, lamp, 0x82f7ff, i * 0.625, 0.024, 0, 0.034, 0.009, 2.56);
    for (const z of [-0.72, 0, 0.72])
      shape(g, lamp, gold, i * 0.246, 0.026, z, 0.605, 0.01, 0.138).rotation.y =
        -i * 0.605;
  }
  return g;
}
export function createElevatorGateMesh(
  floor: number,
  name: string,
  halfWidth: number,
) {
  const g = new T.Group(),
    w = halfWidth + 0.07;
  for (const i of [-1, 1]) {
    shape(
      g,
      wood,
      floor ? 0x936441 : 0x714128,
      i * (w + 1.63),
      1.8,
      0,
      3.26,
      3.6,
      0.39,
    );
    for (let j = 0; j < 6; j++)
      box(
        g,
        j % 2 ? steel : 0x535d62,
        i * (w + 0.044 + j * 0.081),
        1.44,
        0.18,
        0.079,
        2.88,
        0.12,
      );
    shape(g, lamp, 0xa0ffda, i * (w + 0.027), 1.44, 0.252, 0.032, 2.88, 0.013);
    box(g, ink, i * (w + 0.666), 1.26, 0.21, 0.163, 0.48, 0.053);
    for (const y of [1.193, 1.32])
      disc(
        g,
        white,
        i * (w + 0.666),
        y,
        0.245,
        0.067,
        0.019,
        0.067,
      ).rotation.x = Math.PI / 2;
  }
  box(g, ink, 0, 3.15, 0, w * 2 + 0.97, 0.81, 0.48);
  for (let i = 0; i < 32; i++)
    box(
      g,
      i % 2 ? ink : gold,
      ((i - 15.5) * w) / 16,
      2.793,
      0.251,
      w / 16,
      0.086,
      0.034,
    );
  sign(
    g,
    floor ? "▲  TẦNG " + floor + "  •  " + name.toUpperCase() : name,
    0,
    3.16,
    0.26,
    3.69,
    0.548,
  );
  return g;
}
export const createMeetingRoomGateMesh = (width: number) =>
  createElevatorGateMesh(0, "PHÒNG HỌP", width);

// A four-metre bay faces inward. The local negative X face opens onto the aisle.
export function officeBay(floor: number, accent: number) {
  const g = new T.Group();
  const veneer = floor === 3 ? 0x945533 : 0xc78a59;
  const panel = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => shape(g, wood, veneer, x, y, z, w, h, d);
  if (floor === 0) {
    // Reception desk with illuminated fluting and a brass emblem.
    panel(1.96, 1.78, 0, 0.12, 3.56, 3.79);
    box(g, accent, 1.882, 1.87, 0, 0.073, 2.08, 2.72);
    for (let j = 0; j < 3; j++)
      box(
        g,
        0xeac891,
        1.79,
        1.83 + j * 0.12,
        (j - 1) * 0.26,
        0.063,
        0.42 + j * 0.18,
        0.163,
      ).rotation.x = -0.24;
    cushion(g, 0xe7dfd1, 0.47, 0.505, 0, 0.739, 1.01, 3.18);
    for (let j = -16; j <= 16; j++)
      panel(0.095, 0.453, j * 0.086, 0.065, 0.81, 0.052);
    shape(g, lamp, 0xffdea2, 0.048, 0.889, 0, 0.022, 0.032, 2.94);
    panel(0.47, 1.041, 0, 0.89, 0.071, 3.26);
    box(g, ink, 0.628, 1.194, 0.36, 0.072, 0.335, 0.083);
    cushion(g, ink, 0.628, 1.386, 0.36, 0.073, 0.39, 0.68);
    const p = plant();
    p.scale.setScalar(0.44);
    p.position.set(0.41, 1.076, -1.126);
    g.add(p);
  } else if (floor === 1) {
    // Lounge and a small coffee table.
    panel(2.04, 1.77, 0, 0.105, 3.54, 3.75);
    for (let j = -1; j <= 1; j++) {
      box(g, 0xf5e7d1, 1.973, 1.98, j * 0.914, 0.048, 1.298, 0.813);
      disc(
        g,
        [accent, 0xd3a049, 0x427873][j + 1],
        1.938,
        2.128,
        j * 0.914,
        0.541,
        0.029,
        0.541,
      ).rotation.z = Math.PI / 2;
      box(g, 0x26393b, 1.931, 1.765, j * 0.914, 0.025, 0.23, 0.484);
      cushion(g, accent, 1.31, 0.354, j * 0.832, 0.786, 0.324, 0.821);
      cushion(
        g,
        accent,
        1.665,
        0.723,
        j * 0.832,
        0.196,
        0.742,
        0.821,
      ).rotation.z = -0.13;
      cushion(
        g,
        0xd4a875,
        1.29,
        0.681,
        j * 0.831,
        0.243,
        0.395,
        0.472,
      ).rotation.z = -0.26;
    }
    for (const i of [-1, 1])
      cushion(g, accent, 1.31, 0.449, 1.34 * i, 0.821, 0.657, 0.172);
    disc(g, ink, 0.46, 0.249, 0, 0.084, 0.493, 0.084);
    disc(g, ink, 0.46, 0.016, 0, 0.478, 0.032, 0.478);
    disc(g, oak, 0.46, 0.522, 0, 0.764, 0.062, 0.764);
    box(g, white, 0.472, 0.573, 0.019, 0.198, 0.04, 0.288).rotation.y = 0.4;
  } else if (floor === 2) {
    // Equipment racks with alternating status lights.
    for (const i of [-1, 0, 1]) {
      box(g, 0x333e49, 0.86, 1.111, i * 0.76, 0.896, 2.222, 0.736);
      for (let j = 0; j < 12; j++) {
        const y = 0.196 + j * 0.169;
        box(g, 0x16252c, 0.396, y, i * 0.76, 0.049, 0.147, 0.65);
        shape(
          g,
          lamp,
          j % 3 ? 0x78dccb : 0xefac50,
          0.364,
          y,
          i * 0.76 + 0.226,
          0.014,
          0.029,
          0.061,
        );
        box(g, steel, 0.363, y, i * 0.76 - 0.109, 0.013, 0.02, 0.179);
      }
    }
    for (const i of [-1, 1]) {
      const p = plant();
      p.position.set(0.48, 0, i * 1.537);
      g.add(p);
    }
  } else {
    panel(0.785, 1.52, 0, 0.089, 3.04, 3.643);
    for (let i = -2; i <= 2; i++)
      panel(0.49, 1.519, i * 0.91, 0.628, 3.04, 0.069);
    for (let j = 0; j <= 6; j++) {
      panel(0.498, 0.082 + j * 0.47, 0, 0.625, 0.051, 3.642);
      if (j === 6) continue;
      for (let k = 0; k < 4; k++) {
        const z = k * 0.91 - 1.365;
        if ((k + j) % 3 === 0) {
          const p = plant();
          p.position.set(0.447, 0.108 + j * 0.47, z);
          p.scale.setScalar(0.33);
          g.add(p);
        } else
          for (let i = 0; i < 7; i++) {
            const h = 0.27 + 0.098 * Math.abs(Math.sin(i + j));
            box(
              g,
              [ink, 0xb0784d, white, 0x586855][(i + j + k) % 4],
              0.439,
              0.11 + j * 0.47 + h / 2,
              z - 0.328 + i * 0.092,
              0.311,
              h,
              0.085,
            );
          }
      }
    }
  }
  return g;
}
