import {
  MAX_HEARTS,
  TOTAL_DISTANCE,
  formatBossName,
  type GameState,
  type GameSettings,
  type InputState,
  type StepEvents,
  type WheelMotion,
} from "../types/game";
import {
  groundHeight,
  throwPose,
  RISE,
  getTrackPoint,
  obstacleX,
  type TrackData,
} from "./track";
export const TOW_LENGTH = 2.24;
const MIN_GAP = 1.18;
// Solve the rear chair in lane coordinates. Slack fabric cannot push it forward.
function tow(s: GameState, dt: number, turn: number) {
  const previous = s.gap;
  const speed = s.speed / 3.6;
  s.rearSpeed = Math.max(0, s.rearSpeed - dt * (0.65 + s.rearSpeed * 0.12));
  s.gap += (speed - s.rearSpeed) * dt;
  s.swing += (s.rearVx - s.vx) * dt;
  const lateralLimit = Math.sqrt(TOW_LENGTH ** 2 - MIN_GAP ** 2);
  s.swing = Math.max(-lateralLimit, Math.min(lateralLimit, s.swing));
  const limit = Math.sqrt(TOW_LENGTH ** 2 - s.swing ** 2);
  const taut = Math.max(0, Math.min(1, (s.gap - limit + 0.115) / 0.115));
  if (s.gap > limit) {
    s.gap = limit;
    s.rearSpeed = Math.max(s.rearSpeed, speed + (previous - limit) / dt);
  } else if (s.gap < MIN_GAP) {
    s.gap = MIN_GAP;
    s.rearSpeed = speed;
  }
  s.tension = taut;
  const force = -s.swing * 64 * taut;
  s.rearVx += (force - s.rearVx * (4.3 + 6.4 * taut) - turn * 0.24) * dt;
  return previous;
}
export const FALL_DURATION = 1.85,
  FALL_IMPACT = 0.88;
