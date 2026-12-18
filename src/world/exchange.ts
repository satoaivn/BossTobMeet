import * as T from "three";
import { type Exchange, throwPose } from "../game/track";
import type { GameState } from "../types/game";
import { rider } from "./people";
import { box, ball, cushion, rod, shadow, lamp, shape } from "./shapes";

function colleague(side: number) {
  const actor = rider(false, side < 0 ? 0xe8a037 : 0x428fb4, 0xebae84);
  actor.root.remove(actor.seat);
  actor.passenger.remove(actor.hips);
  actor.passenger.position.y = 0.88;
  actor.root.rotation.y = (side * Math.PI) / 2;
  shadow(actor.root, 0.85, 0.65);
  for (const i of [-1, 1]) {
    const x = 0.115 * i;
    rod(actor.root, 0x293446, [x, 0.958, 0], [x, 0.486, -0.063], 0.165);
    rod(actor.root, 0x293446, [x, 0.528, -0.063], [x, 0.092, i * 0.088], 0.129);
    cushion(
      actor.root,
      0x191e28,
      x,
      0.068,
      i * 0.088 - 0.044,
      0.14,
      0.127,
      0.277,
    );
  }
  return actor;
}
export function createExchange(a: Exchange) {
  const root = new T.Group(),
    item = new T.Group(),
    left = colleague(-1),
    right = colleague(1);
  root.add(left.root, right.root, item);
  if (a.kind === "parcel") {
    cushion(item, 0xc38742, 0, 0, 0, 0.397, 0.286, 0.296);
    box(item, 0xffce6b, 0, 0, 0, 0.059, 0.29, 0.299);
    box(item, 0xffffff, 0.113, 0, 0.15, 0.113, 0.062, 0.004);
  } else if (a.kind === "file") {
    cushion(item, 0xec4430, 0, 0, 0, 0.383, 0.102, 0.29);
    box(item, 0xfff6eb, 0.009, 0, 0, 0.352, 0.067, 0.297);
    box(item, 0x35383c, -0.14, 0.053, 0, 0.044, 0.009, 0.259);
  } else {
    ball(item, 0xff6025, 0, 0, 0, 0.339, 0.339, 0.339);
    ball(item, 0xfdfce0, 0, 0, 0, 0.343, 0.083, 0.343);
  }
  const marker = new T.Group();
  root.add(marker);
  for (const side of [-1, 1]) {
    for (const sign of [-1, 1])
      shape(
        marker,
        lamp,
        0xff7e26,
        side * (a.reach - 0.55),
        0.019,
        0.25 * sign,
        0.146,
        0.012,
        0.595,
      ).rotation.y = side * sign * 0.56;
  }
  function animate(s: GameState) {
    const age = s.elapsed - s.throwTime,
      deflected = s.lastThrow === a.z && age < 1;
    const { x, y, u, direction, phase } = throwPose(
      a,
      deflected ? s.throwTime : s.elapsed,
    );
    const flight = Math.sin(u * Math.PI);
    const gather = phase < 0.19 ? Math.sin((phase / 0.19) * Math.PI) : 0;
    item.position.set(x - 0.21 * direction * gather, y - 0.15 * gather, 0);
    item.rotation.set(flight * 0.68, u * Math.PI * direction, u * Math.PI * 2);
    if (deflected) {
      item.position.x += direction * age * 2.3;
      item.position.z -= age * 1.5;
      item.position.y = Math.max(0.168, y + 0.83 * age - 5 * age * age);
      item.rotation.x += age * 11;
    }
    marker.scale.x = 1 + 0.056 * Math.sin(s.elapsed * 13);
    for (const actor of [left, right]) {
      const side = actor === left ? -1 : 1;
      const throwing = direction === -side;
      const reach = throwing
        ? 1 - T.MathUtils.smoothstep(phase, 0.23, 0.62)
        : T.MathUtils.smoothstep(phase, 0.39, 0.81);
      const windup =
        throwing && phase < 0.19 ? Math.sin((phase / 0.19) * Math.PI) : 0;
      actor.root.position.x = side * (a.reach + 0.465);
      actor.body.rotation.x = -0.21 * reach + 0.11 * windup;
      actor.head.rotation.x = 0.27 * flight;
      actor.arms.forEach((arm, i) => {
        arm.rotation.x = 0.07 + 0.35 * reach - 0.67 * windup;
        arm.rotation.z = (i ? 1 : -1) * (0.18 - 0.53 * reach);
      });
    }
  }
  return { root, animate };
}
