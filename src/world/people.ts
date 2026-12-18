import * as T from "three";
import type { BossGender } from "../types/game";
import {
  ball,
  box,
  cushion,
  disc,
  metal,
  profile,
  rod,
  shadow,
  shape,
} from "./shapes";

const dark = 0x181c25,
  chrome = 0xbac2cb,
  white = 0xfaf8f0;
const skull = profile(
  [-0.161, 0, 0, -0.06],
  [-0.154, 0.047, 0.065, -0.055],
  [-0.13, 0.088, 0.096, -0.037],
  [-0.082, 0.123, 0.125, -0.016],
  [-0.023, 0.141, 0.147, -0.002],
  [0.067, 0.14, 0.15],
  [0.125, 0.124, 0.132],
  [0.17, 0.076, 0.094],
  [0.184, 0, 0],
);
const chest = profile(
  [0, 0, 0],
  [0.01, 0.175, 0.112],
  [0.105, 0.194, 0.128],
  [0.19, 0.176, 0.114],
  [0.35, 0.209, 0.138],
  [0.451, 0.223, 0.119],
  [0.49, 0.188, 0.095],
  [0.53, 0.089, 0.074],
  [0.531, 0, 0],
);
const ring = new T.TorusGeometry(0.05, 0.005, 6, 24);
export function chair(g: T.Group, boss = false, castContact = true) {
  const leather = boss ? 0x834229 : 0x233143,
    trim = boss ? 0xb16b3d : 0x465566;
  if (castContact) shadow(g, 1.3, 1.1);
  disc(g, dark, 0, 0.248, 0, 0.09, 0.29, 0.09);
  shape(g, metal, chrome, 0, 0.321, 0, 0.063, 0.18, 0.063);
  for (let j = 0; j < 5; j++) {
    const spoke = new T.Group();
    spoke.rotation.y = (j * 2 * Math.PI) / 5;
    g.add(spoke);
    cushion(
      spoke,
      boss ? chrome : dark,
      0,
      0.117,
      0.156,
      0.046,
      0.036,
      0.318,
    ).rotation.x = 0.135;
    disc(spoke, dark, 0, 0.076, 0.296, 0.042, 0.065, 0.042);
    for (const i of [-1, 1]) {
      disc(
        spoke,
        0x131822,
        0.022 * i,
        0.041,
        0.304,
        0.08,
        0.028,
        0.08,
      ).rotation.z = Math.PI / 2;
      disc(
        spoke,
        chrome,
        0.037 * i,
        0.041,
        0.304,
        0.036,
        0.008,
        0.036,
      ).rotation.z = Math.PI / 2;
    }
  }
  cushion(g, dark, 0, 0.373, 0, 0.48, 0.075, 0.44);
  cushion(g, leather, 0, 0.436, 0, 0.546, 0.108, 0.491);
  cushion(g, trim, 0, 0.417, 0, 0.55, 0.012, 0.493);
  const back = new T.Group();
  g.add(back);
  back.position.set(0, 0.418, 0.207);
  back.rotation.x = 0.12;
  const h = boss ? 0.68 : 0.483;
  cushion(back, leather, 0, h / 2, 0, 0.516, h, 0.083);
  cushion(back, trim, 0, h / 2, 0.006, 0.527, h * 0.99, 0.055);
  if (boss) {
    for (let i = 0; i < 4; i++)
      cushion(back, leather, 0, 0.104 + 0.154 * i, -0.045, 0.475, 0.159, 0.106);
    cushion(back, leather, 0, 0.59, 0, 0.54, 0.205, 0.142);
    for (const i of [-1, 1])
      cushion(back, trim, i * 0.206, 0.28, 0.043, 0.007, 0.46, 0.004);
  } else {
    for (let j = 0; j < 9; j++)
      box(back, 0x33475c, 0, 0.173 + j * 0.032, 0.043, 0.419, 0.005, 0.006);
    cushion(back, dark, 0, 0.117, 0.057, 0.071, 0.35, 0.05);
    cushion(back, chrome, 0, 0.224, 0.061, 0.32, 0.041, 0.034);
  }
  for (const i of [-1, 1]) {
    cushion(g, chrome, i * 0.294, 0.512, 0, 0.032, 0.238, 0.08);
    cushion(g, leather, i * 0.294, 0.617, 0, 0.087, 0.052, 0.286);
  }
}
function face(
  head: T.Group,
  boss: boolean,
  skin: number,
  hair: number,
  detail: boolean,
  female = false,
) {
  shape(head, skull, skin, 0, 0, 0, boss && !female ? 1.07 : 1, 1, 1);
  ball(head, hair, 0, 0.071, 0.069, 0.307, 0.282, 0.219);
  ball(head, hair, 0, 0.148, 0.012, 0.312, 0.142, 0.321);
  for (const i of [-1, 1]) {
    ball(head, skin, 0.141 * i, -0.016, 0.001, 0.05, 0.089, 0.051);
    ball(head, hair, i * 0.133, 0.077, 0.008, 0.05, 0.165, 0.159);
    ball(
      head,
      boss ? 0x918580 : hair,
      i * 0.137,
      0.048,
      -0.047,
      0.029,
      0.1,
      0.044,
    );
  }
  for (let i = 0; i < 5; i++) {
    const lock = ball(
      head,
      hair,
      -0.09 + i * 0.043,
      0.154 + 0.021 * Math.sin(i * 0.83),
      -0.088,
      0.119,
      0.102,
      0.164,
    );
    lock.rotation.z = -0.26;
    lock.rotation.y = 0.52;
  }
  if (!detail) {
    for (const i of [-1, 1])
      ball(head, hair, i * 0.058, 0.007, -0.135, 0.026, 0.021, 0.011);
    return;
  }
  for (const i of [-1, 1]) {
    ball(head, 0xca805a, 0.155 * i, -0.016, -0.017, 0.016, 0.05, 0.016);
    const eye = new T.Group();
    eye.position.set(0.059 * i, 0.003, -0.137);
    eye.rotation.y = -i * 0.34;
    head.add(eye);
    ball(eye, 0x592f23, 0, 0.006, 0, 0.062, 0.037, 0.014);
    ball(eye, white, 0, 0.001, -0.004, 0.059, 0.033, 0.016);
    ball(eye, 0x392219, 0, 0.001, -0.012, 0.029, 0.031, 0.009);
    ball(eye, 0x14131a, 0, 0.002, -0.016, 0.021, 0.026, 0.007);
    ball(eye, white, -0.005, 0.01, -0.02, 0.008, 0.008, 0.004);
    ball(eye, hair, 0, 0.046, 0.001, 0.089, 0.018, 0.02).rotation.z =
      i * (boss ? 0.2 : -0.07);
    if (boss) {
      shape(
        head,
        ring,
        0x262328,
        i * 0.066,
        0.003,
        -0.164,
        1.14,
        0.94,
        1,
      ).rotation.y = -i * 0.18;
      box(
        head,
        0x352a24,
        i * 0.135,
        0.024,
        -0.073,
        0.01,
        0.012,
        0.168,
      ).rotation.y = -i * 0.19;
    }
  }
  ball(head, skin, 0, -0.017, -0.146, 0.038, 0.079, 0.041);
  ball(head, skin, 0, -0.04, -0.163, 0.05, 0.041, 0.045);
  if (boss && !female) {
    box(head, dark, 0, 0.012, -0.175, 0.028, 0.009, 0.009);
    for (const i of [-1, 1])
      ball(
        head,
        hair,
        i * 0.029,
        -0.073,
        -0.148,
        0.074,
        0.028,
        0.021,
      ).rotation.z = -i * 0.19;
  } else if (boss && female) {
    box(head, dark, 0, 0.012, -0.175, 0.028, 0.009, 0.009);
  }
  ball(head, female ? 0xc43b4b : 0x863728, 0, -0.091, -0.14, 0.083, 0.016, 0.015);
  if (!boss) ball(head, white, 0, -0.089, -0.144, 0.06, 0.009, 0.01);
}
export function rider(
  boss = false,
  shirt = white,
  skin = 0xf0ad82,
  hair = 0x231a18,
  detail = true,
  female = false,
) {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group();
  const passenger = new T.Group(),
    legs = new T.Group(),
    seat = new T.Group();
  chair(seat, boss, !detail);
  root.add(seat, passenger);
  passenger.position.y = 0.468;
  const hips = new T.Group();
  passenger.add(body, hips);
  hips.add(legs);
  legs.position.y = -0.468;
  body.add(head);
  body.position.y = 0;
  head.position.set(0, 0.723, -0.024);
  face(head, boss, skin, hair, detail, female);
  if (boss && female) {
    // Sleek executive long hair + high bun & gold pin for Female Boss
    ball(head, hair, 0, -0.06, 0.125, 0.3, 0.38, 0.18);
    ball(head, hair, 0, 0.14, 0.17, 0.18, 0.16, 0.16);
    ball(head, 0xffcf25, 0, 0.14, 0.125, 0.13, 0.04, 0.09);
  }
  if (!detail && shirt === 0xcaa191) {
    ball(head, hair, 0, 0.017, 0.124, 0.314, 0.333, 0.19);
    ball(head, hair, 0, 0.156, 0.179, 0.17, 0.16, 0.17);
  }
  if (!detail && shirt === 0x94adbb) {
    ball(head, hair, 0, -0.101, 0.139, 0.275, 0.417, 0.164);
  }
  const coat = boss ? (female ? 0x7c2642 : 0x1c314b) : shirt,
    pants = boss ? (female ? 0x26222e : 0x1e293e) : 0x293445;
  shape(body, chest, coat, 0, 0, 0, boss && !female ? 1.09 : 1, 1, 1);
  disc(body, skin, 0, 0.55, 0, 0.129, 0.139, 0.129);
  disc(body, white, 0, 0.508, 0, 0.194, 0.064, 0.18);
  disc(body, 0x392823, 0, 0.084, 0, 0.391, 0.044, 0.259);
  for (const i of [-1, 1]) {
    cushion(
      body,
      white,
      i * 0.062,
      0.478,
      -0.101,
      0.078,
      0.093,
      0.028,
    ).rotation.z = -i * 0.61;
    if (boss) {
      cushion(
        body,
        0x324c67,
        i * 0.079,
        0.35,
        -0.124,
        0.086,
        0.25,
        0.034,
      ).rotation.z = -i * 0.38;
    } else {
      rod(body, 0x136778, [i * 0.084, 0.498, -0.115], [0, 0.23, -0.148], 0.012);
    }
    rod(
      legs,
      pants,
      [i * 0.122, 0.545, 0],
      [i * 0.139, 0.528, -0.392],
      0.174,
      0.182,
    );
    ball(legs, pants, i * 0.139, 0.513, -0.383, 0.16, 0.16, 0.166);
    rod(
      legs,
      pants,
      [i * 0.139, 0.503, -0.39],
      [i * 0.15, 0.153, -0.488],
      0.137,
      0.144,
    );
    disc(legs, dark, i * 0.15, 0.155, -0.492, 0.095, 0.152, 0.095);
    const shoe = new T.Group();
    legs.add(shoe);
    shoe.position.set(i * 0.154, 0.096, -0.545);
    shoe.rotation.y = -i * 0.145;
    ball(shoe, boss ? 0x48291e : dark, 0, 0.022, -0.012, 0.143, 0.097, 0.296);
    cushion(shoe, boss ? 0x48291e : dark, 0, 0.048, 0.053, 0.13, 0.109, 0.151);
    cushion(shoe, boss ? dark : 0xcdc9bd, 0, -0.018, 0, 0.14, 0.029, 0.274);
  }
  if (boss && !female) {
    cushion(body, 0xab1d26, 0, 0.34, -0.152, 0.053, 0.293, 0.02);
    ball(body, 0xc12a2d, 0, 0.478, -0.132, 0.057, 0.058, 0.045);
    box(body, chrome, 0, 0.318, -0.167, 0.065, 0.011, 0.005);
  } else if (boss && female) {
    // Elegant pearl necklace for Female Boss
    for (let p = -3; p <= 3; p++) {
      const a = p * 0.24;
      ball(
        body,
        0xfdfbf4,
        Math.sin(a) * 0.115,
        0.475 - Math.cos(a) * 0.05,
        -0.128,
        0.026,
        0.026,
        0.026,
      );
    }
  } else {
    cushion(body, white, 0, 0.209, -0.148, 0.094, 0.121, 0.012);
    box(body, 0x237e90, 0, 0.236, -0.156, 0.085, 0.026, 0.006);
  }
  const arms = [-1, 1].map((i) => {
    const a = new T.Group();
    body.add(a);
    a.position.set(i * 0.222, 0.421, 0);
    rod(a, coat, [0, 0.024, 0], [i * 0.066, -0.244, 0.012], 0.136, 0.14);
    ball(a, coat, i * 0.061, -0.234, 0.006, 0.119, 0.128, 0.121);
    rod(
      a,
      boss ? coat : skin,
      [i * 0.056, -0.23, 0],
      [i * 0.015, -0.207, -0.248],
      0.1,
      0.104,
    );
    disc(
      a,
      white,
      i * (boss ? 0.018 : 0.044),
      -0.22,
      boss ? -0.23 : -0.078,
      0.113,
      0.052,
      0.113,
    ).rotation.x = Math.PI / 2;
    ball(a, skin, i * 0.006, -0.204, -0.287, 0.093, 0.073, 0.132);
    ball(a, skin, -i * 0.029, -0.18, -0.272, 0.041, 0.042, 0.08);
    for (let f = 0; f < 4; f++)
      ball(a, skin, (f - 1.5) * 0.019, -0.21, -0.338, 0.022, 0.04, 0.056);
    if (i === -1)
      disc(a, dark, i * 0.017, -0.21, -0.222, 0.106, 0.031, 0.106).rotation.x =
        Math.PI / 2;
    return a;
  });
  return { root, body, head, arms, passenger, seat, hips };
}
function buildBossVariant(gender: BossGender) {
  const female = gender === "female";
  const boss = rider(
    true,
    white,
    female ? 0xf0b58f : 0xdf9d73,
    female ? 0x3b241d : 0x4b423f,
    true,
    female,
  );
  disc(boss.seat, 0x393e47, 0, 0.284, 0, 0.133, 0.098, 0.133);
  disc(boss.seat, 0xf78b22, 0, 0.284, 0, 0.137, 0.063, 0.137);

  // Coffee spill stains + dripping droplets on the Boss's suit & head
  const coffeeSplash = new T.Group();
  const stainDark = 0x47220e,
    stainWarm = 0x6b3618;
  ball(coffeeSplash, stainDark, 0.02, 0.42, 0.138, 0.24, 0.18, 0.04);
  ball(coffeeSplash, stainWarm, -0.1, 0.48, 0.11, 0.15, 0.12, 0.06);
  ball(coffeeSplash, stainDark, 0.13, 0.47, 0.1, 0.14, 0.11, 0.06);
  ball(coffeeSplash, stainWarm, -0.05, 0.31, 0.142, 0.13, 0.15, 0.035);
  ball(coffeeSplash, stainDark, 0.02, 0.38, -0.15, 0.2, 0.16, 0.035);
  ball(coffeeSplash, stainWarm, -0.08, 0.26, -0.145, 0.11, 0.12, 0.03);
  const headSplash = new T.Group();
  ball(headSplash, stainDark, 0.04, 0.16, 0.03, 0.17, 0.06, 0.16);
  ball(headSplash, stainWarm, -0.07, 0.1, 0.12, 0.1, 0.09, 0.06);
  boss.head.add(headSplash);

  const coffeeDrops: {
    group: T.Group;
    x: number;
    y: number;
    z: number;
    phase: number;
  }[] = [];
  const dropSpecs: [number, number, number, number][] = [
    [-0.09, 0.47, 0.15, 0.0],
    [0.03, 0.43, 0.155, 1.3],
    [0.12, 0.46, 0.145, 2.5],
    [-0.03, 0.35, 0.155, 3.8],
    [0.07, 0.38, 0.152, 5.0],
  ];
  for (const [x, y, z, phase] of dropSpecs) {
    const group = new T.Group();
    ball(group, stainWarm, 0, 0, 0, 0.038, 0.062, 0.038);
    coffeeSplash.add(group);
    coffeeDrops.push({ group, x, y, z, phase });
  }
  coffeeSplash.visible = false;
  headSplash.visible = false;
  boss.body.add(coffeeSplash);

  // Upside-down office trash bin stuck on the Boss's head
  const trashHat = new T.Group();
  trashHat.position.set(0, 0.08, 0.01);
  disc(trashHat, 0x3b4d59, 0, 0.12, 0, 0.36, 0.36, 0.36);
  disc(trashHat, 0x2a3740, 0, 0.3, 0, 0.32, 0.035, 0.32);
  disc(trashHat, 0x6b7f8c, 0, -0.055, 0, 0.4, 0.036, 0.4);
  for (let i = 0; i < 3; i++)
    disc(trashHat, 0x4f6473, 0, 0.03 + i * 0.095, 0, 0.372, 0.018, 0.372);
  ball(trashHat, 0xf6f3ea, 0.14, 0.33, 0.05, 0.09, 0.08, 0.085);
  box(trashHat, 0xffdf4a, -0.17, 0.14, 0.09, 0.075, 0.075, 0.015).rotation.z =
    0.25;
  box(trashHat, 0xf7cf2d, -0.05, 0.33, -0.06, 0.13, 0.035, 0.045).rotation.y =
    0.6;
  trashHat.visible = false;
  boss.head.add(trashHat);

  return { boss, coffeeSplash, headSplash, coffeeDrops, trashHat };
}

export function createPlayerRig() {
  const driver = rider();
  disc(driver.seat, 0x393e47, 0, 0.284, 0, 0.133, 0.098, 0.133);
  disc(driver.seat, 0xf78b22, 0, 0.284, 0, 0.137, 0.063, 0.137);
  const variants = {
    male: buildBossVariant("male"),
    female: buildBossVariant("female"),
  };
  return { driver, boss: variants.male.boss, variants };
}
