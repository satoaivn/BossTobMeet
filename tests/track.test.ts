import { it, expect } from "vitest";
import {
  generateTrack,
  getFloorForDistance,
  getTrackPoint,
} from "../src/game/track";
const t = generateTrack(42);
it("repeats a safe route", () => {
  expect(generateTrack(42)).toEqual(t);
  expect(t.gates.map((g) => [g.z, g.floorIndex])).toEqual([
    [500, 1],
    [1000, 2],
    [1500, 3],
  ]);
  expect(getFloorForDistance(0).index).toBe(0);
  expect(getFloorForDistance(1600).index).toBe(3);
  for (let z = 0; z <= 2000; z++) {
    const p = getTrackPoint(t, z);
    expect(
      Number.isFinite(p.x + p.curvature) &&
        p.halfWidth > 0 &&
        p.floorIndex >= 0 &&
        p.floorIndex <= 3,
    ).toBe(true);
  }
  expect(t.obstacles.length).toBeGreaterThan(30);
  expect(t.obstacles.some((o) => o.kind === "brawl")).toBe(true);
  expect(t.obstacles.some((o) => o.kind === "walker" && o.moving)).toBe(true);
  expect(t.obstacles.some((o) => o.kind === "coffee" && o.moving)).toBe(true);
  expect(t.obstacles.some((o) => o.kind === "trash" && o.moving)).toBe(true);
  // Ensure Floor 1 features all special office encounters early on
  const floor1 = t.obstacles.filter((o) => o.z < 500);
  for (const kind of ["trash", "mop", "brawl", "coffee", "walker"] as const)
    expect(floor1.some((o) => o.kind === kind)).toBe(true);
  expect(t.pickups.length).toBeGreaterThanOrEqual(4);
  for (const { z } of t.obstacles)
    expect(
      z > 40 && z < 1960 && t.gates.every((g) => Math.abs(g.z - z) > 25),
    ).toBe(true);
  for (const b of t.pads)
    expect(Math.abs(b.x)).toBeLessThanOrEqual(
      getTrackPoint(t, b.z).halfWidth - 1,
    );
});
it("keeps a chair-wide escape route inside a compact office aisle", () => {
  for (let i = 0; i < 4; i++) {
    const width = getTrackPoint(t, i * 500).halfWidth * 2;
    expect(width).toBeGreaterThanOrEqual(3.2);
    expect(width).toBeLessThanOrEqual(3.8);
  }
  for (const o of t.obstacles) {
    const w = getTrackPoint(t, o.z).halfWidth;
    expect(Math.abs(o.x) + (o.moving ? 0.48 : 0) + o.radius).toBeLessThan(w);
    expect(w + Math.abs(o.x) - o.radius).toBeGreaterThan(0.92);
  }
});
