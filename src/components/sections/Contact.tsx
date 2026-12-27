import { Strands } from '@/components/Strands';
import { elsewhere, profile } from '@/data/profile';

/** The page ends the way it began, turned over: the threads come down into my name. */
export function Contact() {
  return (
    <footer id="contact" className="@container overflow-hidden pt-24 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pt-40 md:pb-10">
      <div className="page lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:gap-x-12">
        <h2 className="text-2xl md:text-3xl">Write to me</h2>
        <p className="mt-3 max-w-[40ch] text-lg">For internships, collaborations or a question about Handshake cards.</p>
        <div className="mt-8 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-4 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:max-w-none lg:grid-cols-2 lg:self-start">
          <a href={`mailto:${profile.email}`} className="button col-span-full min-h-16 justify-center px-2 text-lg lg:min-h-20 lg:text-xl">
            <span className="sr-only">Email me at </span>{profile.email}
          </a>
          {elsewhere.map(({ label, href }) => (
            <a key={href} href={href} target="_blank" rel="noopener" className="button-line">{label}</a>
          ))}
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
