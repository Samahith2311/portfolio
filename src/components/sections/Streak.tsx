import { streak } from '@/data/streak';

/** One upright line per day, as a single path. */
const lines = (from: number, to: number, perRow: number) =>
  Array.from({ length: to - from }, (_, i) => `M${((from + i) % perRow) + 0.5} ${Math.floor((from + i) / perRow) * 11}v8`).join('');

export function Streak() {
  const { byLevel } = streak;
  return (
    <section aria-labelledby="streak-title" className="page pt-24 md:pt-40">
      <h2 id="streak-title" className="text-2xl md:text-3xl">Day {streak.day} of {streak.length}</h2>
      <Days perRow={73} className="h-52 md:hidden" />
      <Days perRow={streak.length} className="hidden h-20 md:block" />
      <p className="mt-6 max-w-[48ch] text-lg">
        A Take U Forward problem every day since {streak.startedOn}. As of {streak.asOf} I have not missed one.
      </p>
      <details className="more mt-3 max-w-xl">
        <summary>{streak.solved} problems solved so far</summary>
        <p className="pb-3 text-soft">{byLevel.basic} Basic, {byLevel.core} Core and {byLevel.pro} Pro. The 7-day streak badge is earned.</p>
        <a href={streak.profile} target="_blank" rel="noopener" className="link mb-2 inline-flex min-h-11 items-center">Follow along on my profile</a>
      </details>
    </section>
  );
}

function Days({ perRow, className }: { perRow: number; className: string }) {
  const height = Math.ceil(streak.length / perRow) * 11 - 3;
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${perRow} ${height}`} preserveAspectRatio="none" className={`mt-8 w-full ${className}`}>
      <path d={lines(streak.day, streak.length, perRow)} vectorEffect="non-scaling-stroke" className="stroke-line opacity-40" />
      <path d={lines(0, streak.day, perRow)} vectorEffect="non-scaling-stroke" className="stroke-line stroke-[2.5]" />
    </svg>
  );
}
