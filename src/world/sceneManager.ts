import * as T from "three";
import {
  FLOORS,
  TOTAL_DISTANCE,
  type BossGender,
  type GameState,
} from "../types/game";
import { getTrackPoint, obstacleX, type TrackData } from "../game/track";
import { Webbing } from "./webbing";
import { createExchange } from "./exchange";
import { createBrawl } from "./brawl";
import { createWalker } from "./walker";
import { createMopCleaner } from "./mop";
import { createPickup } from "./pickup";
import {
  christmasTree,
  createTreeDecorator,
  garlandArch,
  santaHat,
} from "./festive";
import {
  plant,
  officeBay,
  createWorkstationRow,
  createObstacleMesh,
  createElevatorGateMesh,
  createMeetingRoomGateMesh,
  createBoostPadMesh,
  sign,
} from "./models";

import { rider, createPlayerRig } from "./people";
import { box, shape, wood, distantGeometry } from "./shapes";
import { Motion } from "./motion";
import { architecture, addFloor, rampMarkings } from "./architecture";
export class SceneManager {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(55, 1, 0.08, 140);
  private rig = createPlayerRig();
  private bossGender: BossGender = "male";
  private motion: Motion;
  private webbing: Webbing;
  private quality = -1;
  private sun = new T.DirectionalLight(0xffebcf, 2.35);

