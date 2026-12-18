import {
  DEFAULT_SETTINGS,
  FLOORS,
  TOTAL_DISTANCE,
  formatBossName,
  type BossGender,
  type GameState,
  type GameSettings,
} from "../types/game";
import { createInitialState, respawnAtCheckpoint } from "../game/physics";
import { getFloorForDistance } from "../game/track";
import { pickDialogue, type DialogueEvent } from "../game/dialogue";
import type { SoundEngine } from "../audio/soundEngine";
import type { SceneManager } from "../world/sceneManager";
export const el = (q: string) => document.querySelector<HTMLElement>(q)!;
const input = (id: string) =>
  document.querySelector<HTMLInputElement>("#" + id)!;
const show = (id: string, visible: boolean) => (el("#" + id).hidden = !visible);
const write = (q: string, v: string) => {
  const node = el(q);
  if (node.textContent !== v) node.textContent = v;
};
const clock = (t: number) =>
  new Date(Math.floor(t * 1000)).toISOString().slice(14, 22);
export class UIController {
  settings: GameSettings = { ...DEFAULT_SETTINGS };
  private keys = new Set<string>();
  private drag?: { id: number; x: number; y: number };
  private steer = 0;
  private brake = 0;
  private options = false;
  private bossModal = false;
  private pendingStart = false;
  private pausedFall = false;
  private remaining = 0;
  private tipTime = 0;
  private quoteTime = 0;
  constructor(
    private s: GameState,
    private audio: SoundEngine,
    private scene: SceneManager,
  ) {
    const opt = this.settings;
    try {
      Object.assign(
        opt,
        JSON.parse(localStorage.getItem("bossrun-v1") || "{}"),
      );
    } catch {}
    const quality = document.querySelector<HTMLSelectElement>("#quality")!;
    quality.selectedIndex = opt.quality;
    quality.onchange = () => {
      opt.quality = quality.selectedIndex;
      this.apply();
    };
    for (const k of ["sensitivity", "volume"] as const) {
      input(k).value = String(opt[k]);
      input(k).oninput = () => {
        opt[k] = input(k).valueAsNumber;
        this.apply();
      };
    }
    for (const k of ["assist", "dialogue"] as const) {
      input(k).checked = opt[k];
      input(k).onchange = () => {
        opt[k] = input(k).checked;
        this.apply();
      };
    }
    for (const k of ["music", "sfx"] as const)
      el("#" + k).onclick = () => {
        this.audio.unlock();
        opt[k] = !opt[k];
        this.apply();
      };
    // Ensure iOS Safari unlocks/resumes AudioContext on any tap/touch/click gesture
    const unlockAudio = () => this.audio.unlock();
    window.addEventListener("touchstart", unlockAudio, { passive: true });
    window.addEventListener("touchend", unlockAudio, { passive: true });
    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("click", unlockAudio, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        this.audio.suspend();
        this.reset();
        if (
          s.phase === "playing" ||
          s.phase === "countdown" ||
          s.phase === "falling"
        )
          this.pause();
      }
    });
    window.addEventListener("pagehide", () => {
      this.audio.suspend();
      this.reset();
    });
    el("#start").onclick = () => {
      if (!opt.bossConfigured) this.openBossModal(true);
      else this.start();
    };
    el("#restart").onclick = () => this.start();
    el("#boss-chip").onclick = () => this.openBossModal(false);
    el("#edit-boss-opt").onclick = () => {
      this.options = false;
      this.openBossModal(false);
    };
    const setGenderChoice = (g: BossGender) => {
      opt.bossGender = g;
      el("#gender-male").classList.toggle("active", g === "male");
      el("#gender-female").classList.toggle("active", g === "female");
      this.scene.setBossGender(g);
    };
    el("#gender-male").onclick = () => setGenderChoice("male");
    el("#gender-female").onclick = () => setGenderChoice("female");
    el("#boss-save").onclick = () => {
      opt.bossName = input("boss-name").value.trim().slice(0, 24);
      opt.bossConfigured = true;
      this.bossModal = false;
      this.apply();
      if (this.pendingStart) {
        this.pendingStart = false;
        this.start();
      } else {
        this.screens();
      }
    };
    el("#boss-cancel").onclick = () => {
      this.bossModal = false;
      if (this.pendingStart) {
        this.pendingStart = false;
        opt.bossConfigured = true;
        this.apply();
        this.start();
      } else {
        this.screens();
      }
    };
    input("boss-name").addEventListener("keydown", (e) => {
      if (e.key === "Enter") el("#boss-save").click();
    });
    el("#retry").onclick = () => {
      this.audio.unlock();
      respawnAtCheckpoint(s);
      this.clear();
      this.screens();
    };
    el("#home").onclick = () => {
      Object.assign(s, createInitialState());
      this.clear();
      this.screens();
    };
    el("#pause").onclick = el("#resume").onclick = () => this.pause();
    el("#settings").onclick = () => {
      if (
        s.phase === "playing" ||
        s.phase === "countdown" ||
        s.phase === "falling"
      )
        this.pause();
      this.options = true;
      this.screens();
    };
    el("#done").onclick = () => {
      this.options = false;
      this.screens();
    };
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      if (document.activeElement?.tagName === "INPUT") {
        if (e.code === "Escape" && this.bossModal) el("#boss-cancel").click();
        return;
      }
      if (["Escape", "KeyP"].includes(e.code)) {
        if (this.bossModal) el("#boss-cancel").click();
        else if (this.options) el("#done").click();
        else this.pause();
      } else if (s.phase === "playing") this.keys.add(e.code);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    const canvas = el("#view");
    canvas.onpointerdown = (e) => {
      if (s.phase !== "playing" || this.drag || e.button !== 0) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      show("pad", true);
      el("#pad").style.left = e.clientX + "px";
      el("#pad").style.top = e.clientY + "px";
    };
    canvas.onpointermove = (e) => {
      if (this.drag?.id !== e.pointerId) return;
      this.steer = Math.max(-1, Math.min(1, (e.clientX - this.drag.x) / 65));
      this.brake = Math.min(1, Math.max(0, (e.clientY - this.drag.y) / 65));
      el("#pad i").style.translate =
        this.steer * 46 + "px " + this.brake * 46 + "px";
    };
    canvas.onpointerleave =
      canvas.onpointercancel =
      canvas.onpointerup =
      canvas.onlostpointercapture =
        (e) => {
          if (this.drag?.id === e.pointerId) this.reset();
        };
    window.addEventListener("blur", () => {
      this.audio.suspend();
      this.reset();
      if (
        s.phase === "playing" ||
        s.phase === "countdown" ||
        s.phase === "falling"
      )
        this.pause();
    });
    this.apply();
    this.screens();
  }
  private apply() {
    const o = this.settings;
    try {
      localStorage.setItem("bossrun-v1", JSON.stringify(o));
    } catch {}
    this.audio.setSfxEnabled(o.sfx);
    this.audio.setMusicEnabled(o.music);
    this.audio.setMusicVolume(o.volume);
    this.scene.setQuality(o.quality);
    this.scene.setBossGender(o.bossGender);
    for (const k of ["music", "sfx"] as const) {
      el("#" + k).classList.toggle("off", !o[k]);
      el("#" + k).setAttribute("aria-pressed", String(o[k]));
    }
    write("#sens", o.sensitivity + "%");
    write("#vol", o.volume + "%");
    const label = formatBossName(o);
    const upper = label.toUpperCase();
    write("#boss-label", upper);
    write("#bubble-who", `${upper} GỌI`);
    el("#boss-chip").innerHTML = o.bossConfigured
      ? `${o.bossGender === "female" ? "♀" : "♂"} <b>${label}</b> <span>✎ Sửa</span>`
      : `👤 Đặt tên &amp; giới tính Sếp <span>✎</span>`;
    el("#rule").innerHTML = o.assist
      ? `Hỗ trợ • ${label} té mất <b>3 tim</b>`
      : `Thử thách • ${label} té là thua`;
  }
  private openBossModal(andStart: boolean) {
    this.pendingStart = andStart;
    this.bossModal = true;
    input("boss-name").value = this.settings.bossName;
    el("#gender-male").classList.toggle(
      "active",
      this.settings.bossGender === "male",
    );
    el("#gender-female").classList.toggle(
      "active",
      this.settings.bossGender === "female",
    );
    write("#boss-save", andStart ? "LƯU & XUẤT PHÁT »" : "LƯU THÔNG TIN");
    write("#boss-cancel", andStart ? "BỎ QUA & CHƠI LUÔN" : "ĐÓNG");
    this.screens();
    window.setTimeout(() => input("boss-name").focus(), 40);
  }
  private reset() {
    this.keys.clear();
    this.drag = undefined;
    this.steer = this.brake = 0;
    show("pad", false);
    el("#pad i").style.translate = "";
  }
  private clear() {
    this.remaining = this.tipTime = this.quoteTime = 0;
    this.reset();
  }
  get input() {
    const down = (a: string, b: string) =>
      Number(this.keys.has(a) || this.keys.has(b));
    return {
      steer:
        this.steer || down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
      brake: this.brake || down("ArrowDown", "KeyS"),
    };
  }
  private start() {
    this.audio.unlock();
    this.clear();
    Object.assign(this.s, createInitialState(), { phase: "countdown" });
    this.remaining = 3;
    this.audio.playCountdown();
    this.tip("3", 1.1);
    this.screens();
  }
  private pause() {
    const s = this.s;
    if (s.phase === "paused")
      s.phase = this.pausedFall
        ? "falling"
        : this.remaining > 0
          ? "countdown"
          : "playing";
    else if (
      s.phase === "playing" ||
      s.phase === "countdown" ||
      s.phase === "falling"
    ) {
      this.pausedFall = s.phase === "falling";
      s.phase = "paused";
    }
    this.screens();
  }
  screens() {
    this.reset();
    const s = this.s,
      p = s.phase,
      active = p === "playing" || p === "countdown" || p === "falling",
      menu = p === "menu",
      win = p === "won";
    const mode = this.bossModal
      ? "options"
      : this.options
        ? "options"
        : win
          ? "won"
          : p === "lost"
            ? "lost"
            : "paused";
    const modalOpen = this.options || this.bossModal;
    const bossLabel = formatBossName(this.settings);
    el("#overlay").dataset.mode = mode;
    show("menu", menu);
    show("hud", active);
    show("pause", active);
    show("overlay", modalOpen || !(menu || active));
    show("tools", !modalOpen && (menu || active));
    show("boss-setup", this.bossModal);
    show("options", this.options && !this.bossModal);
    show("choices", !modalOpen);
    show("info", !modalOpen);
    show("summary", !modalOpen && !(menu || active));
    show("resume", p === "paused");
    show("retry", p === "lost");
    write(
      "#badge",
      this.bossModal
        ? "HỒ SƠ SẾP CỦA BẠN"
        : this.options
          ? "TÙY CHỈNH HỆ THỐNG"
          : win
            ? "ĐÚNG GIỜ HỌP • HOÀN HẢO"
            : p === "lost"
              ? "SỰ CỐ HÀNH LANG"
              : "NGHỈ GIẢI LAO",
    );
    write(
      "h2",
      this.bossModal
        ? "THÔNG TIN SẾP"
        : this.options
          ? "CÀI ĐẶT"
          : win
            ? "ĐÃ ĐẾN PHÒNG HỌP!"
            : p === "lost"
              ? "NHIỆM VỤ THẤT BẠI"
              : "TẠM DỪNG",
    );
    write(
      "#info",
      s.loseReason ||
        (win
          ? this.settings.dialogue
            ? pickDialogue("win", 0, this.settings.bossGender)
            : `Bạn đã đưa ${bossLabel} đến Phòng họp thành công!`
          : `${bossLabel} đang chờ bạn quay lại đường đua.`),
    );
    const f = FLOORS[getFloorForDistance(s.z).index];
    const done = Math.min(TOTAL_DISTANCE, Math.floor(s.z));
    const left = Math.max(0, Math.ceil(TOTAL_DISTANCE - s.z));
    write("#sum-dist", done + " m");
    write("#sum-time", clock(s.elapsed));
    write("#sum-hp", "♥".repeat(s.hp) + "♡".repeat(5 - s.hp));
    write("#sum-floor", "Tầng " + (f.index + 1) + " • " + f.name);
    write("#sum-left", left ? "Còn " + left + " m tới Phòng họp" : "Đã tới Phòng họp!");
    el("#sum-bar").style.width =
      Math.min(100, (s.z / TOTAL_DISTANCE) * 100) + "%";
  }
  tip(msg: string, duration = 1.2) {
    write("#tip", msg);
    this.tipTime = duration;
  }
  say(event: DialogueEvent, variant?: number) {
    write(
      "#quote",
      pickDialogue(
        event,
        variant ?? getFloorForDistance(this.s.z).index,
        this.settings.bossGender,
      ),
    );
    this.quoteTime = 2.45;
  }
  update(dt: number) {
    const s = this.s;
    show("rush", s.phase === "playing" && s.boost > 0);
    if (
      s.phase !== "playing" &&
      s.phase !== "countdown" &&
      s.phase !== "falling"
    )
      return;
    this.quoteTime -= dt;
    this.tipTime -= dt;
    if (s.phase === "countdown") {
      const n = Math.ceil(this.remaining);
      this.remaining = Math.max(0, this.remaining - dt);
      if (n !== Math.ceil(this.remaining)) {
        this.audio.playCountdown(!this.remaining);
        this.tip(this.remaining ? String(n - 1) : "CHẠY!", 1.05);
        if (!this.remaining) {
          s.phase = "playing";
          this.say("start");
        }
      }
    }
    write("#speed", String(Math.round(s.speed)));
    write("time", clock(s.elapsed));
    write("#distance", Math.ceil(TOTAL_DISTANCE - s.z) + " m");
    const f = FLOORS[getFloorForDistance(s.z).index];
    write("#floor", "Tầng " + (f.index + 1) + " • " + f.name);
    write("#hearts", "♥".repeat(s.hp) + "♡".repeat(5 - s.hp));
    el("#progress").style.width = (s.z / TOTAL_DISTANCE) * 100 + "%";
    show("tip", this.tipTime > 0);
    show(
      "bubble",
      this.settings.dialogue &&
        this.quoteTime > 0 &&
        !s.towWarning &&
        s.phase !== "falling",
    );
    const flying = s.front.flying || s.rear.flying;
    show("danger", s.phase === "playing" && (s.wobble > 0.36 || flying));
    show("tow", s.towWarning || flying);
    write("#tow", flying ? "ĐANG BAY • GIỮ THẲNG" : "GHẾ ĐANG CHAO");
    el("#danger").classList.toggle("critical", s.towWarning);
    el("#tip").classList.toggle(
      "impact",
      s.phase === "falling" || s.impact > 0,
    );
    el("#balance").style.width = s.wobble * 100 + "%";
  }
}
