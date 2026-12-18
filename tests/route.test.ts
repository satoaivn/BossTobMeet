import { it, expect } from "vitest";
import { generateTrack } from "../src/game/track";
import { stepSimulation, createInitialState } from "../src/game/physics";
import { DEFAULT_SETTINGS } from "../src/types/game";
it("can complete the full route with steering and braking alone", () => {
  const s = createInitialState(),
    track = generateTrack(),
    gates: number[] = [];
  s.phase = "playing";
  let landings = 0;
  for (let i = 0; i < 240 * 120 && s.phase === "playing"; i++) {
    const o = track.obstacles.find((o) => o.z > s.z - 3.5);
    const target = o && o.z - s.z < 22 ? (o.x > 0 ? -1.17 : 1.17) : 0;
    const steer = Math.max(
      -1,
      Math.min(1, (target - s.offsetX - 0.09 * s.vx) * 1.65),
    );
    const brake = s.speed > 65 ? 0.85 : 0;
    const e = stepSimulation(
      s,
      track,
      { steer, brake },
      DEFAULT_SETTINGS,
      1 / 120,
    );
    if (e.landing) landings++;
    if (e.elevatorReached) gates.push(e.elevatorReached);
  }
  expect(gates).toEqual([1, 2, 3]);
  expect(s.phase).toBe("won");
  expect(s.hp).toBeGreaterThan(0);
  expect(landings).toBe(track.ramps.length);
});
