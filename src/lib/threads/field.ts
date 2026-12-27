import { projects } from '../../data/projects.ts';
import { commits } from './commits.ts';
import { commitGraph, dayRow, emptyCurves, HANDSHAKE, SAMPLES, THREADS, weave, type CommitGraph, type Curves } from './shapes.ts';
import { recordSort, shuffled, type Algorithm, type SortRun } from './sorts.ts';

const SORT_SECONDS = 5.2;
const GROW_SECONDS = 3.6;
const MORPH_SECONDS = 1.5;
const GATHER_SECONDS = 0.75;
/** Time to read the name, and for the browser to get the first frame on screen. */
const HOLD_MS = 900;

type Phase = 'opening' | 'idle' | 'gather' | 'sort' | 'grow' | 'morph';

/** Boxes in canvas pixels that the drawing has to stay clear of or line up with. */
export interface FieldLayout {
  margin: number;
  sortTop: number;
  graphTop: number;
  intro: { right: number; bottom: number };
  name: { text: string; font: (size: number) => string; size: number; left: number; baseline: number; capTop: number };
  labelFont: (weight: number, size: number) => string;
}

/** The piece of a thread that one commit stands for, in canvas pixels. */
export interface Tile {
  x: number;
  top: number;
  bottom: number;
  width: number;
}

export interface FieldEvents {
  onReady(): void;
  onProgress(comparisons: number, moves: number): void;
  /** The picked thread moved, so anything anchored to it should follow. */
  onAnchor(x: number, y: number): void;
}

interface Palette {
  line: string;
  ink: string;
  accent: string;
}

/** Projects by size, Handshake first. Labels are handed out in this order until space runs out. */
const labelOrder = projects.map((_, id) => id).sort((a, b) => Number(b === HANDSHAKE) - Number(a === HANDSHAKE) || projects[b].commits - projects[a].commits);
const heaviest = Math.max(...projects.map((p) => p.commits));

/**
 * The hero drawing: one thread per project. In light the threads show a sort,
 * in dark the commit graph. Both are the same lines, so changing theme moves
 * them from one shape to the other.
 */
