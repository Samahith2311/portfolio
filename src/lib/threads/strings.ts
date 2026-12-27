import { THREADS } from './shapes.ts';

const STIFFNESS = 240;
/** Low when let go, so a thread swings a few times. High while it is held. */
const LOOSE = 7;
const HELD = 26;

/**
 * Lets the hanging threads bend. Each one is a spring that remembers how far it
 * is pushed aside and at what height. They are fixed at the top, under my name.
 */
export class Strings {
  private readonly push = new Float32Array(THREADS);
  private readonly speed = new Float32Array(THREADS);
  private readonly height = new Float32Array(THREADS);
  private readonly goal = new Float32Array(THREADS);
  /** Seconds until a wave reaches each thread. */
  private readonly wait = new Float32Array(THREADS).fill(-1);
  private top = 0;
  private spread = 100;
  private reach = 60;

  /** `slot` is the distance between two threads. */
  fit(top: number, bottom: number, slot: number) {
    this.top = top;
    this.spread = Math.max(60, (bottom - top) * 0.2);
    this.reach = Math.min(110, slot * 3.4);
  }

  /** Something is among the threads: those within reach lean away from it. */
  hold(x: number, y: number, across: (thread: number) => number) {
    for (let i = 0; i < THREADS; i++) {
      const away = across(i) - x;
      const near = Math.max(0, 1 - Math.abs(away) / this.reach);
      this.goal[i] = (away < 0 ? -1 : 1) * near * this.reach * 0.6;
      if (near) this.height[i] = Math.abs(this.push[i]) < 1 ? y : this.height[i] + (y - this.height[i]) * 0.35;
    }
  }

  release() {
    this.goal.fill(0);
  }

  /** One touch: the threads around it are knocked aside once and swing back. */
  pluck(x: number, y: number, across: (thread: number) => number) {
    for (let i = 0; i < THREADS; i++) {
      const away = across(i) - x;
      const near = Math.max(0, 1 - Math.abs(away) / (this.reach * 1.6));
      if (!near) continue;
      this.height[i] = y;
      this.speed[i] += (away < 0 ? -1 : 1) * near * this.reach * 9;
    }
  }

  /** A wave that starts at `x` and moves out through all of the threads. */
  wave(x: number, y: number, across: (thread: number) => number, pixelsPerSecond: number) {
    for (let i = 0; i < THREADS; i++) {
      this.wait[i] = Math.abs(across(i) - x) / pixelsPerSecond;
      this.height[i] = y;
    }
    this.direction = x > across(THREADS / 2) ? -1 : 1;
  }
  private direction = 1;

  /** Moves everything on. False once all threads hang still. */
  step(seconds: number): boolean {
    let moving = false;
    for (let i = 0; i < THREADS; i++) {
      if (this.wait[i] >= 0) {
        this.wait[i] -= seconds;
        if (this.wait[i] < 0) this.speed[i] += this.direction * this.reach * 4;
        moving = true;
      }
      /* Two short steps stay steady where one long one would overshoot. */
      for (let n = 0; n < 2; n++) {
        const dt = seconds / 2;
        this.speed[i] += ((this.goal[i] - this.push[i]) * STIFFNESS - this.speed[i] * (this.goal[i] ? HELD : LOOSE)) * dt;
        this.push[i] += this.speed[i] * dt;
      }
      if (Math.abs(this.goal[i] - this.push[i]) > 0.15 || Math.abs(this.speed[i]) > 3) moving = true;
      else this.push[i] = this.goal[i];
    }
    return moving;
  }

  isBent = (thread: number) => Math.abs(this.push[thread]) > 0.1;

  /** How far aside a thread is at a height. */
  aside = (thread: number, y: number) => {
    const off = (y - this.height[thread]) / this.spread;
    return this.push[thread] * Math.min(1, Math.max(0, (y - this.top) / 70)) * Math.exp(-off * off);
  };
}
