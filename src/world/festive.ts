import * as T from "three";
import type { GameState } from "../types/game";
import { rider } from "./people";
import {
  ball,
  box,
  cushion,
  disc,
  lamp,
  profile,
  rod,
  shadow,
  shape,
} from "./shapes";

// Tapered, slightly flared pine bough cone for realistic Christmas tree tiers.
const pineCone = profile(
  [0.0, 0.0, 0.0],
  [0.02, 0.44, 0.44],
  [0.08, 0.5, 0.5],
  [0.24, 0.41, 0.41],
  [0.44, 0.3, 0.3],
  [0.68, 0.18, 0.18],
  [0.88, 0.08, 0.08],
  [1.0, 0.0, 0.0],
);

// Tapered festive ceramic planter pot.
const treePot = profile(
  [0.0, 0.0, 0.0],
  [0.01, 0.17, 0.17],
  [0.24, 0.23, 0.23],
  [0.3, 0.25, 0.25],
  [0.33, 0.24, 0.24],
  [0.33, 0.2, 0.2],
  [0.29, 0.19, 0.19],
);

// Soft rounded fur brim that hugs the head naturally.
const hatBrim = profile(
  [0.0, 0.145, 0.155],
  [0.015, 0.176, 0.185],
  [0.042, 0.182, 0.192],
  [0.068, 0.168, 0.178],
  [0.08, 0.14, 0.15],
);

// Smoothly tapered, backward-drooping felt Santa hat body (dz bends the tip back!).
const hatBody = profile(
  [0.0, 0.148, 0.156, 0.0],
  [0.06, 0.14, 0.146, 0.012],
  [0.13, 0.118, 0.122, 0.042],
  [0.195, 0.088, 0.09, 0.088],
  [0.24, 0.056, 0.058, 0.142],
  [0.255, 0.032, 0.034, 0.195],
  [0.232, 0.016, 0.016, 0.232],
  [0.215, 0.0, 0.0, 0.242],
);

/** Attach a sculpted, naturally drooping Santa hat onto a character's head group. */
export function santaHat(head: T.Group) {
  const hat = new T.Group();
  hat.position.set(0, 0.115, 0.012);
  hat.rotation.x = 0.14;
  hat.rotation.z = -0.1;
  shape(hat, hatBrim, 0xfaf8f2, 0, 0, 0);
  shape(hat, hatBody, 0xd42626, 0, 0.052, 0);
  // Fluffy white pom-pom at the drooping tail tip
  ball(hat, 0xffffff, 0, 0.255, 0.252, 0.082, 0.082, 0.082);
  head.add(hat);
}

/** Realistic tapered low-poly Christmas tree with pine cones, baubles, tinsel, star & gifts. */
export function christmasTree() {
  const g = new T.Group();
  shadow(g, 1.45, 1.45);

  // Planter pot, dark soil & woody trunk
  shape(g, treePot, 0x8f2420, 0, 0, 0);
  disc(g, 0x452c1e, 0, 0.305, 0, 0.36, 0.025, 0.36);
  disc(g, 0x5b3820, 0, 0.44, 0, 0.14, 0.32, 0.14);

  // 4 overlapping tapered pine-cone tiers with rich spruce greens
  const tiers: [number, number, number, number][] = [
    [0.44, 1.18, 0.68, 0x165331],
    [0.82, 0.96, 0.62, 0x1d663c],
    [1.18, 0.72, 0.56, 0x257848],
    [1.5, 0.46, 0.52, 0x2f8c54],
  ];
  const baubleColors = [0xd92e2e, 0xffcf25, 0x49d2ff, 0xfaf8f2, 0xff6b4a];

  tiers.forEach(([y, width, height, col], ti) => {
    shape(g, pineCone, col, 0, y, 0, width, height, width);

    // Glossy ornament baubles + warm glowing fairy bulbs nestled on branch tips
    const count = 7 - ti;
    const baseR = width * 0.46;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ti * 0.55;
      const by = y + height * (0.16 + (i % 2) * 0.18);
      const r = baseR * (1 - ((by - y) / height) * 0.62);
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      if (i % 2 === 0) {
        ball(
          g,
          baubleColors[(i + ti) % baubleColors.length],
          bx,
          by,
          bz,
          0.088,
          0.088,
          0.088,
        );
      } else {
        shape(g, lamp, 0xffe478, bx, by, bz, 0.055, 0.055, 0.055);
      }
    }
  });

  // Spiraling golden tinsel dots wrapping up the tree
  for (let i = 0; i < 16; i++) {
    const u = i / 15;
    const y = 0.54 + u * 1.28;
    const r = (1 - u * 0.78) * 0.56;
    const a = u * Math.PI * 5.2;
    ball(g, 0xffd74a, Math.cos(a) * r, y, Math.sin(a) * r, 0.048, 0.048, 0.048);
  }

  // Crisp glowing golden star topper at the tree apex
  const starY = 2.04;
  for (let i = 0; i < 3; i++) {
    const s = shape(g, lamp, 0xffdf3b, 0, starY, 0, 0.22, 0.046, 0.046);
    s.rotation.z = (i * Math.PI) / 3;
    s.rotation.y = (i * Math.PI) / 6;
  }
  ball(g, 0xfff8cc, 0, starY, 0, 0.085, 0.085, 0.085);

  // Wrapped Christmas gift boxes around the base
  const gifts: [number, number, number, number, number, number][] = [
    [-0.38, 0.13, 0.26, 0.26, 0.26, 0xcf2f2f],
    [0.36, 0.1, 0.3, 0.22, 0.2, 0x26799c],
    [0.28, 0.12, -0.32, 0.24, 0.24, 0xe8ad15],
  ];
  for (const [x, y, z, w, h, c] of gifts) {
    box(g, c, x, y, z, w, h, w);
    box(g, 0xfff3c4, x, y, z, w + 0.012, h + 0.01, 0.04);
    box(g, 0xfff3c4, x, y, z, 0.04, h + 0.01, w + 0.012);
    // Tiny ribbon bow on top
    ball(g, 0xfff3c4, x, y + h / 2 + 0.02, z, 0.07, 0.04, 0.07);
  }
  return g;
}

