import * as T from "three";
import { groundHeight, type TrackData } from "../game/track";
import type { GameState } from "../types/game";
import { texture } from "./shapes";
import type { createPlayerRig } from "./people";

const segments = 32;
// The stitched edges twist with the cloth instead of rotating as one rigid link.
export class Webbing {
  private points = new T.BufferAttribute(
    new Float32Array((segments + 1) * 6),
    3,
  );
  private a = new T.Vector3();
  private b = new T.Vector3();
  private normal = new T.Vector3();
  private mid = new T.Vector3();
  readonly mesh: T.Mesh;
  constructor(private track: TrackData) {
    const geo = new T.BufferGeometry();
    const indices: number[] = [],
      uv: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const k = i * 2;
      if (i) indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
      uv.push(0, (i / segments) * 5, 1, (i / segments) * 5);
    }
    geo.setIndex(indices);
    geo.setAttribute("position", this.points);
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    const map = texture(128, (c) => {
      c.fillStyle = "#f58816";
      c.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 128; i += 4) {
        c.fillStyle = "#7b341541";
        c.fillRect(0, i, 128, 2);
        c.fillRect(i, 0, 1, 128);
      }
      for (const x of [0, 110]) {
        c.fillStyle = "#512810";
        c.fillRect(x, 0, 18, 128);
        c.fillStyle = "#ffe19d";
        for (let j = 0; j < 128; j += 16) c.fillRect(x + 6, j, 5, 10);
      }
    });
    this.mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ map, roughness: 0.94, side: T.DoubleSide }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
  }
  sync(rig: ReturnType<typeof createPlayerRig>, s: GameState, time: number) {
    const { a, b, normal, mid, points } = this;
    rig.driver.seat.localToWorld(a.set(0, 0.284, 0.025));
    rig.boss.seat.localToWorld(b.set(0, 0.284, -0.025));
    normal.set(b.z - a.z, 0, a.x - b.x).normalize();
    const slack = 1 - s.tension;
    const sag = 0.052 + 0.194 * slack;
    const sway =
      (0.018 + 0.21 * slack) *
        Math.sin(time * 5 + s.swing * 2) *
        Math.min(s.speed / 22, 1) +
      s.swing * 0.12;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments,
        curve = 4 * u * (1 - u);
      mid.lerpVectors(a, b, u).addScaledVector(normal, curve * sway);
      mid.y = Math.max(
        groundHeight(this.track, -mid.z) + 0.045,
        mid.y - sag * curve,
      );
      const twist = 0.51 + 0.42 * Math.sin(u * 8 + time * 4) * curve;
      const w = 0.046 * Math.cos(twist),
        h = 0.046 * Math.sin(twist);
      for (const sign of [-1, 1])
        points.setXYZ(
          i * 2 + (sign + 1) / 2,
          mid.x + sign * w * normal.x,
          mid.y + sign * h,
          mid.z + sign * w * normal.z,
        );
    }
    points.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
