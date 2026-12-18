import * as T from "three";
import { obstacleX } from "../game/track";
import type { GameState, ObstacleData } from "../types/game";
import { rider } from "./people";
import { ball, box, cushion, disc, rod, shadow } from "./shapes";

const SHIRTS = [0x3e8c7e, 0xe3a845, 0x6c7fa3, 0xc76d7e, 0x5a8fb8];
const SKINS = [0xebae84, 0xd89b72, 0xf1bc95];
const HAIRS = [0x211b1c, 0x412a20, 0x2c2320];

function makeLeg(side: number) {
  const pivot = new T.Group();
  pivot.position.set(side * 0.115, 0.94, 0);
  rod(pivot, 0x263244, [0, 0, 0], [0, -0.44, -0.02], 0.155);
  rod(pivot, 0x263244, [0, -0.42, -0.02], [0, -0.85, 0.01], 0.122);
  cushion(pivot, 0x181e28, 0, -0.875, -0.04, 0.132, 0.11, 0.255);
  return pivot;
}

function takeawayCup(parent: T.Group, x: number, y: number, z: number) {
  const cup = new T.Group();
  cup.position.set(x, y, z);
  disc(cup, 0xf6f3ea, 0, 0, 0, 0.105, 0.155, 0.105);
  disc(cup, 0xb87b48, 0, -0.005, 0, 0.112, 0.065, 0.112);
  disc(cup, 0xffffff, 0, 0.082, 0, 0.116, 0.022, 0.116);
  disc(cup, 0x47220e, 0, 0.095, 0, 0.032, 0.01, 0.032);
  parent.add(cup);
  return cup;
}

interface Particle {
  g: T.Group;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
}

