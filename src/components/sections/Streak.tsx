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
      <div className="mt-8 grid gap-x-6 gap-y-6 md:grid-cols-12">
        <p className="max-w-[48ch] text-lg md:col-span-6">
          On {streak.startedOn} I started a 365-day streak on Take U Forward: a problem every day. As of {streak.asOf} I have not missed one.
        </p>
        <div className="max-w-[56ch] text-soft md:col-span-5 md:col-start-8">
          <p>
            {streak.solved} problems solved so far: {byLevel.basic} Basic, {byLevel.core} Core and {byLevel.pro} Pro. The 7-day streak badge is earned.
          </p>
          <p className="mt-4">
            Next is Commit 45. Take U Forward’s challenge starts on 1 January 2027, and I am aiming to finish in the top 500.
          </p>
          <a href={streak.profile} target="_blank" rel="noopener" className="link mt-2 inline-flex min-h-11 items-center text-ink">Follow along on my Take U Forward profile</a>
        </div>
      </div>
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
