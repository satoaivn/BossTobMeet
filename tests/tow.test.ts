import { it, expect } from "vitest";
import {
  createInitialState,
  stepSimulation,
  respawnAtCheckpoint,
} from "../src/game/physics";
import { generateTrack, throwPose } from "../src/game/track";
import { DEFAULT_SETTINGS } from "../src/types/game";
function setup() {
  const s = createInitialState(),
    t = generateTrack();
  s.phase = "playing";
  const tick = (steer = 0, brake = 0) =>
    stepSimulation(s, t, { steer, brake }, DEFAULT_SETTINGS, 1 / 120);
  return { s, t, tick };
}
it("slack tightens on acceleration, then the rear chair coasts under braking", () => {
  const { s, tick } = setup(),
    initial = s.gap;
  for (let i = 0; i < 145; i++) tick();
  const stretched = s.gap;
  expect(stretched).toBeGreaterThan(initial + 0.2);
  for (let i = 0; i < 32; i++) tick(0, 1);
  expect(s.gap).toBeLessThan(stretched - 0.25);
  expect(s.gap).toBeGreaterThanOrEqual(1.16);
  respawnAtCheckpoint(s);
  expect([s.gap, s.swing, s.rearVx]).toEqual([initial, 0, 0]);
});
it("rear chair lags a lane change and continues drifting after release", () => {
  const { s, tick } = setup();
  s.speed = 55;
  for (let i = 0; i < 36; i++) tick(1);
  expect(s.swing).toBeLessThan(-0.38);
  const rear = s.offsetX + s.swing;
  for (let i = 0; i < 12; i++) tick();
  expect(s.offsetX + s.swing).toBeGreaterThan(rear);
});
it("braking tumble pitches forward, wall tips sideways and landing tips back", () => {
  for (const mode of ["front", "side", "back"]) {
    const { s, tick } = setup();
    s.hp = 1;
    s.speed = 64;
    if (mode === "front") {
      s.wobble = 1;
      s.gap = 1.3;
    } else if (mode === "side") s.offsetX = 1.8;
    else {
      s.wobble = 1;
      s.rear.compression = 0.28;
    }
    tick(0, mode === "front" ? 0.8 : 0);
    expect([s.phase, s.fallKind]).toEqual(["falling", mode]);
  }
});
it("coworkers alternate throws and only the Boss chair loses a heart when struck", () => {
  for (const rear of [true, false]) {
    const { t, s, tick } = setup();
    expect(new Set(t.throws.map((a) => Math.floor(a.z / 500))).size).toBe(4);
    const a = t.throws[0];
    expect(throwPose(a, 0).x * throwPose(a, 1).x).toBeLessThan(0);
    s.z = a.z + (rear ? s.gap : 0);
    s.elapsed = 0.5;
    expect(tick().thrownHit).toBe(rear ? true : undefined);
    expect(s.hp).toBe(rear ? 4 : 5);
    for (let i = 0; i < 20; i++) tick();
    expect(s.hp).toBe(rear ? 4 : 5);
  }
});
