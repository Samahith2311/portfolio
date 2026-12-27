import { alsoDoing, milestones } from '@/data/journey';
import type { Milestone } from '@/data/types';

/** The first one people should read is already open, which also shows that the others can be. */
const OPEN = 'October 2026';

/** A small branch history: what I built on the main line, what I learned beside it, what is ahead in outline. Tap a point for its story. */
export function Journey() {
  return (
    <section id="journey" aria-labelledby="journey-title" className="page pt-24 md:pt-40">
      <h2 id="journey-title" className="text-2xl md:text-3xl">The road so far</h2>
      <div className="mt-6 grid gap-x-6 gap-y-14 md:mt-10 md:grid-cols-12">
        <ol className="md:col-span-7">
          {milestones.map(({ when, title, more, kind }, i) => (
            <li key={when} className="relative pl-12">
              <Rail kind={kind} last={i === milestones.length - 1} />
              <details className="more" open={when === OPEN}>
                <summary>
                  <span>
                    <span className="block text-soft">{when}</span>
                    <span className="block text-lg font-semibold">{title}</span>
                  </span>
                </summary>
                <p className="max-w-[48ch] pb-4">{more}</p>
              </details>
            </li>
          ))}
        </ol>
        <aside aria-labelledby="also-title" className="md:col-span-4 md:col-start-9">
          <h3 id="also-title" className="text-lg">Away from the editor</h3>
          <ul className="mt-3 space-y-3 text-soft">
            {alsoDoing.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </aside>
      </div>
    </section>
  );
}

function Rail({ kind, last }: { kind: Milestone['kind']; last: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-y-0 left-0 w-14">
      <span className={`absolute left-[7px] w-0.5 ${kind === 'ahead' ? 'bg-line/40' : 'bg-line'} ${last ? 'top-0 h-5' : 'inset-y-0'}`} />
      {kind === 'learned' ? (
        <svg viewBox="0 0 56 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible fill-none stroke-line stroke-2">
          <path d="M8 -10C8 6 24 0 24 18V76C24 92 8 84 8 100" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : null}
      <span className={`absolute top-[18px] size-3 rounded-full border-2 border-line ${kind === 'learned' ? 'left-[18px]' : 'left-0.5'} ${kind === 'ahead' ? 'bg-paper' : 'bg-line'}`} />
    </div>
  );
}
