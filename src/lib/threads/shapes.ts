import { projects } from '../../data/projects.ts';
import { activeDays, busiestDay, dayIndex } from '../history.ts';
import type { SortRun } from './sorts.ts';

/** Points along each thread, top to bottom. */
export const SAMPLES = 260;
export const THREADS = projects.length;
export const HANDSHAKE = projects.findIndex((p) => p.id === 'handshake');

export type Curves = Float32Array[];
export const emptyCurves = (): Curves => Array.from({ length: THREADS }, () => new Float32Array(SAMPLES));

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Follow every item through the sort, then soften each jump between slots into a curve. */
export function weave(run: SortRun): Curves {
  const curves = emptyCurves();
  const last = run.states.length - 1;
  const slots = curves.map(() => new Float32Array(last + 1));
  run.states.forEach((state, k) => state.forEach((id, slot) => { slots[id][k] = slot; }));

  const reach = 7;
  const kernel = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / 18));
  const weight = kernel.reduce((a, b) => a + b);
  const at = (id: number, s: number) => slots[id][Math.round(clamp01((s / (SAMPLES - 1) - 0.05) / 0.86) * last)];
  curves.forEach((curve, id) => {
    for (let s = 0; s < SAMPLES; s++) {
      curve[s] = kernel.reduce((sum, k, i) => sum + k * at(id, Math.min(SAMPLES - 1, Math.max(0, s + i - reach))), 0) / weight;
    }
  });
  return curves;
}

export interface CommitGraph {
  x: Curves;
  width: Curves;
  /** Where each thread branches off, from 0 at the top to 1 at the bottom. */
  start: Float32Array;
}

/** The sample where a day sits in the commit graph. */
export const dayRow = (day: number) => 10 + ((dayIndex(day) + 0.5) / activeDays.length) * (SAMPLES - 30);

/**
 * Time runs down, one row per active day. Each project branches off the one
 * started before it, then swells on the days it was worked on.
 */
export function commitGraph(slotWidth: number, line: number, smallestMark: number): CommitGraph {
  const graph: CommitGraph = { x: emptyCurves(), width: emptyCurves(), start: new Float32Array(THREADS) };
  const bend = 5;
  projects.forEach((project, id) => {
    const start = dayRow(project.days[0][0]) - 4;
    const parent = Math.min(THREADS - 1, id + 1);
    graph.start[id] = start / (SAMPLES - 1);
    const marks = project.days.map(([day, n]) => ({
      at: dayRow(day),
      size: Math.max(smallestMark, Math.sqrt(n / busiestDay) * slotWidth * 0.94),
    }));
    for (let s = 0; s < SAMPLES; s++) {
      graph.x[id][s] = parent + (id - parent) * smooth(clamp01((s - start + bend) / bend));
      if (s < start - bend) continue;
      let width = line;
      for (const mark of marks) width = Math.max(width, mark.size * Math.exp(-(((s - mark.at) / 2.1) ** 2)));
      graph.width[id][s] = width;
    }
  });
  return graph;
}
