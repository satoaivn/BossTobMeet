import * as T from "three";
import type { GameState, ObstacleData } from "../types/game";
import { rider } from "./people";
import { ball, box, cushion, lamp, rod, shadow, shape } from "./shapes";

function fighter(shirt: number, skin: number, hair: number, prop: boolean) {
  const actor = rider(false, shirt, skin, hair, true);
  actor.root.remove(actor.seat);
  actor.passenger.remove(actor.hips);
  actor.passenger.position.y = 0.88;
  shadow(actor.root, 0.78, 0.62);

  // Athletic staggered fighting stance: front leg forward (-Z), back leg braced (+Z).
  const stances = [
    { x: -0.125, kneeZ: -0.11, footZ: -0.14 },
    { x: 0.125, kneeZ: 0.04, footZ: 0.13 },
  ];
  for (const leg of stances) {
    rod(
      actor.root,
      0x263244,
      [leg.x, 0.94, 0],
      [leg.x, 0.5, leg.kneeZ],
      0.16,
    );
    rod(
      actor.root,
      0x263244,
      [leg.x, 0.52, leg.kneeZ],
      [leg.x, 0.09, leg.footZ],
      0.125,
    );
    cushion(
      actor.root,
      0x181e28,
      leg.x,
      0.064,
      leg.footZ - 0.045,
      0.135,
      0.115,
      0.26,
    );
  }

  // Give one fighter a rolled-up report to swing during the argument.
  if (prop) {
    const roll = new T.Group();
    roll.position.set(0.055, -0.34, -0.22);
    roll.rotation.x = Math.PI / 2 - 0.35;
    cushion(roll, 0xf6f3ea, 0, 0, -0.12, 0.055, 0.055, 0.34);
    box(roll, 0xef4925, 0, 0, -0.06, 0.06, 0.06, 0.05);
    actor.arms[1].add(roll);
  }

  // Small floating comic exclamation mark above each arguing employee's head.
  const emote = new T.Group();
  emote.position.set(0, 1.94, 0);
  shape(emote, lamp, 0xff4b3a, 0, 0.085, 0, 0.036, 0.13, 0.036);
  shape(emote, lamp, 0xffd22f, 0, -0.02, 0, 0.04, 0.04, 0.04);
  actor.root.add(emote);

  return { actor, emote };
}

function comicStar() {
  const g = new T.Group();
  for (let i = 0; i < 3; i++) {
    const bar = shape(g, lamp, i % 2 ? 0xff7b29 : 0xffdf3b, 0, 0, 0, 0.17, 0.038, 0.038);
    bar.rotation.z = (i * Math.PI) / 3;
    bar.rotation.y = (i * Math.PI) / 6;
  }
  ball(g, 0xffffff, 0, 0, 0, 0.065, 0.065, 0.065);
  return g;
}

