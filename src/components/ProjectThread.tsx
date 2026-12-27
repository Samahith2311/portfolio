import type { DayCount } from '@/data/types';
import { activeDays, busiestDay, dayIndex } from '@/lib/history';

const STEP = 10;
const HEIGHT = 28;
const MID = HEIGHT / 2;

/** One day's mark: a smooth swell on the thread, taller for more commits. */
function mark([day, commits]: DayCount) {
  const x = (dayIndex(day) + 0.5) * STEP;
  const h = Math.max(3.5, Math.sqrt(commits / busiestDay) * MID);
  return `M${x - 11} ${MID}C${x - 4} ${MID} ${x - 5} ${MID - h} ${x} ${MID - h}S${x + 4} ${MID} ${x + 11} ${MID}C${x + 4} ${MID} ${x + 5} ${MID + h} ${x} ${MID + h}S${x - 4} ${MID} ${x - 11} ${MID}Z`;
}

/** A project's own thread, laid on its side: it starts on the first commit and swells on working days. */
export function ProjectThread({ days, accent = false, className = '' }: { days: readonly DayCount[]; accent?: boolean; className?: string }) {
  const width = activeDays.length * STEP;
  const start = (dayIndex(days[0][0]) + 0.5) * STEP;
  return (
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" className={`block h-7 w-full overflow-visible ${accent ? 'fill-accent' : 'fill-line'} ${className}`}>
      <rect x="0" y={MID - 0.5} width={width} height="1" className="fill-line opacity-40" />
      <rect x={start} y={MID - 0.9} width={width - start} height="1.8" />
      <path d={days.map(mark).join('')} />
    </svg>
  );
}
