/** Seconds: the word closes, then after the pull the dot of "ن" hops down, rolls along the rail, comes back and hops home. */
const GATHER = 0.45;
const PULL = 1.05;
const HOP = 0.3;
const ROLL = 0.95;
const BACK = 0.85;
const HOME = 0.34;

type Garment = {
  layers: HTMLElement[];
  tag: HTMLElement;
  slot: HTMLElement;
  /** How far the garment hangs from the right end of the rail. */
  distance: number;
  angle: number;
  spin: number;
  x: number | null;
  speed: number;
};

const HANGING_STILL = { angle: 0, spin: 0, x: null, speed: 0 };

const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));
const between01 = (value: number) => Math.max(0, Math.min(1, value));
const easeInOut = (u: number) => 0.5 - Math.cos(Math.PI * u) / 2;
/** An underdamped spring from 0 to 1. */
const spring = (t: number) =>
  t <= 0 ? 0 : 1 - Math.exp(-5.2 * t) * (Math.cos(4.4 * t) + 1.18 * Math.sin(4.4 * t));

/**
 * The movement of the hero. The page's own markup is the finished picture; this
 * only moves parts away from it and lets them come back, so without JavaScript,
 * with reduced motion, or after an error the hero is simply complete.
 *
 * Opening: the rail closes into the plain word "انرژی", springs open and pulls
 * the clothes out with it. Each garment is a pendulum driven by its own
 * acceleration along the rail.
 */
export class RailShow {
  private readonly stop = new AbortController();
  private readonly calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly part: Record<"track" | "span" | "head" | "bar" | "tail" | "ball" | "dots", HTMLElement>;
  private garments: Garment[] = [];
  private kind: "open" | "change" | null = null;
  private raf = 0;
  private time = 0;
  private last: number | null = null;
  /** Width of the open rail and the size of one font unit, in pixels. */
  private width = 0;
  private unit = 0;
  private small = false;
  private headShown = false;
  private spread = false;
  private knock = 0;
  private knocked = false;
  private ballX: number | null = null;
  private pointerX: number | null = null;
  private scrollX = 0;

  constructor(private readonly root: HTMLElement) {
    const find = (name: string) => root.querySelector<HTMLElement>(`[data-rail="${name}"]`)!;
    this.part = {
      track: find("track"),
      span: find("span"),
      head: find("head"),
      bar: find("bar"),
      tail: find("tail"),
      ball: find("ball"),
      dots: find("dots"),
    };
    const { signal } = this.stop;
    this.calm.addEventListener("change", () => this.calm.matches && this.rest(), { signal });
    this.part.track.addEventListener("pointermove", (e) => this.pointerMoved(e.clientX), { signal });
    this.part.track.addEventListener("pointerleave", () => (this.pointerX = null), { signal });
    this.part.track.addEventListener("scroll", () => this.scrolled(), { signal, passive: true });
    root.querySelectorAll('[data-rail="letters"]').forEach((letters) => {
      letters.addEventListener("click", () => this.kind !== "open" && this.open(), { signal });
    });
  }

  destroy() {
    this.stop.abort();
    this.rest();
  }

  open() {
    this.play("open");
  }

  /** The clothes changed: the new ones run out along the rail. */
  rehang() {
    this.part.track.scrollLeft = 0;
    this.play(this.kind === "open" && this.time < GATHER ? "open" : "change");
  }

  private play(kind: "open" | "change") {
    this.rest();
    if (this.calm.matches) return;
    this.kind = kind;
    this.time = 0;
    this.headShown = this.spread = this.knocked = false;
    this.knock = 0;
    this.ballX = null;
    this.garments = [];
    this.wake();
  }

