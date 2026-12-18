interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  aspect: number;
  color: string;
  angle: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  life: number;
  maxLife: number;
}

const COLORS = [
  "#ffcf25",
  "#ef4925",
  "#ff6171",
  "#49e2ff",
  "#5ce68a",
  "#ffffff",
  "#ff9e2c",
];

export class ConfettiBurst {
  private ctx: CanvasRenderingContext2D;
  private pieces: ConfettiPiece[] = [];
  private active = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  launch(count = 110) {
    this.resize();
    this.pieces = [];
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < count; i++) {
      const origin = i % 3;
      const startX =
        origin === 0
          ? w * (0.1 + Math.random() * 0.2)
          : origin === 1
            ? w * (0.35 + Math.random() * 0.3)
            : w * (0.7 + Math.random() * 0.2);
      const startY = -12 - Math.random() * h * 0.22;
      this.pieces.push({
        x: startX,
        y: startY,
        vx: (Math.random() - 0.5) * 260,
        vy: 140 + Math.random() * 260,
        size: 7 + Math.random() * 7,
        aspect: 0.45 + Math.random() * 0.45,
        color: COLORS[i % COLORS.length],
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 10,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: 4 + Math.random() * 6,
        life: 0,
        maxLife: 3.4 + Math.random() * 1.8,
      });
    }
    this.active = true;
    this.canvas.hidden = false;
  }

  stop() {
    if (!this.active && this.pieces.length === 0) return;
    this.active = false;
    this.pieces = [];
    this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    this.canvas.hidden = true;
  }

  update(dt: number) {
    if (!this.active) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    let alive = 0;
    for (const p of this.pieces) {
      p.life += dt;
      if (p.life >= p.maxLife || p.y > h + 30) continue;
      alive++;
      p.vy += 320 * dt;
      p.vx *= Math.max(0, 1 - 0.85 * dt);
      p.x += (p.vx + Math.sin(p.life * 4 + p.tilt) * 32) * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      p.tilt += p.tiltSpeed * dt;

      const fade =
        p.life > p.maxLife - 0.7 ? Math.max(0, (p.maxLife - p.life) / 0.7) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.scale(1, Math.cos(p.tilt));
      ctx.fillStyle = p.color;
      ctx.fillRect(
        -p.size / 2,
        (-p.size * p.aspect) / 2,
        p.size,
        p.size * p.aspect,
      );
      ctx.restore();
    }

    if (alive === 0) this.stop();
  }
}
