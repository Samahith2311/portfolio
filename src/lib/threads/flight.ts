import { projects } from '../../data/projects.ts';
import { activeDays, busiestDay, dayIndex } from '../history.ts';
import { HANDSHAKE, THREADS } from './shapes.ts';

/** Where the flight stops: my biggest public projects, then Handshake NFC, which leads into its own section. */
export const stops: readonly number[] = [
  ...projects.map((project, thread) => ({ ...project, thread })).filter(({ status }) => status === 'public').sort((a, b) => b.commits - a.commits).slice(0, 3).map(({ thread }) => thread),
  HANDSHAKE,
];
/** Phones leave out the smallest of them. */
export const phoneStops: readonly number[] = [...stops.slice(0, 2), HANDSHAKE];

/* Distances are in stops: at 1 a thread is as near as the camera stops from it. Places across are in screen widths at that distance. */
const APART = 2.4;
const FLY = 0.8;
const STAY = 1.1;
const LEG = FLY + STAY;

/** Where a thread hangs. `y` is the middle of its commits, and `drop` how much lower than the others it was hung. */
export interface Place {
  x: number;
  y: number;
  z: number;
  drop: number;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Height of a day on its thread, from -0.5 for the newest to 0.5 for the oldest. */
const heightOf = (day: number) => 0.5 - (dayIndex(day) + 0.5) / activeDays.length;

/** The stops stand one behind the other, a little to each side. All other threads are spread around and between them. */
export function placeThreads(route: readonly number[]): Place[] {
  const end = route.length * APART + 4;
  let other = 0;
  return projects.map(({ days }, thread) => {
    const stop = route.indexOf(thread);
    const y = (heightOf(days[0][0]) + heightOf(days[days.length - 1][0])) / 2;
    if (stop >= 0) return { x: stop % 2 ? 0.45 : -0.35, y, z: (stop + 1) * APART + 1, drop: 0 };
    const i = other++;
    return { x: (((i + 1) * 0.618034) % 1 - 0.5) * 4, y, drop: (((i + 1) * 0.754878) % 1 - 0.35) * 3.4, z: 0.7 + ((i + 0.5) / (THREADS - route.length)) * end };
  });
}

export interface Shot extends Omit<Place, 'drop'> {
  /** The stop nearest in time, and how much it has the stage, from 0 to 1. */
  stop: number;
  focus: number;
  /** After the last stop its thread is handed over to the next section. */
  leaving: number;
}

/** Where the camera is after a share of the way, from 0 to 1. `side` is where on the screen a stop's thread should stand. */
export function shotAt(way: number, places: readonly Place[], route: readonly number[], side: number): Shot {
  const t = clamp01(way) * route.length * LEG;
  const leg = Math.min(route.length - 1, Math.floor(t / LEG));
  const here = t - leg * LEG;
  const at = (stop: number) => {
    if (stop < 0) return { x: 0, y: 0, z: 0 };
    const { x, y, z } = places[route[stop]];
    return { x: x - side + 0.5, y, z: z - 1 };
  };
  const [from, to] = [at(leg - 1), at(leg)];
  const drift = 0.16;
  const fly = smooth(clamp01(here / FLY));
  const stay = clamp01((here - FLY) / STAY);
  const last = leg === route.length - 1;
  return {
    x: mix(from.x, to.x, fly),
    y: mix(from.y, to.y, fly),
    /* It never quite stands still while there is something to read. */
    z: mix(from.z + (leg ? drift : 0), to.z, fly) + stay * drift,
    stop: leg,
    focus: Math.min(clamp01((here - FLY + 0.24) / 0.2), last ? clamp01((0.72 - stay) / 0.1) : clamp01((1 - stay) / 0.08)),
    leaving: last ? smooth(clamp01((stay - 0.66) / 0.32)) : 0,
  };
}

export interface FlightStyle {
  width: number;
  height: number;
  line: string;
  accent: string;
  /** Where the Handshake thread enters the next section, and how heavy it is there. */
  exit: { x: number; weight: number };
  phone: boolean;
}

/** One still picture of the flight. */
export function drawFlight(ctx: CanvasRenderingContext2D, shot: Shot, places: readonly Place[], route: readonly number[], { width, height, line, accent, exit, phone }: FlightStyle) {
  ctx.clearRect(0, 0, width, height);
  const bead = Math.min(84, width * 0.1);
  const row = (height * 0.86) / activeDays.length;
  const target = route[shot.stop];
  const order = places.map((_, thread) => thread).sort((a, b) => places[b].z - places[a].z);
  for (const thread of order) {
    const away = places[thread].z - shot.z;
    if (away < 0.22 || (phone && away > 7)) continue;
    const near = 1 / away;
    const handing = thread === HANDSHAKE ? shot.leaving : 0;
    const x = mix(width / 2 + (places[thread].x - shot.x) * width * near, exit.x, handing);
    if (x < -bead * near || x > width + bead * near) continue;
    const down = (y: number) => height / 2 + (y + places[thread].drop - shot.y) * height * 0.86 * near;
    const { days } = projects[thread];
    const bottom = down(heightOf(days[0][0]));
    const weight = mix(Math.max(1, 3 * near), exit.weight, handing);

    ctx.fillStyle = thread === HANDSHAKE ? accent : line;
    /* Far threads are faint, and one that brushes past fades before it can fill the screen. */
    ctx.globalAlpha = clamp01((away - 0.22) / 0.35) * mix(1, 0.4, clamp01((away - 1.2) / 7)) * (thread === target ? 1 : 1 - 0.45 * shot.focus) * (thread === HANDSHAKE ? 1 : 1 - shot.leaving);
    if (bottom > 0 || handing) ctx.fillRect(x - weight / 2, 0, weight, mix(bottom, height, handing));
    ctx.beginPath();
    for (const [day, commits] of days) {
      const y = down(heightOf(day));
      if (y < -40 || y > height + 40) continue;
      const w = Math.max(1.8, Math.sqrt(commits / busiestDay) * bead * near);
      const h = Math.max(1.2, Math.min(w, row * near * 0.5));
      ctx.moveTo(x + w, y);
      ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
