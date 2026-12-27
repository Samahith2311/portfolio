import { alsoDoing, milestones } from '@/data/journey';

/** A small branch history: what I built on the main line, what I learned beside it, what is ahead in outline. */
export function Journey() {
  return (
    <section id="journey" aria-labelledby="journey-title" className="page later pt-24 [--tall:1590px] [--wide:890px] md:pt-40">
      <h2 id="journey-title" className="text-2xl">The road so far</h2>
      <div className="mt-10 grid gap-x-6 gap-y-16 md:grid-cols-12">
        <ol className="md:col-span-7">
          {milestones.map(({ when, what, kind }, i) => (
            <li key={when} className="relative grid grid-cols-[3.5rem_minmax(0,1fr)] pb-8 last:pb-0 md:grid-cols-[3.5rem_9rem_minmax(0,1fr)]">
              <Rail kind={kind} last={i === milestones.length - 1} />
              <time className="col-start-2 font-semibold">{when}</time>
              <p className={`col-start-2 max-w-[52ch] md:col-start-3 ${kind === 'ahead' ? 'text-soft' : ''}`}>{what}</p>
            </li>
          ))}
        </ol>
        <aside aria-labelledby="also-title" className="md:col-span-4 md:col-start-9">
          <h3 id="also-title">Away from the editor</h3>
          <ul className="mt-3 space-y-4 text-soft">
            {alsoDoing.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </aside>
      </div>
    </section>
  );
}

function Rail({ kind, last }: { kind: 'built' | 'learned' | 'ahead'; last: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-y-0 left-0 w-14">
      <span className={`absolute left-[7px] w-0.5 ${kind === 'ahead' ? 'bg-line' : 'bg-ink'} ${last ? 'top-0 h-3' : 'inset-y-0'}`} />
      {kind === 'learned' ? (
        <svg viewBox="0 0 56 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible fill-none stroke-soft stroke-2">
          <path d="M8 -10C8 6 28 -4 28 12V76C28 92 8 84 8 100" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : null}
      <span className={`absolute top-[7px] size-3 rounded-full border-2 ${kind === 'learned' ? 'left-[22px] border-soft bg-soft' : kind === 'ahead' ? 'left-0.5 border-soft bg-paper' : 'left-0.5 border-ink bg-ink'}`} />
    </div>
  );
}
