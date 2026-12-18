import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync(".superpowers", { recursive: true });
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 800 } });
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  // Expose state only in this intercepted dev response to jump between test fixtures.
  await p.route("**/src/main.ts*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()) + "\nwindow.game={s,ui,track,scene,audio};",
    });
  });
  await p.goto(process.env.GAME_URL || "http://localhost:5188");
  await p.waitForSelector("#loading", { state: "hidden" });
  await p.evaluate(() => game.scene.setQuality(3));
  await p.waitForTimeout(250);
  assert.ok(
    await p.evaluate(() =>
      Array.from(game.scene.batches.values()).every(
        (b) => b.count <= b.instanceMatrix.count,
      ),
    ),
    "all scene instances must fit, including tow bar",
  );
  await p.evaluate(() => game.scene.setQuality(2));
  await p.screenshot({ path: ".superpowers/portrait.jpg" });
  await p.click("#start");
  await p.waitForFunction(() => window.game.s.speed > 5);
  await p.mouse.move(160, 430);
  await p.mouse.down();
  await p.mouse.move(240, 520);
  assert.deepEqual(await p.evaluate(() => game.ui.input), {
    steer: 1,
    brake: 1,
  });
  await p.mouse.up();
  for (const event of ["pointerleave", "pointercancel"]) {
    assert.deepEqual(
      await p.evaluate((event) => {
        const canvas = document.querySelector("canvas");
        for (const type of ["pointerdown", "pointermove", event])
          canvas.dispatchEvent(
            new PointerEvent(type, {
              pointerId: 7,
              clientX: type === "pointerdown" ? 0 : 90,
              clientY: 90,
            }),
          );
        return game.ui.input;
      }, event),
      { steer: 0, brake: 0 },
    );
  }
  await p.keyboard.down("a");
  await p.waitForFunction(() => game.s.offsetX < -0.1);
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await p.keyboard.up("a");
  assert.equal(await p.evaluate(() => game.s.phase), "paused");
  await p.click("#resume");
  await p.setViewportSize({ width: 1100, height: 640 });
  await p.click("#settings");
  const z = await p.evaluate(() => game.s.z);
  for (const index of [0, 1, 3, 2]) await p.selectOption("#quality", { index });
  assert.equal(await p.evaluate(() => game.s.z), z);
  await p.click("#done");
  await p.click("#resume");
  await p.click("#sfx");
  await p.click("#music");
  await p.evaluate(() =>
    Object.assign(game.s, { z: 51, speed: 60, offsetX: 0, vx: 0 }),
  );
  await p.waitForFunction(() => game.s.hp === 4);
  await p.evaluate(() =>
    Object.assign(game.s, { z: 75.5, speed: 70, offsetX: 0 }),
  );
  await p.waitForFunction(
    () => game.s.rear.flying && game.scene.rig.boss.root.position.y > 0.66,
  );
  await p.waitForFunction(() => !game.s.rear.flying && game.s.z > 80);
  await p.evaluate(() => Object.assign(game.s, { z: 482, speed: 35 }));
  await p.waitForTimeout(240);
  await p.screenshot({ path: ".superpowers/gate.jpg" });
  await p.waitForFunction(() => game.s.checkpointZ === 500);
  await p.evaluate(() =>
    Object.assign(game.s, { hp: 2, wobble: 1, invulnTimer: 0 }),
  );
  await p.waitForFunction(
    () => game.s.phase === "falling" && game.s.fallTime > 0.66,
  );
  assert.equal(await p.locator("#overlay").isVisible(), false);
  assert.ok(
    await p.evaluate(
      () => Math.abs(game.scene.rig.boss.passenger.position.x) > 0.4,
    ),
  );
  assert.ok(
    await p.evaluate(
      () =>
        Math.max(
          Math.abs(game.scene.rig.boss.seat.rotation.z),
          Math.abs(game.scene.rig.boss.seat.rotation.x),
        ) > 1,
    ),
  );
  await p.waitForSelector("#retry");
  await p.click("#retry");
  assert.deepEqual(await p.evaluate(() => [game.s.z >= 500, game.s.hp]), [
    true,
    5,
  ]);
  assert.ok(
    await p.evaluate(
      () =>
        game.scene.rig.boss.seat.rotation.z === 0 &&
        game.scene.rig.boss.seat.rotation.x === 0,
    ),
  );
  await p.evaluate(() =>
    Object.assign(game.s, {
      z: game.track.throws[0].z,
      elapsed: 0.49,
      invulnTimer: 0,
      speed: 0,
    }),
  );
  await p.waitForFunction(() => game.s.lastThrow === game.track.throws[0].z);
  assert.equal(await p.evaluate(() => game.s.hp), 4);
  for (const z of [500, 1000, 1500]) {
    await p.evaluate(
      (z) => Object.assign(game.s, { z: z + 7, phase: "paused" }),
      z,
    );
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    assert.equal(
      await p.evaluate((z) => {
        const { scene } = game;
        const sign = scene.scene.children.find(
          (m) => m.material?.map && Math.abs(m.position.z + z) < 1,
        );
        return sign.visible;
      }, z),
      false,
    );
    await p.evaluate(() => (game.s.phase = "playing"));
  }
  await p.evaluate(() => Object.assign(game.s, { z: 1999, speed: 64 }));
  await p.waitForFunction(() => game.s.phase === "won");
  await p.click("#home");
  assert.equal(await p.evaluate(() => game.s.phase), "menu");
  assert.deepEqual(errors, []);
  console.log("Chrome smoke passed");
} finally {
  await browser.close();
}