/** Tiny sculpted tabletop Christmas tree for office desks. */
export function miniChristmasTree(parent: T.Group, x: number, y: number, z: number) {
  const g = new T.Group();
  g.position.set(x, y, z);
  shape(g, treePot, 0x8f2420, 0, 0, 0, 0.22, 0.22, 0.22);
  shape(g, pineCone, 0x1a5e37, 0, 0.06, 0, 0.22, 0.15, 0.22);
  shape(g, pineCone, 0x247847, 0, 0.14, 0, 0.16, 0.14, 0.16);
  shape(g, lamp, 0xffdf3b, 0, 0.29, 0, 0.042, 0.042, 0.042);
  parent.add(g);
}

/** Overhead Christmas pine garland & twinkling fairy lights spanning the office hallway. */
export function garlandArch(halfWidth: number) {
  const g = new T.Group();
  const span = halfWidth + 0.85;
  const bulbColors = [0xffcf25, 0xff4b3a, 0x49e2ff, 0x5ce68a];
  const steps = 11;

  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * 2 - 1;
    const x = u * span;
    const sag = (1 - u * u) * 0.42;
    const y = 3.12 - sag;
    ball(g, i % 2 ? 0x1b5e38 : 0x267847, x, y, 0, 0.32, 0.2, 0.2);
    if (i > 0 && i < steps) {
      shape(
        g,
        lamp,
        bulbColors[i % bulbColors.length],
        x,
        y - 0.15,
        0,
        0.068,
        0.088,
        0.068,
      );
    }
  }
  cushion(g, 0xd42626, -0.14, 2.7, 0.04, 0.24, 0.14, 0.06).rotation.z = 0.25;
  cushion(g, 0xd42626, 0.14, 2.7, 0.04, 0.24, 0.14, 0.06).rotation.z = -0.25;
  ball(g, 0xffcf25, 0, 2.68, 0.06, 0.1, 0.1, 0.08);
  shape(g, lamp, 0xffdf3b, 0, 2.46, 0, 0.11, 0.11, 0.11);
  return g;
}

/** Standing coworker wearing a Santa hat actively decorating a Christmas tree by the aisle. */
export function createTreeDecorator(side: number) {
  const root = new T.Group();
  const tree = christmasTree();
  tree.position.set(0, 0, -0.45);
  root.add(tree);

  const actor = rider(
    false,
    side > 0 ? 0xc83e3b : 0x2b7a5b,
    side > 0 ? 0xebae84 : 0xd89b72,
    side > 0 ? 0x211b1c : 0x412a20,
    true,
  );
  actor.root.remove(actor.seat);
  actor.passenger.remove(actor.hips);
  actor.passenger.position.y = 0.88;
  santaHat(actor.head);
  shadow(actor.root, 0.72, 0.56);

  for (const i of [-1, 1]) {
    const x = 0.11 * i;
    rod(actor.root, 0x263244, [x, 0.94, 0], [x, 0.48, -0.04], 0.155);
    rod(actor.root, 0x263244, [x, 0.5, -0.04], [x, 0.09, i * 0.06], 0.122);
    cushion(actor.root, 0x181e28, x, 0.064, i * 0.06 - 0.04, 0.132, 0.11, 0.25);
  }

  const ornament = new T.Group();
  ornament.position.set(0.02, -0.22, -0.32);
  ball(ornament, 0xffcf25, 0, 0, 0, 0.105, 0.105, 0.105);
  actor.arms[1].add(ornament);

  actor.root.position.set(0, 0, 0.48);
  root.add(actor.root);

  function animate(time: number, s: GameState, z: number) {
    const near = Math.abs(s.z - z) < 5.5;
    const reach = 0.5 + 0.5 * Math.sin(time * 2.8 + z);
    actor.body.rotation.x = near ? -0.06 : -0.14 - reach * 0.08;
    actor.head.rotation.y = near ? side * 0.85 : Math.sin(time * 1.4 + z) * 0.18;
    actor.head.rotation.x = near ? 0.04 : -0.18 - reach * 0.1;
    actor.arms[1].rotation.x = near
      ? 1.35 + Math.sin(time * 14) * 0.35
      : 0.95 + reach * 0.55;
    actor.arms[1].rotation.z = near ? 0.32 : -0.12;
    actor.arms[0].rotation.x = near ? 0.4 : 0.35 + (1 - reach) * 0.2;
  }

  return { root, animate };
}
