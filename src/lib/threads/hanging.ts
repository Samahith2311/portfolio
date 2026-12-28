import { projects } from '../../data/projects.ts';
import { activeDays, busiestDay, dayIndex } from '../history.ts';
import { HANDSHAKE, THREADS } from './shapes.ts';
import type { Strings } from './strings.ts';

const DAYS = activeDays.length;

/** Where the threads hang, in canvas pixels: from under my name to the bottom of the drawing. */
export interface Hanger {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The piece of a thread that one commit stands for, in canvas pixels. */
export interface Tile {
  x: number;
  top: number;
  bottom: number;
  width: number;
}

export interface Knot {
  thread: number;
  day: number;
  x: number;
  y: number;
  /** Half the width and height of the mark. */
  w: number;
  h: number;
}

const rowHeight = ({ top, bottom }: Hanger) => (bottom - top) / DAYS;
export const across = ({ left, right }: Hanger, thread: number) => left + ((thread + 0.5) * (right - left)) / THREADS;
/** Newest day at the top, one row per day I committed. */
const down = (hanger: Hanger, day: number) => hanger.top + (DAYS - dayIndex(day) - 0.5) * rowHeight(hanger);

/** One mark for each day I worked on each project, wider for more commits. */
export function knots(hanger: Hanger): Knot[] {
  const slot = (hanger.right - hanger.left) / THREADS;
  return projects.flatMap(({ days }, thread) => days.map(([day, n]) => {
    const w = Math.max(1.9, Math.sqrt(n / busiestDay) * slot * 0.5);
    return { thread, day, x: across(hanger, thread), y: down(hanger, day), w, h: Math.max(1.9, rowHeight(hanger) * 0.42) };
  }));
}

/** The slice of its day's mark that one commit stands for. */
export function hangingTile(knot: Knot, at: number, of: number): Tile {
  const top = knot.y - knot.h + (at / of) * knot.h * 2;
  const middle = Math.abs(((at + 0.5) / of) * 2 - 1);
  return { x: knot.x, top, bottom: top + Math.max(1.2, (knot.h * 2) / of), width: Math.max(1.2, knot.w * 2 * Math.sqrt(1 - middle * middle)) };
}

/** Threads up to a day in my history. Each one hangs from my name down to its first commit. */
export function drawHanging(ctx: CanvasRenderingContext2D, hanger: Hanger, marks: readonly Knot[], until: number, colours: { line: string; accent: string }, strings?: Strings) {
  const reached = until >= activeDays[DAYS - 1] ? hanger.top : down(hanger, until);
  /* Wider spaces between the threads can carry a slightly heavier line. */
  const weight = hanger.right - hanger.left > 900 ? 2 : 1.4;
  const paint = (mine: (thread: number) => boolean) => {
    projects.forEach(({ days }, thread) => {
      if (!mine(thread) || days[0][0] > until) return;
      const [x, end] = [across(hanger, thread), down(hanger, days[0][0])];
      if (!strings?.isBent(thread)) {
        ctx.fillRect(x - weight / 2, reached, weight, end - reached);
        /* Below its first commit a thread carries on, fainter, to the foot of the drawing and the project beyond. */
        if (until >= activeDays[DAYS - 1]) {
          ctx.globalAlpha = 0.45;
          ctx.fillRect(x - weight / 2, end, weight, hanger.bottom - end);
          ctx.globalAlpha = 1;
        }
        return;
      }
      ctx.beginPath();
      for (let y = reached; ; y = Math.min(end, y + 12)) {
        ctx.lineTo(x + strings.aside(thread, y), y);
        if (y >= end) break;
      }
      ctx.stroke();
    });
    ctx.beginPath();
    for (const { thread, day, x, y, w, h } of marks) {
      if (!mine(thread) || day > until) continue;
      const at = strings?.isBent(thread) ? x + strings.aside(thread, y) : x;
      ctx.moveTo(at + w, y);
      ctx.ellipse(at, y, w, h, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  };
  ctx.lineWidth = weight;
  ctx.fillStyle = ctx.strokeStyle = colours.line;
  paint((thread) => thread !== HANDSHAKE);
  ctx.fillStyle = ctx.strokeStyle = colours.accent;
  paint((thread) => thread === HANDSHAKE);
}
