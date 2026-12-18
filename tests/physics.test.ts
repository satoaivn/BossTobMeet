import { it, expect } from "vitest";
import {
  createInitialState,
  stepSimulation,
  respawnAtCheckpoint,
} from "../src/game/physics";
import { generateTrack } from "../src/game/track";
import { DEFAULT_SETTINGS as defaults } from "../src/types/game";
function setup() {
  const s = createInitialState(),
    t = generateTrack(),
    opt = { ...defaults };
  s.phase = "playing";
  const tick = (steer = 0, brake = 0) =>
    stepSimulation(s, t, { steer, brake }, opt, 1 / 60);
  return { s, t, opt, tick };
}
it("accelerates, steers and brakes", () => {
  const a = setup(),
    b = setup();
  a.opt.sensitivity = 150;
  for (let i = 0; i < 16; i++) {
    a.tick(1);
    b.tick(1);
  }
  expect([a.s.hp, b.s.hp]).toEqual([5, 5]);
  expect(a.s.offsetX).toBeGreaterThan(b.s.offsetX);
  expect(a.s.z).toBeGreaterThan(0);
  a.tick(0, 1);
  expect(a.s.speed).toBeLessThan(b.s.speed);
});
it("warns before a fast turn topples the chair", () => {
  const { s, tick } = setup();
  s.speed = 110;
  s.z = 213;
  s.wobble = 0.68;
  tick(1);
  expect(s.towWarning).toBe(true);
  expect(s.wobble).toBeGreaterThan(0.68);
});
it.each([
  [true, 5, 2, "playing", ""],
  [true, 2, 0, "lost", "nhiều va chạm"],
  [true, 3, 0, "lost", "nhiều va chạm"],
  [false, 5, 0, "lost", "ngã khỏi ghế"],
] as const)("fall assist %s hp %s", (assist, hp, left, phase, why) => {
  const { s, opt, tick } = setup();
  opt.assist = assist;
  s.hp = hp;
  s.wobble = 1;
  expect(tick().bossFell).toBe(true);
  expect([s.hp, s.phase, s.wobble]).toEqual([left, "falling", 0]);
  const z = s.z;
  for (let i = 0; i < 60; i++) tick();
  expect([s.z, s.phase, s.hp]).toEqual([z, "falling", left]);
  for (let i = 0; i < 65; i++) tick();
  expect(s.phase).toBe(phase);
  expect(s.loseReason).toContain(why);
});
it("protects against chained impacts", () => {
  const { s, t, tick } = setup();
  s.z = t.obstacles[0].z + s.gap - 0.1;
  s.speed = 65;
  t.obstacles[1] = { ...t.obstacles[0], z: t.obstacles[0].z + 0.5 };
  expect(tick().hit).toBe(true);
  expect(s.invulnTimer).toBeGreaterThan(0);
  for (let i = 0; i < 10; i++) tick();
  expect(s.hp).toBe(4);
});
it("does not deduct hearts when only the front employee hits an obstacle", () => {
  const { s, t, tick } = setup();
  const o = t.obstacles[0];
  // Front employee passes directly through the obstacle, while the Boss swings clear to the side.
  s.z = o.z - 0.1;
  s.speed = 65;
  s.offsetX = o.x;
  s.swing = 1.25;
  for (let i = 0; i < 12; i++) {
    const e = tick();
    expect(e.hit).toBeUndefined();
  }
  expect(s.hp).toBe(5);
});
it("calls a close pass", () => {
  const { s, t, tick } = setup();
  s.z = 50;
  s.speed = 65;
  s.offsetX = t.obstacles[0].radius + 0.65;
  let near = false;
  for (let i = 0; i < 24; i++) if (tick().nearMiss) near = true;
  expect([near, s.hp]).toEqual([true, 5]);
});
it.each([0, 500, 1000, 1500])("restores %d", (z) => {
  const { s, tick } = setup();
  if (z) {
    s.z = z - 0.1;
    s.speed = 60;
    expect(tick().elevatorReached).toBe(z / 500);
  }
  s.hp = 0;
  s.elapsed = 17;
  s.phase = "lost";
  s.z += 10;
  respawnAtCheckpoint(s);
  expect([s.z, s.elapsed, s.hp, s.phase]).toEqual([z, 19, 5, "playing"]);
});
it("finishes", () => {
  const { s, tick } = setup();
  s.z = 1999.9;
  s.speed = 80;
  expect(tick().finished).toBe(true);
  expect(s.phase).toBe("won");
});
it("launches the two chairs in sequence, then lands without clipping", () => {
  const { s, t, tick } = setup();
  expect(t.ramps.length).toBeGreaterThanOrEqual(8);
  s.z = t.ramps[0].z - 0.1;
  s.speed = 68;
  expect(tick().takeoff).toBe(true);
  expect(s.front.flying).toBe(true);
  expect(s.rear.flying).toBe(false);
  let peak = 0,
    landings = 0,
    unstable = false;
  for (let i = 0; i < 70; i++) {
    const e = tick();
    peak = Math.max(peak, s.rear.y);
    if (e.landing) landings++;
    if (s.rear.flying && s.wobble > 0.25) unstable = true;
    expect(s.rear.y).toBeGreaterThanOrEqual(0);
  }
  expect(peak).toBeGreaterThan(0.65);
  expect([landings, unstable, s.front.y, s.rear.y]).toEqual([1, true, 0, 0]);
});
it("can roll over a crest under braking without takeoff", () => {
  const { s, t, tick } = setup();
  s.z = t.ramps[0].z - 0.04;
  s.speed = 23;
  for (let i = 0; i < 40; i++) {
    tick(0, 0.45);
    expect(s.front.flying || s.rear.flying).toBe(false);
  }
});
it("holds the losing hit until the fall completes, then resets motion", () => {
  const { s, t, tick } = setup();
  s.z = t.obstacles[0].z + s.gap - 0.1;
  s.speed = 75;
  s.hp = 1;
  expect(tick().hit).toBe(true);
  expect(s.phase).toBe("falling");
  for (let i = 0; i < 125; i++) tick();
  expect(s.phase).toBe("lost");
  respawnAtCheckpoint(s);
  expect([s.fallTime, s.impact, s.rear.y, s.hp]).toEqual([0, 0, 0, 5]);
});
it("lands before a fatal mid-air wall impact can show the fall", () => {
  const { s, t, tick } = setup();
  s.z = t.ramps[0].z - 0.1;
  s.speed = 72;
  s.hp = 1;
  for (let i = 0; i < 15; i++) tick();
  expect(s.rear.flying).toBe(true);
  s.offsetX = 1.7;
  expect(tick().hit).toBe(true);
  for (let i = 0; i < 70 && s.phase === "playing"; i++) tick();
  expect([s.phase, s.front.flying, s.rear.flying, s.rear.y]).toEqual([
    "falling",
    false,
    false,
    0,
  ]);
});
it("hard steering during a jump can trigger a fall only after touchdown", () => {
  const { s, t, tick } = setup();
  s.z = t.ramps[0].z - 0.1;
  s.speed = 84;
  for (let i = 0; i < 100; i++) {
    const e = tick(i % 16 < 8 ? 1 : -1);
    if (e.bossFell) {
      expect(s.rear.flying).toBe(false);
      expect(s.hp).toBe(2);
      return;
    }
  }
  throw Error("expected an unstable landing");
});
it("clips the Boss with a stray punch when passing too close to brawling employees", () => {
  const { s, t, tick } = setup();
  const brawl = t.obstacles.find((o) => o.kind === "brawl")!;
  expect(brawl).toBeDefined();
  // Front chair passes just outside direct front collision, but rear Boss chair enters stray punch reach.
  s.z = brawl.z + 1.4;
  s.gap = 1.78;
  s.speed = 64;
  s.offsetX = brawl.x + (brawl.x > 0 ? -1 : 1) * (brawl.radius + 0.42);
  let hitBrawl = false;
  for (let i = 0; i < 40; i++) {
    const e = tick();
    if (e.brawlHit) {
      hitBrawl = true;
      break;
    }
  }
  expect(hitBrawl).toBe(true);
  expect(s.hp).toBe(4);
});
it("flags walkerHit when colliding with a moving hallway employee", () => {
  const { s, t, tick } = setup();
  const walker = t.obstacles.find((o) => o.kind === "walker")!;
  expect(walker).toBeDefined();
  s.z = walker.z - 0.6;
  s.speed = 64;
  s.offsetX = walker.x + Math.sin(s.elapsed * 1.45 + walker.z) * 0.48;
  let hitWalker = false;
  for (let i = 0; i < 30; i++) {
    const e = tick();
    if (e.walkerHit) {
      hitWalker = true;
      break;
    }
  }
  expect(hitWalker).toBe(true);
  expect(s.hp).toBe(4);
});
it("spills coffee onto the Boss when colliding with a coffee-carrying employee", () => {
  const { s, t, tick } = setup();
  const coffee = t.obstacles.find((o) => o.kind === "coffee")!;
  expect(coffee).toBeDefined();
  s.z = coffee.z - 0.6;
  s.speed = 64;
  s.offsetX = coffee.x + Math.sin(s.elapsed * 1.45 + coffee.z) * 0.48;
  let spilled = false;
  for (let i = 0; i < 30; i++) {
    const e = tick();
    if (e.coffeeHit) {
      spilled = true;
      break;
    }
  }
  expect(spilled).toBe(true);
  expect(s.hp).toBe(4);
  expect(s.coffeeTime).toBeGreaterThan(4);
});
it("flips the trash bin onto the Boss's head when colliding with a trash-carrying employee", () => {
  const { s, t, tick } = setup();
  const trash = t.obstacles.find((o) => o.kind === "trash")!;
  expect(trash).toBeDefined();
  s.z = trash.z - 0.6;
  s.speed = 64;
  s.offsetX = trash.x + Math.sin(s.elapsed * 1.45 + trash.z) * 0.48;
  let hitTrash = false;
  for (let i = 0; i < 30; i++) {
    const e = tick();
    if (e.trashHit) {
      hitTrash = true;
      break;
    }
  }
  expect(hitTrash).toBe(true);
  expect(s.hp).toBe(4);
  expect(s.trashTime).toBeGreaterThan(4);
});
it("causes a wet-floor slip (mopHit + extra wobble) when colliding with the cleaning lady", () => {
  const { s, t, tick } = setup();
  const mop = t.obstacles.find((o) => o.kind === "mop")!;
  expect(mop).toBeDefined();
  s.z = mop.z - 0.6;
  s.speed = 64;
  s.offsetX = mop.x;
  let slipped = false;
  for (let i = 0; i < 30; i++) {
    const e = tick();
    if (e.mopHit) {
      slipped = true;
      break;
    }
  }
  expect(slipped).toBe(true);
  expect(s.hp).toBe(4);
  expect(s.wobble).toBeGreaterThan(0.35);
});
it("recovers +1 heart when collecting a healing pickup and boosts speed at full HP", () => {
  const { s, t, tick } = setup();
  const item = t.pickups[0];
  expect(item).toBeDefined();
  s.hp = 3;
  s.z = item.z - 0.5;
  s.speed = 64;
  s.offsetX = item.x;
  let healed = false;
  for (let i = 0; i < 30; i++) {
    const e = tick();
    if (e.heal) {
      healed = true;
      expect(e.healFull).toBeUndefined();
      break;
    }
  }
  expect(healed).toBe(true);
  expect(s.hp).toBe(4);
  expect(s.collectedPickups).toContain(item.z);

  // Collecting another pickup at full HP grants speed morale boost without exceeding MAX_HEARTS
  const item2 = t.pickups[1];
  expect(item2).toBeDefined();
  s.hp = 5;
  s.z = item2.z - 0.5;
  s.speed = 64;
  s.offsetX = item2.x;
  let fullBonus = false;
  for (let i = 0; i < 30; i++) {
    const e = tick();
    if (e.heal && e.healFull) {
      fullBonus = true;
      break;
    }
  }
  expect(fullBonus).toBe(true);
  expect(s.hp).toBe(5);
  expect(s.speed).toBeGreaterThan(70);
});
