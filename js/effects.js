export class BoardEffects {
  constructor(canvas) {
    this.canvas = canvas;
    this.board = canvas.closest(".duel-board");
    this.context = canvas.getContext("2d");
    if (!this.context) throw new Error("Não foi possível iniciar os efeitos do tabuleiro.");

    this.particles = [];
    this.shakeTimer = null;
    this.resize = this.resize.bind(this);
    this.animate = this.animate.bind(this);
    window.addEventListener("resize", this.resize);
    this.resize();
    this.frame = window.requestAnimationFrame(this.animate);
  }

  resize() {
    const bounds = this.canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(bounds.width * ratio);
    this.canvas.height = Math.round(bounds.height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.width = bounds.width;
    this.height = bounds.height;
  }

  burst(kind = "leaves") {
    if (kind === "impact") {
      this.board.classList.remove("screen-shake");
      void this.board.offsetWidth;
      this.board.classList.add("screen-shake");
      window.clearTimeout(this.shakeTimer);
      this.shakeTimer = window.setTimeout(() => {
        this.board.classList.remove("screen-shake");
      }, 420);
    }

    const count = kind === "impact" ? 22 : 14;
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 2.2;
      this.particles.push({
        kind,
        x: this.width / 2 + (Math.random() - 0.5) * 90,
        y: this.height / 2 + (Math.random() - 0.5) * 35,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.7,
        life: 45 + Math.random() * 30,
        maxLife: 75,
        rotation: Math.random() * Math.PI * 2,
        size: 2 + Math.random() * 5
      });
    }
  }

  animate() {
    const context = this.context;
    context.clearRect(0, 0, this.width, this.height);

    this.particles = this.particles.filter((particle) => particle.life > 0);
    this.particles.forEach((particle) => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += 0.025;
      particle.rotation += 0.045;
      particle.life -= 1;

      context.save();
      context.globalAlpha = Math.min(1, particle.life / particle.maxLife);
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.fillStyle = particle.kind === "impact" ? "#f5d477" : "#91b869";
      if (particle.kind === "spark") {
        context.beginPath();
        context.arc(0, 0, particle.size, 0, Math.PI * 2);
        context.fill();
      } else {
        context.beginPath();
        context.ellipse(0, 0, particle.size * 1.4, particle.size * 0.55, 0, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    });

    this.frame = window.requestAnimationFrame(this.animate);
  }

  destroy() {
    window.cancelAnimationFrame(this.frame);
    window.clearTimeout(this.shakeTimer);
    window.removeEventListener("resize", this.resize);
  }
}