export function createBrawl(o: ObstacleData) {
  const root = new T.Group();
  const left = fighter(0xd94b38, 0xebae84, 0x211b1c, true);
  const right = fighter(0x2c7ea6, 0xd89b72, 0x4a2f22, false);
  root.add(left.actor.root, right.actor.root);

  // Subtle scattered office papers on the floor from the scuffle.
  const papers: [number, number, number][] = [
    [-0.24, 0.22, 0.4],
    [0.18, -0.26, -0.7],
    [0.04, 0.34, 1.1],
  ];
  for (const [px, pz, rot] of papers) {
    const sheet = box(root, 0xf7f5ee, px, 0.014, pz, 0.17, 0.008, 0.22);
    sheet.rotation.y = rot;
  }

  // Sleek corner hazard ticks on the floor matching the office signage style.
  const zone = new T.Group();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      shape(zone, lamp, 0xff6b2b, sx * 0.52, 0.016, sz * 0.28, 0.14, 0.01, 0.04);
      shape(zone, lamp, 0xffcf25, sx * 0.57, 0.016, sz * 0.23, 0.04, 0.01, 0.14);
    }
  }
  root.add(zone);

  // Crisp comic star burst that pops briefly between fists on punch impacts.
  const star = comicStar();
  star.position.set(0, 1.32, 0);
  root.add(star);

  function animate(time: number, s: GameState) {
    const t = time * 7.2 + o.z * 0.7;
    const hitBoss = s.lastHit === o.z && s.impact > 0;
    const lunge = hitBoss
      ? Math.sin(T.MathUtils.clamp((0.48 - s.impact) / 0.36, 0, 1) * Math.PI)
      : 0;

    // Slight footwork sway while keeping both employees clearly separated.
    const sway = Math.sin(t * 0.42) * 0.06;
    const bounceL = Math.abs(Math.sin(t)) * 0.032;
    const bounceR = Math.abs(Math.cos(t)) * 0.032;

    left.actor.root.position.set(-0.45 + sway, bounceL, Math.sin(t * 0.5) * 0.05);
    right.actor.root.position.set(0.45 + sway, bounceR, -Math.sin(t * 0.5) * 0.05);

    // Face each other cleanly (-PI/2 faces +X, +PI/2 faces -X).
    left.actor.root.rotation.y =
      -Math.PI / 2 + Math.sin(t * 0.6) * 0.14 + (hitBoss ? s.impactSide * lunge * 1.05 : 0);
    right.actor.root.rotation.y =
      Math.PI / 2 - Math.sin(t * 0.6) * 0.14 + (hitBoss ? s.impactSide * lunge * 0.95 : 0);

    // Alternating jabs, blocks, and recoil.
    const swing = Math.sin(t);
    const leftAttack = Math.max(0, swing);
    const rightAttack = Math.max(0, -swing);

    // Left fighter (red shirt + rolled report)
    left.actor.body.rotation.x = -0.14 - leftAttack * 0.14 + rightAttack * 0.1;
    left.actor.body.rotation.z = swing * 0.09;
    left.actor.head.rotation.x = rightAttack * 0.18 - leftAttack * 0.08;
    left.actor.head.rotation.y = -swing * 0.2;
    left.actor.arms[0].rotation.x = 0.55 + rightAttack * 0.35;
    left.actor.arms[1].rotation.x = 0.35 + leftAttack * 1.15 + lunge * 0.65;
    left.actor.arms[0].rotation.z = -0.25;
    left.actor.arms[1].rotation.z = 0.18 - leftAttack * 0.24;

    // Right fighter (blue shirt)
    right.actor.body.rotation.x = -0.14 - rightAttack * 0.14 + leftAttack * 0.1;
    right.actor.body.rotation.z = -swing * 0.09;
    right.actor.head.rotation.x = leftAttack * 0.18 - rightAttack * 0.08;
    right.actor.head.rotation.y = swing * 0.2;
    right.actor.arms[0].rotation.x = 0.35 + rightAttack * 1.15 + lunge * 0.65;
    right.actor.arms[1].rotation.x = 0.55 + leftAttack * 0.35;
    right.actor.arms[0].rotation.z = -0.18 + rightAttack * 0.24;
    right.actor.arms[1].rotation.z = 0.25;

    // Floating anger emotes bobbing gently above heads.
    left.emote.position.y = 1.92 + Math.sin(t * 1.6) * 0.05;
    left.emote.scale.setScalar(0.85 + leftAttack * 0.3);
    right.emote.position.y = 1.92 + Math.cos(t * 1.6) * 0.05;
    right.emote.scale.setScalar(0.85 + rightAttack * 0.3);

    // Pop the small comic star only near punch peaks (or larger when hitting the Boss).
    const peak = Math.pow(Math.abs(swing), 4);
    const starScale = hitBoss ? 0.9 + lunge * 0.6 : peak * 0.95;
    star.position.set(
      sway + (hitBoss ? s.impactSide * lunge * 0.38 : swing * 0.08),
      1.32 + peak * 0.06,
      0,
    );
    star.scale.setScalar(Math.max(0.001, starScale));
    star.rotation.z = time * 6;
    zone.scale.setScalar(1 + 0.04 * Math.sin(time * 9 + o.z));
  }

  return { root, animate };
}