  private rest() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.kind = null;
    this.clearStyles(true);
    this.garments = [];
  }

  private clearStyles(withLayers: boolean) {
    const { head, bar, tail, ball, dots } = this.part;
    const parts = [head, bar, tail, ball, dots, ...this.garments.map((g) => g.tag)];
    if (withLayers) parts.push(...this.garments.flatMap((g) => g.layers));
    parts.forEach((el) => {
      el.style.transform = "";
      el.style.opacity = "";
    });
  }

  private wake() {
    if (this.raf || this.calm.matches) return;
    this.width = this.part.span.offsetWidth;
    const thick = this.part.bar.offsetHeight;
    this.unit = thick / 310;
    this.small = thick < 30;
    this.garments = [...this.root.querySelectorAll<HTMLElement>('[data-rail="slot"]')].map((slot, i) => ({
      ...(this.garments[i] ?? HANGING_STILL),
      slot,
      layers: [...slot.querySelectorAll<HTMLElement>('[data-rail="swing"]')],
      tag: slot.querySelector<HTMLElement>('[data-rail="tag"]')!,
      distance: this.width - slot.offsetLeft - slot.offsetWidth / 2,
    }));
    this.last = null;
    this.raf = requestAnimationFrame((now) => this.frame(now));
  }

  /** How far the rail is open, from 0 (the plain word) to 1. */
  private openness(hold: number): number {
    if (this.kind === null) return 1;
    if (this.kind === "change") return spring(this.time);
    if (this.time < GATHER) return 1 - easeInOut(this.time / GATHER);
    return spring(this.time - GATHER - hold);
  }

  private frame(now: number) {
    const dt = Math.min(0.034, this.last === null ? 0.016 : (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    const hold = this.small ? 0.55 : 0.3;
    const start = this.kind === "open" ? GATHER + hold : 0;
    const open = this.openness(hold);

    if (this.kind === "open") this.moveWord(open, this.time > start);
    const roll = this.kind ? this.rollDot(this.time - start - PULL) : null;

    let unrest = 0;
    for (const g of this.garments) unrest = Math.max(unrest, this.moveGarment(g, open, roll, dt));

    this.knock *= Math.exp(-5 * dt);
    const jump = this.unit * 190 * Math.abs(Math.sin(this.time * 13)) * this.knock;
    this.part.dots.style.transform = this.knock > 0.02 ? `translateY(${-jump}px)` : "";

    const over = !this.kind || this.time > start + PULL + HOP + ROLL + BACK + HOME;
    if (over && unrest < 0.02) return this.rest();
    if (over && this.kind) {
      // The show is over, but the clothes may still swing: from here the pointer can move them.
      this.kind = null;
      this.clearStyles(false);
    }
    this.raf = requestAnimationFrame((next) => this.frame(next));
  }

  private moveWord(open: number, opening: boolean) {
    const { bar, tail, head } = this.part;
    bar.style.transform = `scaleX(${Math.max(0.001, open)})`;
    tail.style.transform = `translateX(${(1 - open) * this.width}px)`;
    // The headline is only there while "ر" is clear of the space above the rail.
    const room = this.width * open - head.offsetWidth - this.unit * 740;
    if (opening && room > 0) this.headShown = true;
    head.style.opacity = this.headShown ? "1" : String(between01(room / 60 + 1));
  }

  private moveGarment(g: Garment, open: number, roll: { x: number; from: number } | null, dt: number): number {
    const x = -g.distance * open;
    let push = 0;
    if (g.x !== null) {
      const speed = (x - g.x) / dt;
      push = limit((speed - g.speed) / dt / (this.small ? 160 : 250), 34);
      g.speed = speed;
    }
    g.x = x;
    // The rolling dot brushes past.
    if (roll && roll.x !== roll.from && (roll.x + g.distance) * (roll.from + g.distance) <= 0) {
      g.spin += roll.x < roll.from ? 2.3 : -2.3;
    }
    for (let step = 0; step < 4; step++) {
      g.spin += ((-42 * g.angle - 2.1 * g.spin + push) * dt) / 4;
      g.angle += (g.spin * dt) / 4;
    }
    g.angle = limit(g.angle, 0.62);

    const shift = (1 - open) * g.distance;
    for (const layer of g.layers) {
      layer.style.transform = `translateX(${shift}px) rotate(${g.angle}rad)`;
      layer.style.opacity = this.kind ? String(between01(open * 5)) : "";
    }
    if (this.kind) {
      // Bunched together the names would be unreadable, so they wait until the clothes have spread out.
      if (open > 0.95 && (this.kind === "change" || this.time > GATHER)) this.spread = true;
      g.tag.style.transform = `translateX(${shift}px)`;
      g.tag.style.opacity = this.spread ? "1" : String(between01((open - 0.7) * 4));
    }
    return Math.abs(g.angle) * 6 + Math.abs(g.spin);
  }

  /** The dot of "ن" drops onto the rail, rolls past the clothes, bounces off "ر" and hops home. */
  private rollDot(t: number): { x: number; from: number } | null {
    const radius = 170 * this.unit;
    const home = 255 * this.unit;
    const near = radius * 0.2;
    const far = -(this.width - radius * 0.4);
    const floor = 831 * this.unit - radius;
    const hop = (u: number, height: number) => -4 * u * (1 - u) * height;
    let x = home;
    let y = 0;
    if (t > 0 && t < HOP) {
      const u = t / HOP;
      x = home + (near - home) * u;
      y = floor * u * u + hop(u, 90 * this.unit);
    } else if (t >= HOP && t < HOP + ROLL) {
      const u = (t - HOP) / ROLL;
      x = near + (far - near) * easeInOut(u);
      y = floor + (u < 0.3 ? hop(u / 0.3, 55 * this.unit) : 0);
    } else if (t >= HOP + ROLL && t < HOP + ROLL + BACK) {
      const u = (t - HOP - ROLL) / BACK;
      x = far + (near - far) * easeInOut(u);
      y = floor;
      if (!this.knocked) {
        this.knocked = true;
        this.knock = 1;
      }
    } else if (t >= HOP + ROLL + BACK && t < HOP + ROLL + BACK + HOME) {
      const u = (t - HOP - ROLL - BACK) / HOME;
      x = near + (home - near) * u;
      y = floor * (1 - u) * (1 - u) + hop(u, 200 * this.unit);
    }
    this.part.ball.style.transform = `translate(${x - home}px, ${y}px)`;
    const from = this.ballX ?? x;
    this.ballX = x;
    return { x, from };
  }

  private nudge(index: number, spin: number) {
    this.wake();
    const garment = this.garments[index];
    if (garment) garment.spin = limit(garment.spin + spin, 7);
  }

  private pointerMoved(x: number) {
    const was = this.pointerX;
    this.pointerX = x;
    if (was === null || was === x || this.kind) return;
    this.root.querySelectorAll('[data-rail="slot"]').forEach((slot, i) => {
      const box = slot.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      if ((was - middle) * (x - middle) <= 0) this.nudge(i, limit((was - x) * 0.16, 3.4));
    });
  }

  private scrolled() {
    const moved = this.part.track.scrollLeft - this.scrollX;
    this.scrollX = this.part.track.scrollLeft;
    if (this.kind || !moved) return;
    this.root.querySelectorAll('[data-rail="slot"]').forEach((_, i) => this.nudge(i, limit(moved * -0.05, 1.2)));
  }
}
