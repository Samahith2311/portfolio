import { streak } from '@/data/streak';

const days = Array.from({ length: streak.length }, (_, i) => i < streak.day);

export function Streak() {
  const { byLevel } = streak;
  return (
    <section aria-labelledby="streak-title" className="page later pt-24 [--tall:750px] [--wide:540px] md:pt-40">
      <h2 id="streak-title" className="text-2xl md:text-3xl">Day {streak.day} of {streak.length}</h2>
      <div aria-hidden="true" className="mt-8 grid grid-cols-[repeat(73,minmax(0,1fr))] gap-y-3 md:grid-cols-[repeat(365,minmax(0,1fr))]">
        {days.map((done, i) => (
          <span key={i} className={`h-8 justify-self-center md:h-20 ${done ? 'w-[60%] min-w-[2px] bg-ink' : 'w-px bg-line'}`} />
        ))}
      </div>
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