export function createWalker(o: ObstacleData, trackX: number) {
  const idx = Math.abs(Math.round(o.z));
  const isCoffee = o.kind === "coffee";
  const isTrash = o.kind === "trash";
  const hairColor = isTrash ? 0x2b1d19 : HAIRS[idx % HAIRS.length];
  const actor = rider(
    false,
    isCoffee ? 0xf2c94c : isTrash ? 0xd87a98 : SHIRTS[idx % SHIRTS.length],
    SKINS[idx % SKINS.length],
    hairColor,
    true,
  );
  actor.root.remove(actor.seat);
  actor.passenger.remove(actor.hips);
  actor.passenger.position.y = 0.88;
  shadow(actor.root, 0.72, 0.58);

  // Female employee hairstyle (long hair & bun at back of head) for the trash carrier.
  if (isTrash) {
    ball(actor.head, hairColor, 0, -0.05, 0.125, 0.28, 0.36, 0.17);
    ball(actor.head, hairColor, 0, 0.13, 0.17, 0.16, 0.15, 0.15);
    ball(actor.head, 0xffdf4a, 0, 0.13, 0.13, 0.12, 0.04, 0.08);
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  actor.root.add(leftLeg, rightLeg);

  let tray: T.Group | undefined;
  let bin: T.Group | undefined;
  let burst: T.Group | undefined;
  const particles: Particle[] = [];

  if (isCoffee) {
    tray = new T.Group();
    tray.position.set(0, 0.23, -0.34);
    cushion(tray, 0x3b2a22, 0, 0, 0, 0.36, 0.025, 0.24);
    takeawayCup(tray, -0.085, 0.09, 0);
    takeawayCup(tray, 0.085, 0.09, 0.01);
    actor.body.add(tray);

    burst = new T.Group();
    burst.visible = false;
    for (let i = 0; i < 9; i++) {
      const g = new T.Group();
      const s = 0.045 + (i % 3) * 0.02;
      ball(g, i % 2 ? 0x47220e : 0x6b3618, 0, 0, 0, s, s * 1.15, s);
      burst.add(g);
      const a = (i / 9) * Math.PI * 2;
      particles.push({
        g,
        vx: Math.cos(a) * (0.45 + (i % 3) * 0.22),
        vy: 1.1 + (i % 4) * 0.35,
        vz: 0.7 + (i % 3) * 0.45,
        spin: 0,
      });
    }
    actor.root.add(burst);
  } else if (isTrash) {
    // Office trash bin overflowing with crumpled paper, sticky notes & cups.
    bin = new T.Group();
    bin.position.set(0, 0.16, -0.35);
    disc(bin, 0x3b4d59, 0, 0, 0, 0.33, 0.36, 0.33);
    disc(bin, 0x6b7f8c, 0, 0.175, 0, 0.36, 0.032, 0.36);
    for (let i = 0; i < 3; i++)
      disc(bin, 0x4f6473, 0, -0.08 + i * 0.09, 0, 0.342, 0.016, 0.342);
    // Trash peeking out of the top
    ball(bin, 0xf6f3ea, -0.06, 0.22, 0.03, 0.11, 0.1, 0.11);
    ball(bin, 0xeae5d6, 0.07, 0.21, -0.04, 0.1, 0.09, 0.1);
    box(bin, 0xffdf4a, 0.01, 0.23, 0.06, 0.085, 0.065, 0.02).rotation.z = 0.4;
    disc(bin, 0xef5a45, -0.02, 0.22, -0.06, 0.075, 0.1, 0.075).rotation.x = 0.45;
    actor.body.add(bin);

    // 12 pieces of office trash that burst and scatter across the hallway floor on collision!
    burst = new T.Group();
    burst.visible = false;
    for (let i = 0; i < 12; i++) {
      const g = new T.Group();
      const kind = i % 4;
      if (kind === 0) {
        // Crumpled white paper ball
        const s = 0.085 + (i % 3) * 0.018;
        ball(g, 0xf6f3ea, 0, 0, 0, s, s * 0.88, s);
      } else if (kind === 1) {
        // Yellow/pink sticky note or paper scrap
        box(g, i % 2 ? 0xffdf4a : 0xff9fb2, 0, 0, 0, 0.11, 0.012, 0.13);
      } else if (kind === 2) {
        // Crushed soda/coffee cup
        disc(g, i % 3 ? 0xef5a45 : 0x52a6c9, 0, 0, 0, 0.075, 0.11, 0.075);
      } else {
        // Cardboard scrap / banana peel
        box(g, i % 2 ? 0xc2935b : 0xf2c94c, 0, 0, 0, 0.12, 0.025, 0.07);
      }
      burst.add(g);
      const a = (i / 12) * Math.PI * 2 + 0.2;
      const dist = 0.9 + (i % 4) * 0.45;
      particles.push({
        g,
        vx: Math.cos(a) * dist,
        vy: 1.5 + (i % 3) * 0.55,
        vz: Math.sin(a) * dist,
        spin: (i % 2 ? 1 : -1) * (6 + (i % 4) * 2.5),
      });
    }
    actor.root.add(burst);
  } else {
    const stack = new T.Group();
    stack.position.set(0, 0.22, -0.25);
    box(stack, 0xe8b44c, 0, 0, 0, 0.34, 0.045, 0.24);
    box(stack, 0xf7f5ee, 0.01, 0.046, 0, 0.32, 0.04, 0.22);
    box(stack, 0x3b7b9e, -0.01, 0.088, 0, 0.33, 0.045, 0.23);
    actor.body.add(stack);
  }

  const root = actor.root;

  function animate(time: number, s: GameState) {
    const t = s.phase === "menu" ? time : s.elapsed;
    const x = obstacleX(o, t);
    const vx = Math.cos(t * 1.45 + o.z);
    const speedFactor = Math.min(1, Math.abs(vx) * 1.35);

    const knocked = s.lastHit === o.z && s.impact > 0;
    const age = knocked ? 0.48 - s.impact : 0;
    const push = knocked ? T.MathUtils.smoothstep(age, 0, 0.16) : 0;
    const trashScattered = isTrash && s.lastHit === o.z && s.trashTime > 0;
    const scatterAge = trashScattered ? 5.5 - s.trashTime : 0;

    const stride = Math.sin(t * 7.5 + o.z) * 0.44 * speedFactor;
    const bob = Math.abs(Math.sin(t * 7.5 + o.z)) * 0.036 * speedFactor;

    root.position.x = trackX + x - s.impactSide * push * 0.85;
    root.position.y = bob + Math.sin(push * Math.PI) * 0.14;
    root.rotation.y =
      (vx >= 0 ? -Math.PI / 2 : Math.PI / 2) - s.impactSide * push * 0.7;
    root.rotation.z = s.impactSide * Math.sin(push * Math.PI) * 0.28;

    leftLeg.rotation.x = stride;
    rightLeg.rotation.x = -stride;

    actor.body.rotation.x = -0.07 - speedFactor * 0.04;
    actor.body.rotation.y = stride * 0.16;

    const distZ = o.z - s.z;
    const lookBoss =
      distZ > -2 && distZ < 9 ? (vx >= 0 ? -0.58 : 0.58) : 0;
    actor.head.rotation.y = lookBoss;

    actor.arms[0].rotation.x = 0.62 + push * 0.65;
    actor.arms[1].rotation.x = 0.62 + push * 0.65;
    actor.arms[0].rotation.z = -0.24 - push * 0.22;
    actor.arms[1].rotation.z = 0.24 + push * 0.22;

    if (tray) {
      if (knocked) {
        tray.position.set(
          0,
          0.23 + age * 2.2 - 3.6 * age * age,
          -0.34 - age * 1.4,
        );
        tray.rotation.set(age * 9, age * 5, age * 7);
      } else {
        tray.position.set(0, 0.23 + bob * 0.35, -0.34);
        tray.rotation.set(0, 0, -stride * 0.08);
      }
    }

    if (bin) {
      // Once bumped, the bin is now upside-down on the Boss's head!
      bin.visible = !trashScattered;
      if (bin.visible) {
        bin.position.set(0, 0.16 + bob * 0.35, -0.35);
        bin.rotation.set(0, 0, -stride * 0.06);
      }
    }

    if (burst) {
      if (isTrash) {
        burst.visible = trashScattered;
        if (trashScattered) {
          burst.position.set(0, 0, 0);
          const dtScatter = Math.min(1.2, scatterAge);
          for (const d of particles) {
            const y = Math.max(
              0.04,
              1.12 + d.vy * dtScatter - 4.4 * dtScatter * dtScatter,
            );
            const landed = y <= 0.045;
            const spread = landed ? Math.min(dtScatter, 0.65) : dtScatter;
            d.g.position.set(d.vx * spread * 1.3, y, d.vz * spread * 1.3);
            d.g.rotation.set(
              d.spin * spread,
              d.spin * spread * 0.7,
              d.spin * spread * 0.5,
            );
          }
        }
      } else {
        burst.visible = knocked;
        if (knocked) {
          burst.position.set(0, 1.18, 0);
          for (const d of particles) {
            d.g.position.set(
              d.vx * age * 2.2,
              d.vy * age - 3.2 * age * age,
              d.vz * age * 2.2,
            );
          }
        }
      }
    }
  }

  return { root, animate };
}
