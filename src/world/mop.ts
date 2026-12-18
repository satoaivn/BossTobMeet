import * as T from "three";
import type { GameState, ObstacleData } from "../types/game";
import { rider } from "./people";
import { ball, box, cushion, disc, lamp, rod, shadow, shape } from "./shapes";

export function createMopCleaner(o: ObstacleData) {
  const root = new T.Group();
  const faceSign = o.x > 0 ? 1 : -1;

  // Shimmering wet floor puddle under the mop area
  const puddle = new T.Group();
  shape(puddle, lamp, 0x8be4ff, 0, 0.012, 0.05, 0.88, 0.008, 0.72);
  disc(puddle, 0xbef2ff, -0.18, 0.014, 0.14, 0.42, 0.008, 0.34);
  disc(puddle, 0xbef2ff, 0.24, 0.014, -0.1, 0.36, 0.008, 0.3);
  root.add(puddle);

  // Cleaning lady (blue-teal uniform, white apron, tied hair + headscarf)
  const actor = rider(false, 0x2c8ca8, 0xe8ac84, 0x2f2523, true);
  actor.root.remove(actor.seat);
  actor.passenger.remove(actor.hips);
  actor.passenger.position.y = 0.88;
  shadow(actor.root, 0.72, 0.58);

  // Tied bun + teal cleaning headscarf
  ball(actor.head, 0x2f2523, 0, 0.12, 0.15, 0.16, 0.15, 0.15);
  disc(actor.head, 0x52c4ce, 0, 0.11, 0.02, 0.32, 0.08, 0.32);

  // White cleaning apron across front of torso
  cushion(actor.body, 0xf7f6f0, 0, 0.21, -0.145, 0.28, 0.34, 0.03);
  box(actor.body, 0x2c8ca8, 0, 0.16, -0.162, 0.12, 0.09, 0.01);

  // Standing legs in steady mopping stance
  for (const i of [-1, 1]) {
    const x = 0.115 * i;
    rod(actor.root, 0x233142, [x, 0.94, 0], [x, 0.49, i * -0.05], 0.155);
    rod(actor.root, 0x233142, [x, 0.51, i * -0.05], [x, 0.09, i * 0.07], 0.122);
    cushion(actor.root, 0x1a2029, x, 0.064, i * 0.07 - 0.04, 0.132, 0.11, 0.25);
  }

  actor.root.position.set(faceSign * 0.18, 0, -0.16);
  actor.root.rotation.y = faceSign * 0.55;
  root.add(actor.root);

  // Long mop handle + fluffy mop head sweeping across the wet puddle
  const mop = new T.Group();
  mop.position.set(-faceSign * 0.08, 0.96, 0.1);
  // Mop handle angled down to floor
  rod(mop, 0xd8a86b, [0, 0.42, -0.08], [0, -0.92, 0.14], 0.036);
  // Mop connector + fluffy cotton mop strands
  disc(mop, 0xef4925, 0, -0.88, 0.14, 0.14, 0.07, 0.14);
  for (let i = -2; i <= 2; i++) {
    cushion(
      mop,
      i % 2 ? 0xf6f3ea : 0xe5e1d5,
      i * 0.065,
      -0.93,
      0.14 + Math.abs(i) * 0.012,
      0.075,
      0.065,
      0.24,
    );
  }
  root.add(mop);

  // Blue mop bucket with soapy water
  const bucket = new T.Group();
  bucket.position.set(faceSign * 0.42, 0, 0.22);
  disc(bucket, 0x1e6fb8, 0, 0.18, 0, 0.34, 0.36, 0.34);
  disc(bucket, 0x145088, 0, 0.35, 0, 0.37, 0.035, 0.37);
  disc(bucket, 0x8be4ff, 0, 0.32, 0, 0.3, 0.02, 0.3);
  root.add(bucket);

  // Bright yellow A-frame "CHÚ Ý SÀN TRƠN" wet floor sign
  const signFrame = new T.Group();
  signFrame.position.set(-faceSign * 0.42, 0, 0.26);
  signFrame.rotation.y = -faceSign * 0.25;
  const frontPanel = box(signFrame, 0xffcf25, 0, 0.29, 0.08, 0.32, 0.56, 0.026);
  frontPanel.rotation.x = -0.22;
  const backPanel = box(signFrame, 0xebb914, 0, 0.29, -0.08, 0.32, 0.56, 0.026);
  backPanel.rotation.x = 0.22;
  // Warning icon mark on the yellow sign
  box(signFrame, 0x181e28, 0, 0.34, 0.11, 0.13, 0.13, 0.01).rotation.z =
    Math.PI / 4;
  box(signFrame, 0xffcf25, 0, 0.34, 0.118, 0.025, 0.075, 0.008);
  root.add(signFrame);

  function animate(time: number, s: GameState) {
    const t = time * 3.6 + o.z;
    const sweep = Math.sin(t);
    const hit = s.lastHit === o.z && s.impact > 0;
    const age = hit ? 0.48 - s.impact : 0;
    const push = hit ? T.MathUtils.smoothstep(age, 0, 0.16) : 0;

    // Sweeping mop motion across the wet puddle
    mop.position.x = -faceSign * 0.08 + sweep * 0.28;
    mop.rotation.z = -sweep * 0.22 + push * 0.55;
    mop.rotation.x = 0.1 + Math.cos(t * 2) * 0.06 - push * 0.4;

    actor.body.rotation.x = -0.18 - Math.abs(sweep) * 0.06;
    actor.body.rotation.y = sweep * 0.24;
    actor.head.rotation.y =
      Math.abs(s.z - o.z) < 6 ? -faceSign * 0.55 : sweep * 0.18;

    actor.arms[0].rotation.x = 0.55 + sweep * 0.2 + push * 0.45;
    actor.arms[1].rotation.x = 0.72 - sweep * 0.2 + push * 0.45;
    actor.arms[0].rotation.z = -0.16 + sweep * 0.18;
    actor.arms[1].rotation.z = 0.16 + sweep * 0.18;

    // Knock the yellow wet-floor sign & bucket slightly if hit!
    signFrame.position.y = Math.sin(push * Math.PI) * 0.18;
    signFrame.rotation.z = -s.impactSide * push * 0.85;
    bucket.rotation.z = s.impactSide * push * 0.55;
  }

  return { root, animate };
}
