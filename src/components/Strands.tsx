import { projects } from '@/data/projects';
import { knots } from '@/lib/threads/hanging';

const WIDTH = 360;
const HEIGHT = 150;
const marks = knots({ left: 0, right: WIDTH, top: 0, bottom: HEIGHT });

/** Each thread as one path: a bead for every day worked. The line itself runs down to the first commit. */
const strands = projects.map((project, thread) => {
  const mine = marks.filter((mark) => mark.thread === thread);
  const beads = mine.map(({ x, y, w, h }) => `M${(x - w).toFixed(1)} ${y.toFixed(1)}a${w.toFixed(1)} ${h.toFixed(1)} 0 1 0 ${(w * 2).toFixed(1)} 0a${w.toFixed(1)} ${h.toFixed(1)} 0 1 0 ${(-w * 2).toFixed(1)} 0`).join('');
  return { id: project.id, x: mine[0].x, end: Math.max(...mine.map(({ y }) => y)), beads };
});

/** The 36 threads as a still drawing. With `lit`, only those stand out. */
export function Strands({ lit, className = '' }: { lit?: readonly number[]; className?: string }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" className={`block w-full overflow-visible ${className}`}>
      {strands.map(({ id, x, end, beads }, i) => (
        <g key={id} className={`${id === 'handshake' ? 'fill-accent stroke-accent' : 'fill-line stroke-line'} transition-opacity duration-300 ${lit && !lit.includes(i) ? 'opacity-20' : ''}`}>
          <path d={`M${x.toFixed(1)} 0V${end.toFixed(1)}`} vectorEffect="non-scaling-stroke" strokeWidth={lit?.includes(i) ? 2.5 : 1.4} />
          <path d={beads} stroke="none" />
        </g>
      ))}
    </svg>
  );
}