export class ThreadField {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly shown = { x: emptyCurves(), width: emptyCurves() };
  private woven: Curves = emptyCurves();
  private graph: CommitGraph = commitGraph(38, 2, 6);
  private run: SortRun = { states: [[]], comparisons: 0, moves: 0 };
  private layout!: FieldLayout;
  private palette: Palette = { line: '', ink: '', accent: '' };
  private name = document.createElement('canvas');
  /** A bitmap of the name once it is ready. Drawing from the canvas itself copies it every time. */
  private nameImage: CanvasImageSource = this.name;
  private nameVersion = 0;
  private width = 0;
  private height = 0;
  private ratio = 1;
  private slot = 0;
  private top = 0;
  private phase: Phase = 'idle';
  private clock = 0;
  private pen = 1;
  private grown = 1;
  private labels = 0;
  private dim = 0;
  private picked: number | null = null;
  private pointerY = 0;
  private labelWidths = new Map<number, number>();
  private labelBoxes: { id: number; left: number; right: number; top: number; bottom: number }[] = [];
  private counted = -1;
  private frame = 0;
  private last = 0;
  private visible = true;
  private started = false;
  private hold: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private dark: boolean,
    private readonly calm: MediaQueryList,
    private readonly events: FieldEvents,
    /** Leave the threads out until the opening has put them there. */
    private readonly waitForOpening = false,
  ) {
    this.ctx = canvas.getContext('2d')!;
  }

  /* ---------- controls ---------- */

  resize(layout: FieldLayout, palette: Palette) {
    if (!this.canvas.clientWidth || !this.canvas.clientHeight || layout.name.size < 1) return;
    this.layout = layout;
    this.palette = palette;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.ratio);
    this.canvas.height = Math.round(this.height * this.ratio);
    this.slot = (this.width - layout.margin * 2) / THREADS;
    this.graph = commitGraph(this.slot, this.small ? 1.4 : 2, this.small ? 4.5 : 7);
    this.labelWidths.clear();
    this.drawName();
    if (!this.started) return this.start();
    if (this.phase !== 'morph') this.top = this.restingTop;
    if (this.hold) this.paint();
    this.wake();
  }

  setTheme(dark: boolean) {
    if (dark === this.dark) return;
    this.release();
    this.dark = dark;
    this.picked = null;
    this.pen = this.grown = 1;
    if (!this.run.moves) this.plan('quick');
    this.enter(this.calm.matches ? 'idle' : 'morph', MORPH_SECONDS);
  }

  sort(algorithm: Algorithm) {
    this.release();
    this.plan(algorithm);
    this.picked = null;
    this.pen = this.calm.matches ? 1 : 0;
    this.enter(this.calm.matches ? 'idle' : 'gather', GATHER_SECONDS);
  }

  pick(id: number | null, y = this.nameTop - 72) {
    if (id !== null) this.release();
    this.picked = id;
    this.pointerY = y;
    this.wake();
  }

  /** The thread whose label or line is nearest to a point, or null when the point is off the drawing. */
  threadAt(x: number, y: number): number | null {
    if (y < this.top - 28 || this.phase === 'morph' || this.phase === 'opening') return null;
    const label = this.labelBoxes.find((box) => x > box.left && x < box.right && y > box.top && y < box.bottom);
    if (label) return label.id;
    const s = this.sampleAt(y);
    const slot = (x - this.layout.margin) / this.slot - 0.5;
    let best: number | null = null;
    let distance = this.small ? Infinity : 1.5;
    for (let id = 0; id < THREADS; id++) {
      if (this.shown.width[id][s] < 0.3) continue;
      const d = Math.abs(this.shown.x[id][s] - slot);
      if (d < distance) [distance, best] = [d, id];
    }
    return best;
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (visible) this.wake();
  }

  destroy() {
    this.release();
    cancelAnimationFrame(this.frame);
    this.visible = false;
  }

  /* ---------- opening ---------- */

  /** Where each commit belongs, in the order of `commits`. In light they share out the thread, in dark they pile up on their day. */
  tiles(): Tile[] {
    const step = (this.bottom - this.top) / (SAMPLES - 1);
    return commits.map(({ thread, day, at, of, nth }) => {
      if (!this.dark) {
        const share = (this.bottom - this.top) / projects[thread].commits;
        return { x: this.px(thread), top: this.top + nth * share, bottom: this.top + (nth + 1) * share, width: this.targetWidth(thread, 0) };
      }
      const s = dayRow(day) + ((at + 0.5) / of - 0.5) * 5.2;
      const half = Math.max(0.6, (2.6 * step) / of);
      const y = this.top + s * step;
      return { x: this.px(thread), top: y - half, bottom: y + half, width: this.graph.width[thread][Math.round(s)] };
    });
  }

  get threadOpacity() { return this.dark ? 0.95 : 0.8; }

  /** Dark: the graph is drawn down to the day of the last commit that landed. */
  landed(count: number) {
    if (this.phase !== 'opening' || !this.dark || !count) return;
    this.grown = Math.min(1, (dayRow(commits[count - 1].day) + 3) / (SAMPLES - 1));
    this.wake();
  }

  /** Every commit is in place, or the visitor skipped ahead. Carry on from the finished threads. */
  endOpening() {
    if (this.phase !== 'opening') return;
    if (this.dark) {
      this.grown = 1;
      this.enter('idle');
      return;
    }
    this.enter('gather', GATHER_SECONDS);
    this.hold = setTimeout(() => this.release(), HOLD_MS);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.paint();
  }

  /* ---------- state ---------- */

  private get small() { return this.width < 760; }
  private get nameTop() { return this.layout.name.capTop; }
  private get restingTop() { return this.dark ? this.layout.graphTop : this.layout.sortTop; }
  private get bottom() { return this.nameTop - 8; }
  private sampleAt(y: number) { return Math.round(Math.min(1, Math.max(0, (y - this.top) / (this.bottom - this.top))) * (SAMPLES - 1)); }
  private px(slot: number) { return this.layout.margin + (slot + 0.5) * this.slot; }

  private start() {
    this.started = true;
    const still = this.calm.matches;
    if (!still && !this.waitForOpening) this.hold = setTimeout(() => this.release(), HOLD_MS);
    this.top = this.restingTop;
    this.plan('quick');
    if (this.waitForOpening) {
      this.pen = this.grown = 0;
      this.phase = 'opening';
    } else if (this.dark) {
      this.grown = still ? 1 : 0;
      this.enter(still ? 'idle' : 'grow');
    } else {
      this.pen = still ? 1 : 0;
      this.enter(still ? 'idle' : 'gather', GATHER_SECONDS);
    }
    /* Begin sorted, so the name can be read before the shuffle. */
    for (let id = 0; id < THREADS; id++) {
      for (let s = 0; s < SAMPLES; s++) {
        this.shown.x[id][s] = this.dark || still ? this.targetX(id, s) : id;
        this.shown.width[id][s] = this.targetWidth(id, s);
      }
    }
    this.paint();
    this.events.onReady();
  }

  private plan(algorithm: Algorithm) {
    this.run = recordSort(algorithm, shuffled(THREADS));
    this.woven = weave(this.run);
  }

  private enter(phase: Phase, seconds = 0) {
    this.phase = phase;
    this.clock = seconds;
    this.wake();
  }

  private targetX(id: number, s: number) {
    if (this.dark) return this.graph.x[id][s];
    /* Below the pen, threads hang straight down from where the sort has got to. */
    const at = Math.min(s, this.pen * (SAMPLES - 1));
    const i = Math.floor(at);
    const curve = this.woven[id];
    return curve[i] + (curve[Math.min(SAMPLES - 1, i + 1)] - curve[i]) * (at - i);
  }

  private targetWidth(id: number, s: number) {
    if (this.dark) return s / (SAMPLES - 1) <= this.grown ? this.graph.width[id][s] : 0;
    return 1.2 + Math.sqrt(projects[id].commits / heaviest) * Math.min(6.5, this.slot * 0.3);
  }

  private release() {
    clearTimeout(this.hold);
    this.hold = undefined;
    this.wake();
  }

  private wake() {
    if (!this.frame && this.visible && !this.hold && (this.phase !== 'opening' || this.dark)) this.frame = requestAnimationFrame(this.step);
  }

  private step = (now: number) => {
    this.frame = 0;
    const dt = Math.min(0.1, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    const instant = this.calm.matches;

    if (this.phase === 'gather' || this.phase === 'morph') {
      this.clock -= dt;
      if (this.clock <= 0) this.phase = this.phase === 'gather' ? 'sort' : 'idle';
    } else if (this.phase === 'sort') {
      this.pen = Math.min(1, this.pen + dt / SORT_SECONDS);
      if (this.pen === 1) this.phase = 'idle';
    } else if (this.phase === 'grow') {
      this.grown = Math.min(1, this.grown + dt / GROW_SECONDS);
      if (this.grown === 1) this.phase = 'idle';
    }

    const speed = this.phase === 'morph' ? 4.2 : this.phase === 'gather' ? 8 : 22;
    const ease = (rate: number) => (instant ? 1 : 1 - Math.exp(-dt * rate));
    let moving = this.phase !== 'idle' && this.phase !== 'opening';
    const settle = (from: number, to: number, rate: number, near: number) => {
      if (Math.abs(to - from) > near) moving = true;
      return from + (to - from) * ease(rate);
    };

    this.top = settle(this.top, this.restingTop, speed, 0.3);
    this.labels = settle(this.labels, this.phase === 'morph' || this.phase === 'gather' || this.phase === 'opening' ? 0 : 1, 7, 0.01);
    this.dim = settle(this.dim, this.picked === null ? 0 : 1, 14, 0.01);
    for (let id = 0; id < THREADS; id++) {
      const k = ease(this.phase === 'morph' ? speed * (0.75 + (0.6 * id) / THREADS) : speed);
      const { x, width } = this.shown;
      for (let s = 0; s < SAMPLES; s++) {
        const dx = this.targetX(id, s) - x[id][s];
        const dw = this.targetWidth(id, s) - width[id][s];
        x[id][s] += dx * k;
        width[id][s] += dw * k;
        if (Math.abs(dx) > 0.004 || Math.abs(dw) > 0.05) moving = true;
      }
    }
    this.paint();
    const comparisons = Math.round(this.run.comparisons * this.pen);
    if (comparisons !== this.counted) this.events.onProgress(comparisons, Math.round(this.run.moves * this.pen));
    this.counted = comparisons;
    if (this.picked !== null) this.events.onAnchor(this.px(this.shown.x[this.picked][this.sampleAt(this.pointerY)]), this.pointerY);
    if (moving) this.wake();
  };

  /* ---------- drawing ---------- */

  private drawName() {
    const { name, margin } = this.layout;
    const h = name.baseline - name.capTop + name.size * 0.04;
    this.name.width = Math.round((this.width - margin * 2) * this.ratio);
    this.name.height = Math.round(h * this.ratio);
    const o = this.name.getContext('2d')!;
    o.scale(this.ratio, this.ratio);
    o.font = name.font(name.size);
    o.fillStyle = this.palette.ink;
    o.fillText(name.text, name.left - margin, name.baseline - name.capTop);
    const drawing = ++this.nameVersion;
    this.nameImage = this.name;
    createImageBitmap(this.name).then((bitmap) => {
      if (drawing === this.nameVersion) this.nameImage = bitmap;
    }, () => { /* The canvas still works, only slower. */ });
  }

  private paint() {
    const { ctx, picked } = this;
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.dark) this.paintGrid();
    if (this.dark || this.phase !== 'opening') this.paintThreads();
    if (picked !== null && picked !== HANDSHAKE) {
      ctx.fillStyle = this.palette.line;
      this.paintThread(picked, 1.5);
    }
    this.paintName();
    this.labelBoxes = [];
    /* Below the name the Handshake thread carries on into the next section. */
    const width = this.small ? 3 : 4;
    const under = this.layout.name.baseline + 3;
    ctx.fillStyle = this.palette.accent;
    ctx.fillRect(this.px(HANDSHAKE) - width / 2, under, width, this.height - under);
    if (this.labels > 0.02) {
      if (this.dark) this.paintGraphLabels();
      else this.paintSortLabels();
    }
    ctx.globalAlpha = 1;
  }

  private paintThreads() {
    const { ctx, picked } = this;
    ctx.fillStyle = this.palette.line;
    for (let id = 0; id < THREADS; id++) {
      if (id === HANDSHAKE || id === picked) continue;
      ctx.globalAlpha = this.threadOpacity * (1 - this.dim * 0.75);
      this.paintThread(id);
    }
    ctx.fillStyle = this.palette.accent;
    ctx.globalAlpha = picked === null || picked === HANDSHAKE ? 1 : 1 - this.dim * 0.5;
    this.paintThread(HANDSHAKE);
    ctx.globalAlpha = 1;
  }

  /** Engineering paper, one square per array slot. */
  private paintGrid() {
    const { ctx, slot } = this;
    const { margin, name } = this.layout;
    const square = this.small ? slot * 2 : slot;
    ctx.fillStyle = this.palette.line;
    ctx.globalAlpha = 0.3;
    for (let x = margin; x <= this.width - margin + 1; x += square) ctx.fillRect(Math.round(x), 0, 1, this.height);
    for (let y = name.baseline; y > 0; y -= square) ctx.fillRect(margin, Math.round(y), this.width - margin * 2, 1);
    ctx.globalAlpha = 1;
  }

  /** Both edges are offset along the line's normal, so a thread keeps its weight when it runs sideways. */
  private paintThread(id: number, extra = 0) {
    const { ctx, slot } = this;
    const X = this.shown.x[id];
    const W = this.shown.width[id];
    const h = (this.bottom - this.top) / (SAMPLES - 1);
    const left: number[] = [];
    const right: number[] = [];
    const flush = () => {
      if (left.length > 2) {
        ctx.moveTo(left[0], left[1]);
        for (let i = 2; i < left.length; i += 2) ctx.lineTo(left[i], left[i + 1]);
        for (let i = right.length - 2; i >= 0; i -= 2) ctx.lineTo(right[i], right[i + 1]);
        ctx.closePath();
      }
      left.length = right.length = 0;
    };
    ctx.beginPath();
    for (let s = 0; s < SAMPLES; s++) {
      if (W[s] < 0.12) { flush(); continue; }
      const a = Math.max(0, s - 1);
      const b = Math.min(SAMPLES - 1, s + 1);
      const straight = Math.abs(X[a] - X[s]) + Math.abs(X[b] - X[s]) < 0.001 && Math.abs(W[a] - W[s]) + Math.abs(W[b] - W[s]) < 0.02;
      if (straight && left.length && s < SAMPLES - 1) continue;
      const dx = (X[b] - X[a]) * slot;
      const dy = (b - a) * h;
      const half = (W[s] + extra) / 2 / (Math.hypot(dx, dy) || 1);
      const cx = this.px(X[s]);
      const cy = this.top + s * h;
      left.push(cx - dy * half, cy + dx * half);
      right.push(cx + dy * half, cy - dx * half);
    }
    flush();
    ctx.fill();
  }

  /** The name is cut into one strip per thread, and each strip hangs from its thread. */
  private paintName() {
    const { ctx, slot, ratio } = this;
    const strip = slot * ratio;
    for (let id = 0; id < THREADS; id++) {
      const from = Math.round(id * strip);
      const to = Math.min(this.name.width, Math.round((id + 1) * strip));
      const x = Math.round((this.layout.margin + this.shown.x[id][SAMPLES - 1] * slot) * ratio) / ratio;
      ctx.drawImage(this.nameImage, from, 0, to - from, this.name.height, x, this.nameTop, (to - from) / ratio, this.name.height / ratio);
    }
  }

  private setLabel(id: number) {
    const { ctx } = this;
    const size = this.small ? 12 : 15;
    ctx.font = this.layout.labelFont(id === HANDSHAKE ? 650 : 450, size);
    ctx.fillStyle = id === HANDSHAKE ? this.palette.accent : this.palette.ink;
    ctx.globalAlpha = this.labels * (this.picked === null || this.picked === id ? 1 : 0.4);
    let width = this.labelWidths.get(id);
    if (width === undefined) this.labelWidths.set(id, (width = ctx.measureText(projects[id].name).width));
    return { width, size };
  }

  /** Light: name the threads along the top edge, biggest projects first, wherever there is room. */
  private paintSortLabels() {
    const { ctx } = this;
    const taken: [number, number][] = [];
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    for (const id of labelOrder) {
      const { width } = this.setLabel(id);
      const at = this.px(this.shown.x[id][0]);
      const x = Math.min(at - 3, this.width - this.layout.margin - width);
      if (taken.some(([a, b]) => x < b + 14 && x + width + 14 > a)) continue;
      taken.push([x, x + width]);
      ctx.fillText(projects[id].name, x, this.top - 10);
      this.labelBoxes.push({ id, left: x - 4, right: x + width + 4, top: this.top - 28, bottom: this.top });
    }
  }

  /** Dark: name each thread where it branches off. */
  private paintGraphLabels() {
    const { ctx } = this;
    const { margin, intro } = this.layout;
    const taken: number[] = [];
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'right';
    for (const id of labelOrder) {
      if (this.graph.start[id] > this.grown) continue;
      const { width, size } = this.setLabel(id);
      const x = this.px(id) - Math.max(7, this.slot * 0.3);
      const y = this.top + this.graph.start[id] * (this.bottom - this.top) - 3;
      if (x - width < margin - 6 || taken.some((other) => Math.abs(other - y) < size * 1.3)) continue;
      if (x - width < intro.right + 16 && y - size < intro.bottom) continue;
      taken.push(y);
      ctx.fillText(projects[id].name, x, y);
      this.labelBoxes.push({ id, left: x - width - 4, right: x, top: y - size, bottom: y + 4 });
    }
  }
}
