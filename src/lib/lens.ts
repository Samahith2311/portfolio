import { messages } from '../data/messages.ts';
import { projects } from '../data/projects.ts';

const COUNT = messages.length;
const SWEEP_MS = 4200;

/** One lane per project that has messages, oldest on the left. */
const lanes = [...projects].reverse().filter((p) => messages.some(([, id]) => id === p.id)).map((p) => {
  const at = messages.flatMap(([, id], i) => (id === p.id ? [i] : []));
  return { id: p.id, first: at[0], last: at[at.length - 1] };
});
const laneOf = new Map(lanes.map(({ id }, i) => [id, i]));

export interface LensStyle {
  ink: string;
  soft: string;
  font: (weight: number, size: number) => string;
}

/**
 * Every commit message on one screen. The lines near the lens are set large
 * enough to read, and the branches beside them stretch to match.
 */
export class CommitLens {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly y = new Float32Array(COUNT);
  private readonly size = new Float32Array(COUNT);
  private style!: LensStyle;
  private width = 0;
  private height = 0;
  private ratio = 1;
  private focus: number;
  private goal: number;
  private sweepFrom = 0;
  private frame = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly rest: number,
    private readonly calm: MediaQueryList,
    private readonly onFocus: (index: number) => void,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.focus = this.goal = rest;
  }

  resize(style: LensStyle) {
    this.style = style;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.ratio);
    this.canvas.height = Math.round(this.height * this.ratio);
    this.wake();
  }

  /** Read through from the first commit once, then stop at the resting line. */
  sweep() {
    if (this.calm.matches) return;
    this.sweepFrom = performance.now();
    this.wake();
  }

  moveTo(index: number) {
    this.sweepFrom = 0;
    this.goal = Math.max(0, Math.min(COUNT - 1, index));
    this.wake();
  }

  moveToY(y: number) {
    this.moveTo((y / this.height) * COUNT - 0.5);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
  }

  private wake() {
    if (!this.frame) this.frame = requestAnimationFrame(this.step);
  }

  private step = (now: number) => {
    this.frame = 0;
    if (this.sweepFrom) {
      const t = Math.min(1, Math.max(0, (now - this.sweepFrom) / SWEEP_MS));
      this.focus = this.goal = this.rest * (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
      if (t === 1) this.sweepFrom = 0;
    } else {
      this.focus += (this.goal - this.focus) * (this.calm.matches ? 1 : 0.2);
    }
    this.paint();
    this.onFocus(Math.round(this.focus));
    if (this.sweepFrom || Math.abs(this.goal - this.focus) > 0.003) this.wake();
  };

  /** Share out the height: a bell of tall rows around the focus, thin rows everywhere else. */
  private spread(tallest: number, reach: number) {
    const bell = (i: number) => {
      const d = Math.abs(i - this.focus) / reach;
      return d < 1 ? ((Math.cos(d * Math.PI) + 1) / 2) ** 1.6 : 0;
    };
    let extra = 0;
    for (let i = 0; i < COUNT; i++) extra += bell(i);
    const thin = (this.height - extra * tallest) / COUNT;
    let y = 0;
    for (let i = 0; i < COUNT; i++) {
      this.size[i] = thin + bell(i) * tallest;
      this.y[i] = y + this.size[i] / 2;
      y += this.size[i];
    }
  }

  private paint() {
    const { ctx, y, size, width, style } = this;
    if (!width) return;
    const small = width < 700;
    this.spread(small ? 34 : 58, small ? 4.5 : 5.5);
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.clearRect(0, 0, width, this.height);
    ctx.textBaseline = 'middle';

    const lane = small ? 3.6 : 9;
    const textX = lanes.length * lane + (small ? 14 : 28);
    const x = (i: number) => 5 + Math.max(0, i) * lane;
    const near = Math.round(this.focus);
    const active = messages[near][1];

    lanes.forEach(({ id, first, last }, i) => {
      const from = first ? y[first - 1] : 0;
      ctx.strokeStyle = id === active ? style.ink : style.soft;
      ctx.lineWidth = id === active ? 2.5 : 1.25;
      ctx.globalAlpha = id === active ? 1 : 0.7;
      ctx.beginPath();
      ctx.moveTo(x(i - 1), from);
      ctx.bezierCurveTo(x(i - 1), y[first], x(i), from, x(i), y[first]);
      ctx.lineTo(x(i), y[last]);
      ctx.stroke();
    });

    const fit = (text: string, want: number, weight: number) => {
      ctx.font = style.font(weight, want);
      return Math.min(want, (want * (width - textX)) / ctx.measureText(text).width);
    };
    /* The line in focus sets the ceiling, so its neighbours always stay smaller. */
    const top = fit(messages[near][2], small ? 26 : 42, 600);
    messages.forEach(([, id, text], i) => {
      const at = x(laneOf.get(id)!);
      const on = i === near;
      ctx.globalAlpha = 1;
      ctx.fillStyle = id === active ? style.ink : style.soft;
      ctx.beginPath();
      ctx.arc(at, y[i], Math.min(small ? 3.6 : 6, 1.3 + size[i] * 0.09), 0, 7);
      ctx.fill();
      const want = on ? top : fit(text, Math.min(Math.max(2.2, size[i] * 0.8), top * Math.max(0.3, 0.8 - 0.13 * (Math.abs(i - near) - 1))), 400);
      ctx.font = style.font(on ? 600 : 400, want);
      ctx.fillStyle = on ? style.ink : style.soft;
      ctx.globalAlpha = on ? 1 : Math.min(1, 0.6 + size[i] * 0.012);
      ctx.fillText(text, textX, y[i]);
    });
    ctx.globalAlpha = 1;
  }
}
