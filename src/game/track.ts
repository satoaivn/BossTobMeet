import {
  FLOORS,
  FLOOR_LENGTH as L,
  TOTAL_DISTANCE as D,
  type ObstacleData,
  type BoostPadData,
  type PickupData,
  type PickupKind,
  type ElevatorGate,
  type ObstacleKind,
} from "../types/game";
export interface Ramp {
  z: number;
  height: number;
}
export interface Exchange {
  z: number;
  reach: number;
  offset: number;
  kind: "parcel" | "file" | "ball";
}
export function throwPose(a: Exchange, time: number) {
  const clock = time + a.offset;
  const pass = Math.floor(clock),
    phase = clock - pass;
  const direction = pass % 2 === 0 ? 1 : -1;
  const u = Math.min(1, Math.max(0, (phase - 0.19) / 0.62));
  return {
    x: direction * a.reach * (2 * u - 1),
    y: 1.07 + 1.49 * u * (1 - u),
    u,
    direction,
    phase,
  };
}
export interface TrackData {
  throws: Exchange[];
  ramps: Ramp[];
  obstacles: ObstacleData[];
  pads: BoostPadData[];
  pickups: PickupData[];
  gates: ElevatorGate[];
}
export const getFloorForDistance = (z: number) =>
  FLOORS[Math.max(0, Math.min(3, Math.floor(z / L)))];
function center(z: number) {
  const f = getFloorForDistance(z).index,
    u = z - L * f;
  if (u < 0 || u > L - 30) return 0;
  const a = (Math.PI * u) / (L - 30);
  return (
    Math.sin(a) ** 2 *
    (6 * Math.sin((6 + f * 2) * a) + 2 * Math.sin((12 + 2 * f) * a))
  );
}
export function getTrackPoint(_track: TrackData, z: number) {
  const x = center(z),
    floorIndex = getFloorForDistance(z).index;
  return {
    x,
    curvature: center(z + 1) + center(z - 1) - 2 * x,
    halfWidth: 1.9 - floorIndex * 0.08,
    floorIndex,
  };
}
export const RISE = 6,
  DESCENT = 5;
export function groundHeight(t: TrackData, z: number) {
  for (const r of t.ramps) {
    const d = z - r.z;
    if (d >= -RISE && d <= DESCENT)
      return r.height * (1 + d / (d < 0 ? RISE : -DESCENT)) ** 2;
  }
  return 0;
}
export function obstacleX(o: ObstacleData, time: number) {
  return o.x + (o.moving ? Math.sin(time * 1.45 + o.z) * 0.48 : 0);
}
export function generateTrack(seed = 42) {
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const t: TrackData = {
    gates: [1, 2, 3].map((floorIndex) => ({ floorIndex, z: floorIndex * L })),
    ramps: FLOORS.flatMap(({ index }) =>
      (index < 2 ? [76, 304] : [76, 219, 385]).map((z, i) => ({
        z: index * L + z,
        height: 0.52 + 0.04 * index + 0.025 * i,
      })),
    ),
    throws: [],
    pads: [],
    pickups: [],
    obstacles: [],
  };
  // Leave the entire flight path clear, even at the boost speed cap.
  const clear = ({ z }: { z: number }) =>
    t.ramps.every((r) => z < r.z - RISE - 3 || z > r.z + 35);
  const kinds: ObstacleKind[] = [
    "desk",
    "boxes",
    "plant",
    "printer",
    "cabinet",
    "chair",
    "cart",
  ];
  const specials: ObstacleKind[] = [
    "trash",
    "mop",
    "brawl",
    "coffee",
    "walker",
  ];
  for (const { index: f } of FLOORS) {
    let placed = 0;
    let specialIdx = 0;
    for (
      let z = f * L + 52, i = 0;
      z < (f + 1) * L - 30 && z < D - 40;
      z += 40 - f * 5 + random() * 5, i++
    ) {
      if (!clear({ z })) continue;
      // Guarantee all featured office encounters (trash, mop, brawl, coffee, walker) appear on every floor.
      const isSpecial = placed % 3 !== 0;
      const kind = isSpecial
        ? specials[(specialIdx++ + f) % specials.length]
        : kinds[Math.floor(random() * (f ? 7 : 6))];
      const isPerson =
        kind === "walker" || kind === "coffee" || kind === "trash";
      const moving =
        isPerson || (f > 0 && (kind === "chair" || kind === "cart"));
      const x =
        kind === "brawl" || kind === "mop"
          ? (random() < 0.5 ? -1 : 1) * 0.88
          : isPerson
            ? (random() < 0.5 ? -1 : 1) * 0.62
            : placed % 3 === 0
              ? 0
              : (random() < 0.5 ? -1 : 1) * (moving ? 0.66 : 0.94);
      t.obstacles.push({
        kind,
        x,
        z,
        moving,
        radius:
          kind === "desk"
            ? 0.61
            : kind === "brawl"
              ? 0.46
              : kind === "mop"
                ? 0.44
                : isPerson
                  ? 0.34
                  : kind === "plant"
                    ? 0.26
                    : 0.36,
      });
      if (placed % 4 === 1 && clear({ z: z + 13 }))
        t.pads.push({ x: -x * 0.65, z: z + 13 });
      placed++;
    }
  }
  // Place 3 office healing pickups (+1 heart) per floor in safe, reachable spots.
  const pickupKinds: PickupKind[] = ["espresso", "contract", "milktea"];
  for (const { index: f } of FLOORS) {
    for (const [slotIdx, offset] of [128, 268, 412].entries()) {
      const z = f * L + offset;
      if (
        !clear({ z }) ||
        t.obstacles.some((o) => Math.abs(o.z - z) < 7) ||
        t.pads.some((b) => Math.abs(b.z - z) < 6)
      )
        continue;
      const side = (f + slotIdx) % 2 === 0 ? 1 : -1;
      t.pickups.push({
        z,
        x: side * 0.72,
        kind: pickupKinds[(f + slotIdx) % pickupKinds.length],
      });
    }
  }
  // Reserve two open desk bays per floor with a clear approach to each throw.
  for (const floor of FLOORS) {
    for (const target of [154, 352]) {
      const base = floor.index * L + target;
      const candidates = Array.from(
        { length: 81 },
        (_, i) => base + i - 40,
      ).filter(
        (z) =>
          (z % 12 === 6 || z % 12 === 8) &&
          t.ramps.every((r) => z < r.z - 24 || z > r.z + 44) &&
          t.obstacles.every((o) => Math.abs(o.z - z) > 9) &&
          t.pads.every((b) => Math.abs(b.z - z) > 5),
      );
      const z = candidates.sort(
        (a, b) => Math.abs(a - base) - Math.abs(b - base),
      )[0];
      if (z === undefined) continue;
      const i = t.throws.length;
      t.throws.push({
        z,
        reach: getTrackPoint(t, z).halfWidth + 0.21,
        offset: i * 0.375,
        kind: (["parcel", "file", "ball"] as const)[i % 3],
      });
    }
  }
  return t;
}
