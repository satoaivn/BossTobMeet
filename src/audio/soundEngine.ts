// 1-sample silent WAV data URI used to switch iOS Safari into the media playback audio session
// so game audio works even when the iPhone hardware mute/silent switch is enabled.
const SILENT_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

type AudioSessionLike = { type?: string };

export class SoundEngine {
  private ctx?: AudioContext;
  private fx!: GainNode;
  private music!: GainNode;
  private wheel!: GainNode;
  private filter!: BiquadFilterNode;
  private htmlAudio?: HTMLAudioElement;
  private sfx = true;
  private enabled = true;
  private volume = 30;
  private beat = 0;
  private next = 0;

  private activateIosAudioSession() {
    // iOS 17+ Safari AudioSession API: request playback session so mute switch doesn't silence game.
    try {
      const nav = navigator as Navigator & { audioSession?: AudioSessionLike };
      if (nav.audioSession && nav.audioSession.type !== "playback") {
        nav.audioSession.type = "playback";
      }
    } catch {}

    // iOS 14–16 & WebKit fallback: trigger a tiny silent <audio> inside the user gesture.
    try {
      if (!this.htmlAudio) {
        const a = new Audio(SILENT_WAV);
        a.setAttribute("playsinline", "");
        a.preload = "auto";
        a.volume = 0.001;
        this.htmlAudio = a;
      }
      const p = this.htmlAudio.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {}
  }

  unlock() {
    this.activateIosAudioSession();
    const Ctx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;

    if (!this.ctx) {
      const c = (this.ctx = new Ctx());
      this.fx = c.createGain();
      this.music = c.createGain();
      this.wheel = c.createGain();
      this.fx.connect(c.destination);
      this.music.connect(c.destination);
      this.wheel.gain.value = 0;
      const buffer = c.createBuffer(1, c.sampleRate, c.sampleRate),
        data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = c.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      this.filter = c.createBiquadFilter();
      noise.connect(this.filter).connect(this.wheel).connect(this.fx);
      noise.start(0);
      this.apply();
    }

    const c = this.ctx;
    if (c.state !== "running") {
      // Kick WebKit AudioContext with a 1-sample silent buffer inside the gesture handler.
      try {
        const ping = c.createBufferSource();
        ping.buffer = c.createBuffer(1, 1, 22050);
        ping.connect(c.destination);
        ping.start(0);
        ping.onended = () => ping.disconnect();
      } catch {}
      void c.resume().catch(() => {});
    }
  }

  private apply() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.fx.gain.setValueAtTime(this.sfx ? 0.65 : 0, t);
    this.music.gain.setValueAtTime(this.enabled ? this.volume / 100 : 0, t);
  }
  setSfxEnabled(v: boolean) {
    this.sfx = v;
    this.apply();
  }
  setMusicEnabled(v: boolean) {
    this.enabled = v;
    this.apply();
  }
  setMusicVolume(v: number) {
    this.volume = v;
    this.apply();
  }
  private note(
    hz: number,
    length = 0.15,
    end = hz,
    delay = 0,
    type: OscillatorType = "sine",
    music = false,
  ) {
    const c = this.ctx;
    if (!c || !(music ? this.enabled : this.sfx)) return;
    if (c.state !== "running") {
      if (music) return;
      void c.resume().catch(() => {});
    }
    const o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + length);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(music ? this.music : this.fx);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
    o.start(t);
    o.stop(t + length);
  }
  playCountdown(final = false) {
    this.note(final ? 1046 : 523, final ? 0.5 : 0.23);
  }
  playHit() {
    this.note(155, 0.24, 30, 0, "sawtooth");
    this.note(1040, 0.12, 230, 0.018, "triangle");
    this.note(206, 0.27, 48, 0.07);
  }
  playJump() {
    this.note(130, 0.28, 545, 0, "triangle");
    this.note(300, 0.34, 750, 0.035);
  }
  playLanding() {
    this.note(141, 0.31, 35);
    this.note(215, 0.13, 69, 0.067, "triangle");
  }
  playFall() {
    this.note(700, 0.7, 70, 0, "triangle");
  }
  playBoost() {
    this.note(180, 0.6, 1400, 0, "triangle");
  }
  playHeal() {
    [587, 784, 1046].forEach((n, i) =>
      this.note(n, 0.22, n * 1.04, i * 0.065, "triangle"),
    );
  }
  playNearMiss() {
    this.note(1200, 0.18, 320);
  }
  playElevatorDing() {
    this.note(988, 0.48);
    this.note(784, 0.6, 784, 0.17);
  }
  playWin() {
    [523, 659, 784, 1046].forEach((n, i) => this.note(n, 0.9, n, i * 0.12));
  }
  updateLoop(ratio: number, braking: boolean, playing: boolean) {
    const c = this.ctx;
    if (!c || c.state !== "running") return;
    this.wheel.gain.setTargetAtTime(
      playing ? ratio * (braking ? 0.19 : 0.09) : 0,
      c.currentTime,
      0.04,
    );
    this.filter.frequency.value = braking ? 2600 : 220 + ratio * 540;
    if (!playing || !this.enabled || c.currentTime < this.next) return;
    const i = this.beat++ % 16;
    this.next = c.currentTime + 0.155;
    if (i % 2 === 0)
      this.note(
        [131, 110, 87, 98][i >> 2],
        0.28,
        undefined,
        0,
        "triangle",
        true,
      );
    const n = [
      523, 659, 0, 784, 880, 0, 659, 523, 698, 0, 880, 698, 784, 587, 0, 494,
    ][i];
    if (n) this.note(n, 0.19, n, 0, "sine", true);
  }
  suspend() {
    this.htmlAudio?.pause();
    const c = this.ctx;
    if (!c) return;
    try {
      this.wheel.gain.setValueAtTime(0, c.currentTime);
    } catch {}
    if (c.state === "running") {
      void c.suspend().catch(() => {});
    }
  }
  dispose() {
    this.htmlAudio?.pause();
    this.htmlAudio = undefined;
    void this.ctx?.close();
    this.ctx = undefined;
  }
}
