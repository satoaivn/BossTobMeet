export const TOTAL_DISTANCE = 2000,
  FLOOR_LENGTH = 500,
  MAX_HEARTS = 5;
export interface FloorConfig {
  index: number;
  name: string;
  floor: number;
  accent: number;
}
export const FLOORS: FloorConfig[] = [
  {
    index: 0,
    name: "Tiếp tân & Hành chính",
    floor: 0xd6cfc1,
    accent: 0x216d70,
  },
  {
    index: 1,
    name: "Kinh doanh & Marketing",
    floor: 0xddb68c,
    accent: 0xab503a,
  },
  { index: 2, name: "Kỹ thuật & Vận hành", floor: 0x96a6ad, accent: 0x304963 },
  { index: 3, name: "Ban giám đốc", floor: 0x596574, accent: 0xc28740 },
];
export type BossGender = "male" | "female";
export const DEFAULT_SETTINGS = {
  quality: 2,
  sensitivity: 100,
  assist: true,
  dialogue: true,
  sfx: true,
  music: true,
  volume: 30,
  bossName: "",
  bossGender: "male" as BossGender,
  bossConfigured: false,
};
export type GameSettings = typeof DEFAULT_SETTINGS;
export function formatBossName(
  opt: Pick<GameSettings, "bossName">,
): string {
  const clean = opt.bossName.trim();
  if (!clean) return "Sếp";
  return /^sếp\b/i.test(clean) ? clean : `Sếp ${clean}`;
}
export type ObstacleKind =
  | "desk"
  | "chair"
  | "boxes"
  | "plant"
  | "printer"
  | "cabinet"
  | "cart"
  | "brawl"
  | "walker"
  | "coffee"
  | "trash"
  | "mop";
export interface BoostPadData {
  z: number;
  x: number;
}
export type PickupKind = "espresso" | "contract" | "milktea";
export interface PickupData extends BoostPadData {
  kind: PickupKind;
}
export interface ObstacleData extends BoostPadData {
  kind: ObstacleKind;
  radius: number;
  moving: boolean;
}
export interface ElevatorGate {
  z: number;
  floorIndex: number;
}
export interface InputState {
  steer: number;
  brake: number;
}
export type GamePhase =
  "menu" | "countdown" | "playing" | "paused" | "falling" | "lost" | "won";
export interface WheelMotion {
  y: number;
  vy: number;
  flying: boolean;
  compression: number;
}
export interface GameState {
  front: WheelMotion;
  rear: WheelMotion;
  impact: number;
  impactSide: number;
  fallTime: number;
  fallSide: number;
  phase: GamePhase;
  elapsed: number;
  z: number;
  speed: number;
  offsetX: number;
  vx: number;
  swing: number;
  gap: number;
  rearSpeed: number;
  rearVx: number;
  tension: number;
  fallKind: "front" | "back" | "side";
  lastThrow: number;
  throwTime: number;
  wobble: number;
  towWarning: boolean;
  hp: number;
  invulnTimer: number;
  checkpointZ: number;
  boost: number;
  coffeeTime: number;
  trashTime: number;
  collectedPickups: number[];
  loseReason: string;
  lastHit: number;
}
export interface StepEvents {
  takeoff?: boolean;
  landing?: number;
  fallImpact?: boolean;
  fallEnded?: boolean;
  hit?: boolean;
  thrownHit?: boolean;
  brawlHit?: boolean;
  walkerHit?: boolean;
  coffeeHit?: boolean;
  trashHit?: boolean;
  mopHit?: boolean;
  throwWarning?: boolean;
  bossFell?: boolean;
  nearMiss?: boolean;
  elevatorReached?: number;
  finished?: boolean;
  boost?: boolean;
  heal?: PickupKind;
  healFull?: boolean;
  warning?: boolean;
  nearFinish?: boolean;
}