  private batches = new Map<T.BufferGeometry, T.InstancedMesh>();
  private objects: {
    root: T.Group;
    z: number;
    animate?: (time: number, s: GameState) => void;
    density: number;
    sign?: T.Mesh;
    worldX: number;
  }[] = [];
  private clock = 0;
  private point = (z: number) => getTrackPoint(this.track, z);
  constructor(
    private canvas: HTMLCanvasElement,
    private track: TrackData,
    quality: number,
  ) {
    this.motion = new Motion(track);
    this.webbing = new Webbing(track);
    this.scene.add(this.webbing.mesh);
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    this.scene.background = new T.Color(0xd2e8f8);
    this.scene.fog = new T.Fog(0xe0eaf2, 10, 57);
    this.scene.add(
      new T.HemisphereLight(0xfffbf3, 0xd1d6e6, 1.75),
      this.sun,
      this.sun.target,
    );
    this.sun.castShadow = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.sun.shadow.radius = 3;
    const fill = new T.DirectionalLight(0xc9e5ff, 0.97);
    fill.position.set(6, 4, -3);
    this.scene.add(fill);
    Object.assign(this.sun.shadow.camera, {
      left: -14,
      right: 14,
      top: 14,
      bottom: -14,
      near: 0.1,
      far: 70,
    });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.mapSize.set(1536, 1536);
    this.sun.shadow.normalBias = 0.009;
    this.setQuality(quality);
    this.build();
  }
  private put(
    root: T.Group,
    z: number,
    x = 0,
    density = 0,
    animate?: (time: number, s: GameState) => void,
  ) {
    const worldX = this.point(z).x + x;
    root.position.set(worldX, 0, -z);
    let sign: T.Mesh | undefined;
    for (const m of [...root.children]) {
      if (m instanceof T.Mesh && m.material.map) {
        sign = m;
        this.scene.attach(m);
      }
    }
    this.objects.push({ root, z, density, animate, sign, worldX });
  }
  private build() {
    addFloor(this.scene, this.track);
    rampMarkings(this.scene, this.track);
    const workers = [0x527584, 0xc84b44, 0xcaa191, 0x2e7d5b].map((c, i) => {
      const w = rider(
        false,
        c,
        i % 2 ? 0xba805c : 0xedb087,
        i % 2 ? 0x412a20 : 0x211b1c,
        false,
      );
      // Half of the seated coworkers wear festive Santa hats!
      if (i % 2 === 1) santaHat(w.head);
      return w;
    });
    const desks = FLOORS.map((f) => createWorkstationRow(f.accent));
    const shrub = plant();
    const xmasTree = christmasTree();
    const decorators = [-1, 1].map((side) => createTreeDecorator(side));
    const garlands = FLOORS.map((_, idx) =>
      garlandArch(1.9 - idx * 0.08),
    );
    const bays = FLOORS.map((f) => officeBay(f.index, f.accent));
    for (const m of [
      ...desks,
      ...bays,
      shrub,
      xmasTree,
      ...garlands,
      ...workers.map((w) => w.root),
    ])
      m.userData.scenery = true;
    for (const w of workers) w.root.userData.actor = true;
    for (const d of decorators) d.root.userData.actor = true;
    for (let z = -36; z <= TOTAL_DISTANCE + 36; z += 4)
      this.put(architecture(this.track, z), z);
    // Overhead twinkling Christmas garlands spaced along each office floor.
    for (let z = 18; z < TOTAL_DISTANCE - 20; z += 24) {
      if (Math.min(z % 500, 500 - (z % 500)) < 10) continue;
      const p = this.point(z);
      this.put(garlands[p.floorIndex], z);
    }
    for (let z = -32; z < TOTAL_DISTANCE; z += 2) {
      if (z > 0 && Math.min(z % 500, 500 - (z % 500)) < 2) continue;
      const exchange = this.track.throws.find((a) => a.z === z);
      if (exchange) {
        const { root, animate } = createExchange(exchange);
        this.put(root, z, 0, 0, (_, s) => animate(s));
        continue;
      }
      const p = this.point(z);
      const slope = (this.point(z + 1).x - this.point(z - 1).x) / 2;
      for (const side of [-1, 1]) {
        const w = side * p.halfWidth;
        const slot = (z + 1032 + (side === 1 ? 0 : 12)) % 24;
        if (slot < 4 && (z < 4 || (z % 500 > 4 && z % 500 < 495))) {
          if (slot === 0) {
            const bay = bays[p.floorIndex];
            const center = z + 1;
            const yaw = -Math.atan(
              (this.point(center + 2).x - this.point(center - 2).x) / 4,
            );
            this.put(bay, center, w + side * 0.21, 0, () => {
              bay.rotation.y = (side === 1 ? 0 : Math.PI) + yaw;
            });
          }
          continue;
        }
        const index = Math.abs(z / 2 + (side === 1 ? 2 : 0));
        if (index % 5 === 0) {
          if (index % 10 === 0) {
            const dec = decorators[side === 1 ? 1 : 0];
            this.put(dec.root, z, w + side * 0.78, 0, (time, s) => {
              dec.root.rotation.y = -Math.atan(slope);
              dec.animate(time, s, z);
            });
          } else {
            this.put(index % 15 === 5 ? xmasTree : shrub, z, w + side * 0.56);
          }
          continue;
        }
        const density = index % 2 ? 1 : 0;
        this.put(desks[p.floorIndex], z, w + side * 1.46, density, () => {
          desks[p.floorIndex].rotation.y =
            (side === 1 ? Math.PI : 0) - Math.atan(slope);
        });
        const worker = workers[index % 4];
        this.put(worker.root, z, w + side * 0.66, density, (time, s) => {
          const near = Math.abs(s.z - z) < 5;
          worker.root.rotation.y = (-side * Math.PI) / 2 - Math.atan(slope);
          worker.head.rotation.y = near
            ? side * 0.78
            : Math.sin(time * 1.5 + z) * 0.18;
          worker.body.rotation.x = near
            ? -0.03
            : -0.13 + Math.sin(time * 2.2 + z) * 0.03;
          worker.body.rotation.z = near ? -side * 0.08 : 0;
          worker.arms.forEach((a, i) => {
            if (near && i === (side > 0 ? 1 : 0)) {
              // Cheer & wave at the Boss zooming past!
              a.rotation.x = 1.25 + Math.sin(time * 15 + z) * 0.32;
              a.rotation.z = (i ? 1 : -1) * 0.3;
            } else {
              a.rotation.x = 0.18 + 0.075 * Math.sin(time * 9 + z + i * 3);
              a.rotation.z = 0;
            }
          });
        });
      }
    }
    const start = new T.Group();
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 2; j++)
        box(
          start,
          (i + j) % 2 ? 0xffffff : 0x163258,
          (i - 11.5) * 0.15,
          0.018,
          j * 0.15,
          0.15,
          0.009,
          0.15,
        );
    this.put(start, 1.65);
    for (const o of this.track.obstacles) {
      if (o.kind === "brawl") {
        const { root, animate } = createBrawl(o);
        this.put(root, o.z, o.x, 0, (time, s) => animate(time, s));
        continue;
      }
      if (o.kind === "mop") {
        const { root, animate } = createMopCleaner(o);
        this.put(root, o.z, o.x, 0, (time, s) => animate(time, s));
        continue;
      }
      if (o.kind === "walker" || o.kind === "coffee" || o.kind === "trash") {
        const { root, animate } = createWalker(o, this.point(o.z).x);
        this.put(root, o.z, o.x, 0, (time, s) => animate(time, s));
        continue;
      }
      const root = createObstacleMesh(o.kind);
      this.put(root, o.z, o.x, 0, (_, s) => {
        const knocked = s.lastHit === o.z;
        const push = knocked
          ? T.MathUtils.smoothstep(0.48 - s.impact, 0, 0.16)
          : 0;
        root.position.x =
          this.point(o.z).x +
          obstacleX(o, s.elapsed) -
          s.impactSide * push * 0.87;
        root.position.z -= push * 0.42;
        root.rotation.y = -s.impactSide * push * 0.82;
        root.rotation.z = s.impactSide * Math.sin(push * Math.PI) * 0.29;
        root.position.y = Math.sin(push * Math.PI) * 0.15;
      });
    }
    for (const b of this.track.pads) this.put(createBoostPadMesh(), b.z, b.x);
    for (const item of this.track.pickups) {
      const { root, animate } = createPickup(item);
      this.put(root, item.z, item.x, 0, (time, s) => animate(time, s));
    }
    for (const gate of this.track.gates)
      this.put(
        createElevatorGateMesh(
          gate.floorIndex + 1,
          FLOORS[gate.floorIndex].name,
          this.point(gate.z - 1).halfWidth,
        ),
        gate.z,
      );
    this.put(
      createMeetingRoomGateMesh(this.point(TOTAL_DISTANCE).halfWidth),
      TOTAL_DISTANCE,
    );
    const room = new T.Group();
    shape(room, wood, 0x965a37, 0, 0.746, 0, 2.05, 0.092, 6.4);
    for (const i of [-1, 1])
      box(room, 0x392d2b, 0, 0.35, 2 * i, 1.4, 0.7, 0.14);
    for (let i = 0; i < 5; i++)
      for (const side of [-1, 1]) {
        const chair = createObstacleMesh("chair");
        chair.position.set(side * 1.38, 0, i * 1.22 - 2.44);
        room.add(chair);
      }
    sign(room, "PHÒNG HỌP", 0, 3, -5, 6, 1);
    this.put(room, TOTAL_DISTANCE + 10);
  }
  // Batch visible primitives by geometry, even across animated characters.
  private draw(root: T.Group, lowDetail = false) {
    root.updateMatrixWorld();
    root.traverseVisible((m) => {
      if (!(m instanceof T.Mesh)) return;

      const geo = lowDetail ? distantGeometry(m.geometry) : m.geometry;
      let batch = this.batches.get(geo);
      if (!batch) {
        batch = new T.InstancedMesh(
          geo,
          geo.userData.material ?? new T.MeshStandardMaterial(),
          geo.type === "BoxGeometry" ? 6144 : 3072,
        );
        batch.castShadow = m.geometry.userData.cast ?? true;
        batch.receiveShadow = batch.castShadow;
        batch.frustumCulled = false;
        batch.count = 0;
        this.scene.add(batch);
        this.batches.set(geo, batch);
      }
      batch.setMatrixAt(batch.count, m.matrixWorld);
      batch.setColorAt(batch.count++, m.material.color);
    });
  }
  setBossGender(gender: BossGender) {
    this.bossGender = gender;
    this.rig.boss = this.rig.variants[gender].boss;
  }
  setQuality(q: number) {
    if (q === this.quality) return;
    this.quality = q;
    this.renderer.shadowMap.enabled = q > 1;
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, [0.7, 1, 1.4, 2][q]),
    );
    this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    this.camera.aspect = w / h;
    this.renderer.setSize(w, h, false);
  }
  sync(s: GameState, dt: number) {
    const menu = s.phase === "menu",
      cam = this.camera,
      portrait = cam.aspect < 0.93;
    if (menu || s.phase === "playing" || s.phase === "falling")
      this.clock += dt;
    const time = this.clock;
    for (const b of this.batches.values()) b.count = 0;
    for (const o of this.objects) {
      // The chase camera trails the chairs and would clip through a passed gate.
      if (
        menu &&
        o.root.userData.scenery &&
        o.worldX < 0 &&
        o.z >= -4 &&
        o.z <= 8
      )
        continue;
      if (o.sign) {
        o.sign.visible =
          o.z >= s.z && o.z <= s.z + [40, 52, 64, 76][this.quality];
        if (!o.sign.visible) continue;
      }
      if (
        o.z < s.z - (menu ? 32 : 8) ||
        o.z > s.z + [40, 52, 64, 76][this.quality] ||
        o.density > this.quality
      )
        continue;
      if (
        o.root.userData.actor &&
        Math.abs(o.z - s.z) > [9, 12, 16, 21][this.quality]
      )
        continue;
      if (o.root.userData.scenery && o.z > s.z + [19, 28, 36, 44][this.quality])
        continue;
      o.root.position.set(o.worldX, 0, -o.z);
      o.animate?.(time, s);
      this.draw(o.root, o.root.userData.scenery || o.z - s.z > 10);
    }
    const { driver } = this.rig;
    const { boss, coffeeSplash, headSplash, coffeeDrops, trashHat } =
      this.rig.variants[this.bossGender];
    const wet = s.coffeeTime > 0 && !menu;
    coffeeSplash.visible = wet;
    headSplash.visible = wet && s.trashTime <= 0;
    if (wet) {
      for (const d of coffeeDrops) {
        const fall = (time * 0.55 + d.phase) % 1;
        d.group.position.set(d.x, d.y - fall * 0.34, d.z);
        d.group.scale.setScalar(1 - fall * 0.45);
      }
    }
    const binned = s.trashTime > 0 && !menu;
    trashHat.visible = binned;
    if (binned) {
      trashHat.rotation.z = 0.14 + Math.sin(time * 9) * 0.05;
      trashHat.rotation.x = -0.08 + Math.cos(time * 7) * 0.03;
    }
    const x = this.point(s.z).x + s.offsetX,
      rear = this.point(s.z - s.gap).x + s.offsetX + s.swing;
    driver.root.position.set(x, 0, -s.z);
    boss.root.position.set(rear, 0, s.gap - s.z);
    boss.root.rotation.y = Math.atan2(rear - x, s.gap);
    driver.root.rotation.y =
      Math.atan2(x - this.point(s.z + 2).x - s.offsetX, 2) - s.vx * 0.035;
    driver.body.rotation.x = menu ? -0.08 : -0.095 - s.speed * 0.001;

    boss.head.rotation.y = menu
      ? 0.55 + 0.08 * Math.sin(time * 1.4)
      : Math.sin(time * 2) * 0.13;
    driver.head.rotation.y = menu
      ? 0.48 + 0.1 * Math.sin(time * 1.7)
      : -s.vx * 0.04;
    driver.head.rotation.x = menu ? 0.02 * Math.sin(time * 2) : 0.08;
    driver.arms.forEach(
      (a, i) =>
        (a.rotation.x =
          0.09 +
          Math.sin(time * (menu ? 2 : 10) + i * 3) * (menu ? 0.055 : 0.32)),
    );
    const { bursting, close, shake, lift } = this.motion.pose(
      this.rig,
      s,
      time,
    );
    this.draw(this.motion.frontShadow);
    this.draw(this.motion.rearShadow);
    if (bursting) this.draw(this.motion.debris);
    this.draw(driver.root);
    this.webbing.sync(this.rig, s, time);
    this.draw(boss.root);
    for (const b of this.batches.values()) {
      if (!b.count) continue;
      b.instanceMatrix.addUpdateRange(0, b.count * 16);
      b.instanceColor!.addUpdateRange(0, b.count * 3);
      b.instanceMatrix.needsUpdate = true;
      b.instanceColor!.needsUpdate = true;
    }
    this.sun.position.set(x - 7, 10, 2 - s.z);
    this.sun.target.position.set(x, 0, -s.z - 5);
    cam.clearViewOffset();
    if (menu) {
      const a = 0.94 + 0.095 * Math.sin(time * 0.42),
        d = portrait ? 4.25 : 3.92;
      cam.position.set(-Math.sin(a) * d, 1.62, 0.78 - Math.cos(a) * d);
      cam.lookAt(0, 0.797, 0.78);
      cam.fov =
        (2 *
          Math.atan(Math.max(0.404, (portrait ? 0.37 : 0.68) / cam.aspect)) *
          180) /
        Math.PI;
      const w = this.canvas.clientWidth,
        h = this.canvas.clientHeight;
      cam.setViewOffset(
        w,
        h,
        portrait ? 0 : -w * 0.203,
        portrait ? -h * 0.055 : 0,
        w,
        h,
      );
    } else {
      cam.position.set(
        this.point(s.z - 3.8).x +
          s.offsetX * 0.63 +
          (portrait ? 0.34 : 0.71) +
          lift * (portrait ? 0.34 : 0.81) +
          shake * Math.sin(time * 90),
        (portrait ? 3.28 : 3.14) - lift * 0.25 + shake * 0.64,
        5.72 + (s.gap - 1.78) * 0.7 - s.z,
      );
      const focus = new T.Vector3(
        this.point(s.z + 4).x + s.offsetX * 0.54,
        0.49 + lift * 0.42,
        -s.z - 3.6,
      );
      if (close > 0) {
        const side = s.fallSide;
        const direction =
          s.fallKind === "front" ? -1 : s.fallKind === "back" ? 1 : 0;
        cam.position.lerp(
          new T.Vector3(
            rear +
              side *
                (direction ? (portrait ? 1.55 : 1.85) : portrait ? 0.72 : 1.12),
            (direction ? 2.21 : 1.75) +
              (portrait ? (direction ? 0.17 : 1.08) : 0.14) +
              shake,
            s.gap -
              s.z +
              (portrait ? (direction ? 2.32 : 3.28) : 2.12) +
              direction * 0.76,
          ),
          close,
        );
        focus.lerp(
          new T.Vector3(
            rear + side * (direction ? 0.42 : 0.24),
            0.53 + s.rear.y,
            s.gap - s.z + (direction ? direction * 0.58 : -0.15),
          ),
          close,
        );
      }
      cam.lookAt(focus);
      cam.rotateZ(
        (s.impactSide * shake * 0.22 + s.wobble * 0.025 * Math.sin(time * 10)) *
          (1 - close),
      );
      cam.fov =
        (portrait ? 73 + close * (cam.aspect < 0.54 ? 12 : 4) : 55) +
        s.speed * 0.055 +
        (s.boost ? 4 : 0);
    }
    cam.updateProjectionMatrix();
    this.renderer.render(this.scene, cam);
  }
  dispose() {
    for (const b of this.batches.values()) b.dispose();
    this.scene.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
    });
    this.renderer.dispose();
  }
}
