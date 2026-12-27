import { COLUMNS, tones } from '../assets/portrait/tones.ts';
import { rainCode } from './rain.ts';

const ROWS = tones.length;
const LEVELS = 12;
const TURN_MS = 700;

/** The visible characters of my solution, in order, starting again whenever they run out. */
const code = rainCode.join('').replace(/\s+/g, '');

export interface PortraitStyle {
  ink: string;
  paper: string;
  dark: boolean;
  font: (size: number) => string;
}

/** Turns my photo into characters from my code, starting where it was tapped. */
export class Portrait {
  private readonly ctx: CanvasRenderingContext2D;
  private letters = document.createElement('canvas');
  private box = { left: 0, top: 0, width: 0, height: 0 };
  private ratio = 1;
  private from = { x: 0, y: 0 };
  private shown = 0;
  private goal = 0;
  private frame = 0;
  private last = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly photo: HTMLImageElement,
    private readonly calm: MediaQueryList,
    /** The canvas has taken over from the photo, or has handed back to it. */
    private readonly onCover: (covering: boolean) => void,
  ) {
    this.ctx = canvas.getContext('2d')!;
  }

  /** The photo fills its frame from the top centre, like `object-fit: cover`. */
  resize(style: PortraitStyle) {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    const scale = Math.max(width / this.photo.naturalWidth, height / this.photo.naturalHeight);
    this.ratio = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(width * this.ratio);
    this.canvas.height = Math.round(height * this.ratio);
    this.box = { left: (width - this.photo.naturalWidth * scale) / 2, top: 0, width: this.photo.naturalWidth * scale, height: this.photo.naturalHeight * scale };
    this.write(style);
    this.paint();
  }

  turn(toLetters: boolean, x: number, y: number) {
    this.goal = toLetters ? 1 : 0;
    this.from = { x, y };
    if (this.calm.matches) this.shown = this.goal;
    this.last = 0;
    this.onCover(true);
    this.wake();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
  }

  private wake() {
    if (!this.frame) this.frame = requestAnimationFrame(this.step);
  }

  private step = (now: number) => {
    this.frame = 0;
    const change = this.last ? Math.min(50, now - this.last) / TURN_MS : 0;
    this.last = now;
    this.shown = this.goal ? Math.min(1, this.shown + change) : Math.max(0, this.shown - change);
    this.paint();
    if (this.shown !== this.goal) this.wake();
    else if (!this.goal) this.onCover(false);
  };

  /** Set every character once. The turn only uncovers them. */
  private write({ ink, paper, dark, font }: PortraitStyle) {
    const { width, height } = this.box;
    const [w, h] = [width / COLUMNS, height / ROWS];
    this.letters.width = Math.round(width * this.ratio);
    this.letters.height = Math.round(height * this.ratio);
    const o = this.letters.getContext('2d')!;
    o.scale(this.ratio, this.ratio);
    o.font = font(h * 1.12);
    o.textAlign = 'center';
    o.textBaseline = 'middle';
    /* I stand in front of the threads and my name, so each cell covers what is behind it. */
    o.fillStyle = paper;
    tones.forEach((row, y) => {
      const from = row.search(/\S/);
      if (from >= 0) o.fillRect((from - 0.5) * w, y * h - 0.5, (row.length - from + 1) * w, h + 1);
    });
    o.fillStyle = ink;
    const levels: [string, number, number][][] = Array.from({ length: LEVELS }, () => []);
    let next = 0;
    tones.forEach((row, y) => [...row].forEach((tone, x) => {
      if (tone === ' ') return;
      const light = parseInt(tone, 36) / 35;
      const strength = dark ? light : 1 - light;
      levels[Math.round(strength * (LEVELS - 1))].push([code[next++ % code.length], (x + 0.5) * w, (y + 0.5) * h]);
    }));
    levels.forEach((letters, level) => {
      const strength = level / (LEVELS - 1);
      /* A faint tone under each character gives the face its shape from a distance. */
      o.globalAlpha = 0.34 * strength;
      for (const [, x, y] of letters) o.fillRect(x - w / 2, y - h / 2, w + 0.3, h + 0.3);
      o.globalAlpha = 0.1 + 0.9 * strength;
      for (const [letter, x, y] of letters) o.fillText(letter, x, y);
    });
  }

  private paint() {
    const { ctx, ratio, box, from, shown } = this;
    const [width, height] = [this.canvas.width / ratio, this.canvas.height / ratio];
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (shown < 1) ctx.drawImage(this.photo, box.left, box.top, box.width, box.height);
    if (!shown) return;
    /* The edge follows the grid of characters, one step per row. */
    const [w, h] = [box.width / COLUMNS, box.height / ROWS];
    const eased = shown * shown * (3 - 2 * shown);
    const reach = eased * Math.hypot(Math.max(from.x, width - from.x), Math.max(from.y, height - from.y)) + eased * h;
    ctx.save();
    ctx.beginPath();
    for (let y = 0; y < ROWS; y++) {
      const half = Math.sqrt(Math.max(0, reach ** 2 - ((y + 0.5) * h - from.y) ** 2));
      if (!half) continue;
      const a = Math.floor((from.x - half - box.left) / w) * w + box.left;
      const b = Math.ceil((from.x + half - box.left) / w) * w + box.left;
      ctx.rect(a, y * h, b - a, h + 0.5);
    }
    ctx.clip();
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(this.letters, box.left, box.top, box.width, box.height);
    ctx.restore();
  }
}
