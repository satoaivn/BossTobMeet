import * as T from "three";
import { FALL_DURATION, FALL_IMPACT } from "../game/physics";
import { groundHeight, type TrackData } from "../game/track";
import type { GameState, WheelMotion } from "../types/game";
import { box, lamp, shadow, shape } from "./shapes";
import type { createPlayerRig } from "./people";

const smooth = T.MathUtils.smoothstep;
function spring(w: WheelMotion) {
  const t = 0.34 - w.compression;
  return w.compression > 0 ? Math.sin(t * 28) * Math.exp(-t * 9) : 0;
}
function pitch(track: TrackData, w: WheelMotion, z: number) {
  if (w.flying) return Math.max(-0.22, Math.min(0.22, w.vy * 0.056));
  return Math.atan(
    (groundHeight(track, z + 0.27) - groundHeight(track, z - 0.27)) / 0.54,
  );
}
function footprint() {
  const g = new T.Group();
  shadow(g, 1.24, 1.1);
  return g;
}
export class Motion {
  readonly frontShadow = footprint();
  readonly rearShadow = footprint();
  readonly debris = new T.Group();
  private pieces = Array.from({ length: 23 }, (_, i) =>
    i % 3
      ? shape(
          this.debris,
          lamp,
          i % 2 ? 0xffbc20 : 0xfff5b5,
          0,
          0,
          0,
          0.018,
          0.135,
          0.018,
        )
      : box(
          this.debris,
          i % 2 ? 0xeaf7ff : 0xffe1a4,
          0,
          0,
          0,
          0.15,
          0.006,
          0.208,
        ),
  );
  constructor(private track: TrackData) {}
  pose(rig: ReturnType<typeof createPlayerRig>, s: GameState, time: number) {
    const { driver, boss } = rig;
    const t = s.fallTime,
      side = s.fallSide;
    const recovery = s.hp ? smooth(t, 1.22, FALL_DURATION) : 0;
    const fall = smooth(t, 0.08, FALL_IMPACT) * (1 - recovery);
    const close = smooth(t, 0, 0.72) * (1 - recovery);
    boss.root.rotation.y *= 1 - close * 0.85;
    const bump = s.impact / 0.48;
    const jolt = Math.sin(s.impact * 31) * bump;
    const slam =
      t >= FALL_IMPACT
        ? Math.exp(-10 * (t - FALL_IMPACT)) * Math.sin((t - FALL_IMPACT) * 33)
        : 0;
    const front = s.front,
      rear = s.rear;
    const airborne = Math.max(
      0,
      rear.y - groundHeight(this.track, s.z - s.gap),
    );
    const sway = Math.sin(time * 13) * Math.min(1, s.wobble);
    const panic = Math.min(1, airborne * 1.8 + s.wobble * 0.79 + bump * 0.65);
    const launch = rear.flying ? rear.vy : 0;
    const hop = spring(rear),
      thump = spring(front);
    driver.root.position.y = front.y;
    boss.root.position.y = rear.y;
    driver.root.rotation.order = boss.root.rotation.order = "YXZ";
    driver.root.rotation.x = pitch(this.track, front, s.z) + thump * 0.09;
    boss.root.rotation.x = pitch(this.track, rear, s.z - s.gap) + hop * 0.11;
    boss.root.rotation.z =
      (sway * 0.116 + jolt * 0.14 * s.impactSide) * (1 - close);
    boss.root.position.y += Math.abs(boss.root.rotation.z) * 0.267;
    const pitchDir =
      s.fallKind === "front" ? -1 : s.fallKind === "back" ? 1 : 0;
    const tip = smooth(t, 0.17, 0.91) * (1 - recovery);
    const tilt = tip * 1.53 + slam * 0.065;
    // Pivot the chair about its caster rim and let the passenger slide past it.
    boss.seat.rotation.set(
      pitchDir * tilt,
      0,
      pitchDir ? 0 : side * tilt,
      "YXZ",
    );
    boss.seat.position.set(
      pitchDir ? -0.09 * side * tip : 0,
      (pitchDir === 1 ? 0.394 : 0.326) * Math.sin(tilt),
      pitchDir * 0.085 * tip,
    );
    boss.hips.rotation.x = -1.39 * Math.abs(pitchDir) * fall;
    driver.body.rotation.x -= bump * 0.37 + thump * 0.24;
    driver.head.rotation.y += side * close * 1.12;
    boss.body.rotation.x =
      -0.045 - launch * 0.08 - 0.32 * hop - 0.46 * bump + 0.16 * fall;
    boss.body.rotation.z =
      (swingRoll(s.swing, sway) + jolt * 0.24 * s.impactSide) * (1 - close);
    boss.head.rotation.y += side * fall * (pitchDir ? 0.62 : 1.28);
    boss.head.rotation.z = sway * 0.22 * (1 - close) - side * 0.12 * fall;
    boss.head.rotation.x = -0.08 * launch - 0.38 * hop - 0.25 * bump;
    // The hip pivot carries both legs and torso clear of the armrest before contact.
    const slide = smooth(t, 0.22, 0.79) * (1 - recovery);
    boss.passenger.position.set(
      side * (pitchDir ? 0.77 : 0.745) * slide,
      0.468 +
        0.335 * Math.sin(Math.PI * fall) -
        (pitchDir ? 0.275 : 0.213) * fall +
        0.088 * slam +
        0.095 * airborne -
        0.105 * hop,
      (pitchDir ? pitchDir * 0.53 : 0.176) * fall,
    );
    boss.passenger.rotation.set(
      (pitchDir ? pitchDir * 1.62 : 0.06) * fall,
      -side * 0.13 * fall,
      -side * (pitchDir ? 0.035 : 1.615) * fall,
      "YXZ",
    );
    boss.arms.forEach((arm, i) => {
      const sign = i ? 1 : -1;
      const reach = (1 - close) * panic + Math.sin(fall * Math.PI) * 0.97;
      arm.rotation.z =
        sign *
        (reach * (1.88 + 0.31 * Math.cos(time * 15 + i * 3)) + 0.24 * fall);
      arm.rotation.x =
        (pitchDir === -1 ? -1.22 * fall : 0) +
        0.11 +
        reach * (0.43 + 0.3 * Math.sin(time * 18 + i * 2)) +
        0.12 * fall;
    });
    for (const [actor, mark] of [
      [driver, this.frontShadow],
      [boss, this.rearShadow],
    ] as const) {
      const { x, z } = actor.root.position;
      const y = groundHeight(this.track, -z);
      mark.position.set(x, y + 0.009, z);
      mark.rotation.x = Math.atan(
        (groundHeight(this.track, -z + 0.3) -
          groundHeight(this.track, -z - 0.3)) /
          0.6,
      );
      mark.scale.setScalar(
        Math.max(0.35, 1 - (actor.root.position.y - y) * 0.52),
      );
    }
    const bursting =
      bump > 0 ||
      (t > FALL_IMPACT && t < FALL_IMPACT + 0.48) ||
      rear.compression > 0;
    if (bursting) {
      const impact = t >= FALL_IMPACT;
      const age = impact
        ? t - FALL_IMPACT
        : bump
          ? 0.48 - s.impact
          : 0.34 - rear.compression;
      const origin =
        impact || !bump ? boss.root.position : driver.root.position;
      this.debris.position.copy(origin);
      if (impact) this.debris.position.z += pitchDir * 1.13;
      this.debris.position.x += impact
        ? side * 0.89
        : bump
          ? -s.impactSide * 0.28
          : 0;
      this.pieces.forEach((piece, i) => {
        const a = i * 2.4,
          length =
            (0.07 + age * (1.4 + (i % 4) * 0.51)) * (impact || bump ? 1 : 0.65);
        const height =
          (impact ? 0.12 : bump ? 0.46 : 0.025) +
          age * (2.05 + (i % 5) * 0.36) -
          5.8 * age * age;
        piece.position.set(
          Math.cos(a) * length,
          Math.max(0.024, height),
          Math.sin(a) * length + 0.22,
        );
        piece.rotation.set(age * 13 + a, age * 8, -a);
        const k = (1 - smooth(age, 0.14, 0.49)) * (bump || impact ? 1 : 0.49);
        if (i % 3) piece.scale.set(0.02 * k, 0.17 * k, 0.02 * k);
        else piece.scale.set(0.15 * k, 0.007 * k, 0.21 * k);
      });
    }
    return {
      bursting,
      close,
      shake: jolt * 0.135 + slam * 0.128 + hop * 0.103 + thump * 0.056,
      lift: (front.y + rear.y) * 0.5,
    };
  }
}
function swingRoll(swing: number, sway: number) {
  return swing * 0.29 + sway * 0.45;
}
