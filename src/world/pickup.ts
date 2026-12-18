import * as T from "three";
import type { GameState, PickupData } from "../types/game";
import { ball, box, cushion, disc, lamp, shape } from "./shapes";

function floatingHeart() {
  const g = new T.Group();
  const pink = 0xff5570;
  ball(g, pink, -0.068, 0.045, 0, 0.145, 0.145, 0.085);
  ball(g, pink, 0.068, 0.045, 0, 0.145, 0.145, 0.085);
  const tip = cushion(g, pink, 0, -0.035, 0, 0.175, 0.175, 0.078);
  tip.rotation.z = Math.PI / 4;
  return g;
}

export function createPickup(item: PickupData) {
  const root = new T.Group();

  // Glowing emerald-green floor ring + plus cross so players spot healing pickups instantly.
  const ring = new T.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const seg = shape(
      ring,
      lamp,
      i % 2 ? 0x2ee88a : 0x7effbe,
      Math.cos(a) * 0.44,
      0.018,
      Math.sin(a) * 0.44,
      0.22,
      0.012,
      0.065,
    );
    seg.rotation.y = -a + Math.PI / 2;
  }
  shape(ring, lamp, 0x7effbe, 0, 0.018, 0, 0.28, 0.012, 0.075);
  shape(ring, lamp, 0x7effbe, 0, 0.018, 0, 0.075, 0.012, 0.28);
  root.add(ring);

  // Floating rotating 3D office reward item.
  const prop = new T.Group();
  prop.position.set(0, 0.78, 0);
  if (item.kind === "espresso") {
    // VIP golden-rimmed Espresso cup on a saucer
    disc(prop, 0xf7f5ee, 0, -0.11, 0, 0.42, 0.03, 0.42);
    disc(prop, 0xffcf25, 0, -0.095, 0, 0.36, 0.012, 0.36);
    disc(prop, 0x163258, 0, 0.04, 0, 0.26, 0.28, 0.26);
    disc(prop, 0xffcf25, 0, 0.16, 0, 0.275, 0.028, 0.275);
    disc(prop, 0x5c2e14, 0, 0.178, 0, 0.22, 0.016, 0.22);
    cushion(prop, 0xffcf25, 0.16, 0.05, 0, 0.08, 0.14, 0.045);
  } else if (item.kind === "contract") {
    // Signed VIP Contract Folder with glowing gold seal
    cushion(prop, 0x1e8f61, 0, 0.03, 0, 0.42, 0.5, 0.075);
    box(prop, 0xfaf8f0, 0, 0.04, 0.042, 0.34, 0.4, 0.015);
    for (let i = 0; i < 4; i++)
      box(prop, 0x264459, 0, 0.15 - i * 0.065, 0.052, 0.24, 0.02, 0.008);
    disc(prop, 0xffcf25, 0.09, -0.1, 0.056, 0.12, 0.02, 0.12).rotation.x =
      Math.PI / 2;
    box(prop, 0xef4925, 0.09, -0.17, 0.052, 0.055, 0.1, 0.01);
  } else {
    // Milk Tea Cup with boba pearls & coral straw
    disc(prop, 0xf3d7b3, 0, 0.02, 0, 0.25, 0.34, 0.25);
    disc(prop, 0x2b1d18, 0, -0.11, 0, 0.22, 0.075, 0.22);
    disc(prop, 0xffffff, 0, 0.2, 0, 0.275, 0.04, 0.275);
    ball(prop, 0xebf8ff, 0, 0.23, 0, 0.25, 0.14, 0.25);
    disc(prop, 0xff6171, 0.03, 0.33, 0, 0.04, 0.24, 0.04).rotation.z = -0.18;
  }
  root.add(prop);

  // Floating 3D heart icon hovering right above the item!
  const heart = floatingHeart();
  heart.position.set(0, 1.38, 0);
  root.add(heart);

  function animate(time: number, s: GameState) {
    const collected = s.collectedPickups.includes(item.z);
    root.visible = !collected;
    if (collected) return;

    const bob = Math.sin(time * 4.2 + item.z) * 0.1;
    prop.position.y = 0.78 + bob;
    prop.rotation.y = time * 2.1 + item.z;
    heart.position.y = 1.38 + bob * 1.15;
    heart.rotation.y = -time * 2.6 + item.z;
    heart.scale.setScalar(1 + 0.1 * Math.sin(time * 6 + item.z));
    ring.rotation.y = time * 1.1;
    ring.scale.setScalar(1 + 0.06 * Math.sin(time * 5 + item.z));
  }

  return { root, animate };
}
