import { Strands } from '@/components/Strands';
import { elsewhere, profile } from '@/data/profile';

/** Each link hangs a little lower than the one before it, like the threads under my name. On phones the steps are more than a line, so a long name can reach under its neighbour. */
const drops = ['h-5', 'h-14 md:h-9', 'h-23 md:h-13', 'h-32 md:h-17'];

/** The page ends the way it began, turned over: the threads come down into my name. */
export function Contact() {
  return (
    <footer id="contact" className="@container overflow-hidden pt-24 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pt-40 md:pb-10">
      <div className="page lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:gap-x-12">
        <h2 className="text-2xl md:text-3xl">Write to me</h2>
        <p className="mt-3 max-w-[40ch] text-lg">For internships, collaborations or a question about Handshake cards.</p>
        <div className="mt-8 max-w-3xl lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:max-w-none lg:self-start">
          <a href={`mailto:${profile.email}`} className="button min-h-20 w-full justify-center px-2 text-[clamp(1.25rem,6vw,2rem)] lg:min-h-28 xl:text-2xl">
            <span className="sr-only">Email me at </span>{profile.email}
          </a>
          <ul className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)_auto] md:grid-cols-4">
            {elsewhere.map(({ label, href }, i) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener" className="group flex flex-col items-center text-center">
                  <span aria-hidden="true" className={`w-0.5 bg-line group-hover:bg-ink ${drops[i]}`} />
                  <span aria-hidden="true" className="h-2 w-3.5 rounded-[50%] bg-line group-hover:bg-ink" />
                  <span className="link z-10 mt-1 py-1 whitespace-nowrap md:z-auto md:mt-2 md:pt-0 md:pb-2 md:whitespace-normal">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <details className="more mt-8 max-w-3xl lg:mt-4">
          <summary>How I counted the commits</summary>
          <p className="max-w-[62ch] pb-4 text-soft">
            They are my own commits on every branch of the 36 projects, merges left out, counted on 27 December 2026. Several are team projects. Private projects have no code links.
          </p>
        </details>
      </div>
      <div className="mt-10 px-3 md:px-10">
        <Strands className="h-44 -scale-y-100 md:h-72" />
        <p className="mt-1.5 text-center text-[calc((100cqw-1.5rem)/4.14)] leading-[0.8] font-extrabold whitespace-nowrap [font-stretch:75%] md:text-[calc((100cqw-5rem)/5.94)] md:[font-stretch:100%]">{profile.name}</p>
      </div>
    </footer>
  );
}
