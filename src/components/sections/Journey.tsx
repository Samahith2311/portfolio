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
        <ol className="md:col-span-7 xl:col-span-12 xl:flex">
          {milestones.map(({ when, title, more, kind }, i) => (
            <li key={when} className="relative pl-12 xl:flex-1 xl:pt-14 xl:pr-6 xl:pl-0 xl:transition-[flex-grow] xl:duration-300 xl:ease-out xl:has-[details[open]]:grow-[2.4]">
              <Rail kind={kind} last={i === milestones.length - 1} />
              <Road kind={kind} last={i === milestones.length - 1} />
              <details className="more point" open={when === OPEN}>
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
        <aside aria-labelledby="also-title" className="md:col-span-4 md:col-start-9 xl:col-span-12 xl:col-start-1 xl:mt-6 xl:grid xl:grid-cols-4 xl:gap-x-10">
          <h3 id="also-title" className="text-lg">Away from the editor</h3>
          <ul className="mt-3 space-y-3 text-soft xl:col-span-3 xl:mt-0 xl:grid xl:grid-cols-3 xl:gap-x-10 xl:space-y-0">
            {alsoDoing.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </aside>
      </div>
    </section>
  );
}

function Rail({ kind, last }: { kind: Milestone['kind']; last: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-y-0 left-0 w-14 xl:hidden">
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

/** The same branch lying down, for screens wide enough to show the whole road at once. */
function Road({ kind, last }: { kind: Milestone['kind']; last: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-12 max-xl:hidden">
      <span className={`absolute top-2 left-0 h-0.5 ${kind === 'ahead' ? 'bg-line/40' : 'bg-line'} ${last ? 'w-1' : 'w-full'}`} />
      {kind === 'learned' ? (
        <svg viewBox="0 0 100 48" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible fill-none stroke-line stroke-2">
          <path d="M-14 9C-5 9 -9 30 1 30H78C90 30 86 9 100 9" vectorEffect="non-scaling-stroke" />
        </svg>
      ) : null}
      <span className={`absolute left-0 size-3 rounded-full border-2 border-line ${kind === 'learned' ? 'top-6' : 'top-[3px]'} ${kind === 'ahead' ? 'bg-paper' : 'bg-line'}`} />
    </div>
  );
}
