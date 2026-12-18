import "./styles/main.css";
import { generateTrack } from "./game/track";
import { createInitialState, stepSimulation } from "./game/physics";
import { SoundEngine } from "./audio/soundEngine";
import { SceneManager } from "./world/sceneManager";
import { UIController, el } from "./ui/uiController";
import { ConfettiBurst } from "./ui/confetti";
import { formatBossName } from "./types/game";

const track = generateTrack(),
  s = createInitialState(),
  audio = new SoundEngine();
const scene = new SceneManager(
  document.querySelector<HTMLCanvasElement>("#view")!,
  track,
  2,
);
const confetti = new ConfettiBurst(
  document.querySelector<HTMLCanvasElement>("#confetti")!,
);
const ui = new UIController(s, audio, scene);
window.addEventListener("resize", () => {
  scene.resize();
  confetti.resize();
});
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    scene.dispose();
    audio.dispose();
  }
});
let last = performance.now(),
  pending = 0,
  ready = false;
function finishPreload() {
  if (ready) return;
  ready = true;
  document.body.classList.remove("preloading");
  const loader = el("#loading");
  loader.classList.add("fade");
  window.setTimeout(() => {
    loader.hidden = true;
  }, 280);
}
function frame(now: number) {
  const dt = Math.min(0.12, (now - last) / 1000);
  last = now;
  pending += dt;
  const input = ui.input;
  while (pending >= 1 / 120) {
    pending -= 1 / 120;
    const e = stepSimulation(s, track, input, ui.settings, 1 / 120);
    if (e.throwWarning) {
      ui.tip("COI CHỪNG ĐỒ BAY!", 0.72);
      audio.playNearMiss();
    }
    if (e.takeoff) audio.playJump();
    if (e.landing) audio.playLanding();
    if (e.hit || e.bossFell) {
      const bossUpper = formatBossName(ui.settings).toUpperCase();
      if (e.hit) audio.playHit();
      if (s.phase === "falling") {
        audio.playFall();
        ui.screens();
        ui.tip(
          s.fallKind === "front"
            ? `${bossUpper} NHÀO TỚI!`
            : s.fallKind === "back"
              ? `${bossUpper} NGÃ NGỬA!`
              : `${bossUpper} TÉ!`,
          0.81,
        );
      } else {
        ui.say(
          e.brawlHit
            ? "brawl"
            : e.trashHit
              ? "trash"
              : e.mopHit
                ? "mop"
                : e.coffeeHit
                  ? "coffee"
                  : e.walkerHit
                    ? "walker"
                    : "hit",
        );
        ui.tip(
          e.brawlHit
            ? "BỊ ĐÁNH LÂY  −1 ♥"
            : e.trashHit
              ? `ÚP THÙNG RÁC LÊN ĐẦU ${bossUpper}!  −1 ♥`
              : e.mopHit
                ? "SÀN MỚI LAU TRƠN QUÁ!  −1 ♥"
                : e.coffeeHit
                  ? `ĐỔ CÀ PHÊ LÊN ${bossUpper}!  −1 ♥`
                  : e.walkerHit
                    ? "VA ĐỒNG NGHIỆP  −1 ♥"
                    : e.thrownHit
                      ? "TRÚNG ĐỒ NÉM  −1 ♥"
                      : "VA CHẠM  −1 ♥",
          e.trashHit
            ? 1.0
            : e.coffeeHit || e.mopHit
              ? 0.95
              : e.brawlHit
                ? 0.85
                : e.walkerHit
                  ? 0.78
                  : 0.69,
        );
      }
      el("#flash").animate(
        [
          {
            background: e.trashHit
              ? "#2b3d38b5"
              : e.mopHit
                ? "#49d2ff88"
                : e.coffeeHit
                  ? "#5c2b0fa6"
                  : "#fc352e77",
          },
          { background: "transparent" },
        ],
        e.trashHit || e.coffeeHit || e.mopHit ? 480 : 350,
      );
    }
    if (e.fallImpact) {
      audio.playLanding();
      ui.tip(s.hp ? "−3 ♥" : "", 0.54);
    }
    if (e.fallEnded && s.hp) ui.tip("ĐÃ LẤY LẠI THĂNG BẰNG", 0.75);
    if (e.warning && !e.bossFell) {
      ui.say("wobble");
      audio.playNearMiss();
    }
    if (e.nearMiss) {
      ui.tip("SUÝT NỮA!");
      audio.playNearMiss();
    }
    if (e.boost) {
      ui.say("boost");
      audio.playBoost();
    }
    if (e.heal) {
      const idx = e.heal === "espresso" ? 0 : e.heal === "contract" ? 1 : 2;
      const label =
        e.heal === "espresso"
          ? "ESPRESSO VIP"
          : e.heal === "contract"
            ? "CHỐT HỢP ĐỒNG"
            : "TRÀ SỮA TIẾP SỨC";
      audio.playHeal();
      ui.say("heal", idx);
      ui.tip(
        e.healFull ? `${label}  +TỐC` : `${label}  +1 ♥`,
        0.9,
      );
      el("#flash").animate(
        [{ background: "#2ee88a66" }, { background: "transparent" }],
        380,
      );
    }
    if (e.nearFinish) ui.say("nearFinish");
    if (e.elevatorReached) {
      audio.playElevatorDing();
      ui.say("elevator");
      ui.tip("TẦNG " + (e.elevatorReached + 1));
      el("#flash").animate(
        [{ background: "#ffffffcd" }, { background: "transparent" }],
        450,
      );
    }
    if (e.finished) {
      audio.playWin();
      confetti.launch();
    }
    if (e.finished || e.fallEnded) ui.screens();
  }
  if (s.phase !== "won") confetti.stop();
  confetti.update(dt);
  ui.update(dt);
  audio.updateLoop(
    s.front.flying && s.rear.flying ? 0 : s.speed / 120,
    input.brake > 0,
    s.phase === "playing",
  );
  scene.sync(s, dt);
  if (!ready) finishPreload();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