const wheel = (): WheelMotion => ({
  y: 0,
  vy: 0,
  flying: false,
  compression: 0,
});
function roll(
  w: WheelMotion,
  t: TrackData,
  prev: number,
  z: number,
  speed: number,
  dt: number,
) {
  w.compression = Math.max(0, w.compression - dt);
  const ground = groundHeight(t, z);
  if (!w.flying) {
    w.y = ground;
    const lip = t.ramps.find((r) => prev < r.z && r.z <= z);
    if (!lip || speed < 34) return 0;
    w.flying = true;
    w.y = lip.height;
    w.vy = Math.min(3.55, ((speed / 3.6) * 2 * lip.height) / RISE);
    dt = ((z - lip.z) * 3.6) / speed;
  }
  w.y += w.vy * dt - 4.905 * dt * dt;
  w.vy -= 9.81 * dt;
  if (w.y <= ground && w.vy < 0) {
    const strength = -w.vy;
    w.y = ground;
    w.flying = false;
    w.vy = 0;
    w.compression = 0.34;
    return strength;
  }
  return 0;
}
function startFall(
  s: GameState,
  kind: GameState["fallKind"],
  bossLabel = "Sếp",
) {
  s.fallKind = kind;
  s.rearSpeed = s.rearVx = 0;
  s.phase = "falling";
  s.fallTime = 0;
  s.rear.compression = s.front.compression = 0;
  s.fallSide = s.offsetX + s.swing > 0 ? -1 : 1;
  s.speed = s.vx = s.wobble = s.boost = 0;
  s.towWarning = false;
  if (!s.hp) s.loseReason ||= `${bossLabel} đã hết sức sau nhiều va chạm.`;
}
export function createInitialState(): GameState {
  return {
    phase: "menu",
    front: wheel(),
    rear: wheel(),
    impact: 0,
    impactSide: 1,
    fallTime: 0,
    fallSide: 1,
    elapsed: 0,
    z: 0,
    speed: 0,
    offsetX: 0,
    vx: 0,
    swing: 0,
    gap: 1.78,
    rearSpeed: 0,
    rearVx: 0,
    tension: 0,
    fallKind: "side",
    lastThrow: -1,
    throwTime: -1,
    wobble: 0,
    towWarning: false,
    hp: MAX_HEARTS,
    invulnTimer: 0,
    checkpointZ: 0,
    boost: 0,
    coffeeTime: 0,
    trashTime: 0,
    collectedPickups: [],
    loseReason: "",
    lastHit: -1,
  };
}
export function respawnAtCheckpoint(s: GameState) {
  Object.assign(s, createInitialState(), {
    phase: "playing",
    elapsed: s.elapsed + 2,
    z: s.checkpointZ,
    checkpointZ: s.checkpointZ,
  });
}
export function stepSimulation(
  s: GameState,
  t: TrackData,
  input: InputState,
  opt: GameSettings,
  dt: number,
) {
  const e: StepEvents = {};
  if (s.phase === "falling") {
    const old = s.fallTime;
    s.fallTime = Math.min(FALL_DURATION, old + dt);
    s.impact = Math.max(0, s.impact - dt);
    if (old < FALL_IMPACT && s.fallTime >= FALL_IMPACT) e.fallImpact = true;
    if (s.fallTime >= FALL_DURATION) {
      e.fallEnded = true;
      if (s.hp === 0) s.phase = "lost";
      else {
        s.phase = "playing";
        s.fallTime = 0;
        s.swing = 0;
        s.invulnTimer = 1.6;
      }
    }
    return e;
  }
  if (s.phase !== "playing" || dt <= 0) return e;
  s.impact = Math.max(0, s.impact - dt);
  const prev = s.z,
    p = getTrackPoint(t, prev);
  s.elapsed += dt;
  s.invulnTimer = Math.max(0, s.invulnTimer - dt);
  s.boost = Math.max(0, s.boost - dt);
  s.coffeeTime = Math.max(0, s.coffeeTime - dt);
  s.trashTime = Math.max(0, s.trashTime - dt);
  const airborne = s.front.flying || s.rear.flying;
  const cruise = 64 + p.floorIndex * 8 + (s.boost ? 32 : 0);
  s.speed = Math.max(
    0,
    s.speed +
      dt * (airborne ? -1.2 : (cruise - s.speed) * 0.85 - input.brake * 91),
  );
  s.z = Math.min(TOTAL_DISTANCE, prev + (dt * s.speed) / 3.6);
  const steer = (input.steer * opt.sensitivity) / 100;
  const turn = p.curvature * (s.speed / 3.6) ** 2;
  s.vx +=
    (steer * 3.85 - turn * 0.037 - s.vx) *
    Math.min(1, dt * (airborne ? 1.6 : 13));
  s.offsetX += s.vx * dt;
  const oldGap = tow(s, dt, turn);
  const rearPrev = prev - oldGap,
    rearZ = s.z - s.gap;
  const wasFlying = s.front.flying,
    rearFlying = s.rear.flying;
  roll(s.front, t, prev, s.z, s.speed, dt);
  const landing = roll(
    s.rear,
    t,
    rearPrev,
    rearZ,
    Math.max(0, ((rearZ - rearPrev) * 3.6) / dt),
    dt,
  );
  if (!wasFlying && s.front.flying) e.takeoff = true;
  if (!rearFlying && s.rear.flying) s.wobble += 0.17 + s.rear.vy * 0.075;
  if (landing) {
    e.landing = landing;
    s.wobble += landing * (0.031 + Math.abs(s.vx) * 0.014);
  }
  const crossed = (z: number) => prev < z && s.z >= z;

  const risk =
    Math.abs(s.swing) * s.tension * 0.28 +
    (Math.abs(steer) * 0.85 + Math.abs(turn) * 0.075) * (s.speed / 80) ** 2;
  if (s.wobble < 1)
    s.wobble = Math.max(
      0,
      s.wobble +
        dt *
          (s.rear.flying
            ? risk * 0.15 + 0.09 + Math.abs(steer) * 0.48
            : risk - 0.55 - input.brake),
    );
  const bossLabel = formatBossName(opt);
  if (!s.hp) {
    if (!s.front.flying && !s.rear.flying) {
      startFall(s, s.fallKind, bossLabel);
      e.bossFell = true;
    }
    return e;
  }
  if (s.wobble >= 1 && !s.rear.flying && !s.front.flying) {
    e.bossFell = true;
    s.hp = opt.assist ? Math.max(0, s.hp - 3) : 0;
    startFall(
      s,
      s.rear.compression > 0 || s.boost > 0
        ? "back"
        : input.brake > 0.45 || s.gap < 1.4
          ? "front"
          : "side",
      bossLabel,
    );
    if (!opt.assist) s.loseReason = `${bossLabel} đã ngã khỏi ghế.`;
  }
  if (e.bossFell) return e;
  if (!s.towWarning && s.wobble >= 0.6) e.warning = true;
  s.towWarning = s.wobble >= 0.6;
  function hit(direction: number, kind: GameState["fallKind"] = "side") {
    if (s.invulnTimer > 0) return;
    s.hp--;
    s.fallKind = kind;
    s.impact = 0.48;
    s.impactSide = Math.sign(direction) || 1;
    s.wobble = Math.max(s.wobble, Math.min(0.96, s.wobble + 0.24));
    s.speed *= 0.57;
    s.invulnTimer = 1.25;
    e.hit = true;
  }
  const edge = p.halfWidth - 0.33;
  const rearX = s.offsetX + s.swing;
  // Only the Boss (rear chair) hitting the wall costs a heart; front employee just bounces off.
  if (Math.abs(rearX) > edge) hit(-rearX);
  if (Math.abs(s.offsetX) > edge || Math.abs(rearX) > edge) {
    if (Math.abs(s.offsetX) > edge) {
      s.offsetX = Math.sign(s.offsetX) * (edge - 0.09);
      s.vx = -Math.sign(s.offsetX) * 1.2;
    }
    if (Math.abs(rearX) > edge) s.rearVx = -Math.sign(rearX) * 1.35;
    s.swing = Math.max(-edge, Math.min(edge, rearX)) - s.offsetX;
  }
  for (const o of t.obstacles) {
    if (o.z < rearPrev - 1 || o.z > s.z + 0.52) continue;
    const x = obstacleX(o, s.elapsed);
    // Fighting employees throw wild punches that also clip the Boss when passing too close.
    const bossExtraReach = o.kind === "brawl" ? 0.19 : 0;
    const rear =
      Math.abs(s.offsetX + s.swing - x) - o.radius - 0.33 - bossExtraReach;
    const rearHit = rear <= 0 && rearZ >= o.z - 0.52 && rearPrev <= o.z + 0.52;
    if (rearHit) {
      if (s.lastHit !== o.z) {
        const hitBefore = e.hit;
        hit(
          s.offsetX + s.swing - x,
          o.kind === "brawl" ? "side" : "back",
        );
        if (!hitBefore && e.hit) {
          if (o.kind === "brawl") e.brawlHit = true;
          else if (o.kind === "coffee") {
            e.coffeeHit = true;
            s.coffeeTime = 5.5;
          } else if (o.kind === "trash") {
            e.trashHit = true;
            s.trashTime = 5.5;
          } else if (o.kind === "mop") {
            e.mopHit = true;
            s.wobble = Math.min(0.95, s.wobble + 0.18);
            s.vx += (Math.sign(s.offsetX - x) || 1) * 1.4;
          } else if (o.kind === "walker") e.walkerHit = true;
        }
      }
      s.lastHit = o.z;
    } else if (
      rearPrev < o.z + 0.52 &&
      rearZ >= o.z + 0.52 &&
      s.lastHit !== o.z &&
      rear > 0 &&
      rear < 0.38
    )
      e.nearMiss = true;
  }
  for (const a of t.throws) {
    if (crossed(a.z - 24)) e.throwWarning = true;
    if (
      s.lastThrow === a.z ||
      s.z < a.z - 0.36 ||
      rearZ > a.z + 0.36 ||
      s.invulnTimer > 0
    )
      continue;
    const { x, y, u } = throwPose(a, s.elapsed);
    // Only the Boss (rear chair) getting hit by a thrown office item loses a heart.
    const behind =
      Math.abs(rearZ - a.z) < 0.36 && Math.abs(s.offsetX + s.swing - x) < 0.4;
    if (u > 0 && u < 1 && y < 1.55 && behind) {
      hit(s.offsetX + s.swing - x, "back");
      s.lastThrow = a.z;
      s.throwTime = s.elapsed;
      e.thrownHit = true;
    }
  }
  if (s.hp <= 0) {
    if (!s.front.flying && !s.rear.flying) startFall(s, s.fallKind, bossLabel);
    return e;
  }
  for (const pad of t.pads)
    if (crossed(pad.z) && Math.abs(s.offsetX - pad.x) < 0.65) {
      s.boost = 1.65;
      s.speed = Math.min(125, s.speed + 30);
      e.boost = true;
    }
  for (const item of t.pickups) {
    if (s.collectedPickups.includes(item.z)) continue;
    const hitFront =
      crossed(item.z) && Math.abs(s.offsetX - item.x) < 0.72;
    const hitRear =
      rearPrev < item.z &&
      rearZ >= item.z &&
      Math.abs(s.offsetX + s.swing - item.x) < 0.74;
    if (hitFront || hitRear) {
      s.collectedPickups.push(item.z);
      e.heal = item.kind;
      if (s.hp < MAX_HEARTS) {
        s.hp = Math.min(MAX_HEARTS, s.hp + 1);
        s.wobble = Math.max(0, s.wobble - 0.22);
      } else {
        e.healFull = true;
        s.speed = Math.min(125, s.speed + 12);
        s.wobble = Math.max(0, s.wobble - 0.15);
      }
    }
  }
  for (const gate of t.gates)
    if (crossed(gate.z)) {
      s.checkpointZ = gate.z;
      e.elevatorReached = gate.floorIndex;
    }
  if (crossed(TOTAL_DISTANCE - 80)) e.nearFinish = true;
  if (s.z >= TOTAL_DISTANCE) {
    e.finished = true;
    s.phase = "won";
  }
  return e;
}
