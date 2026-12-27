import { elsewhere, profile } from '@/data/profile';

export function Contact() {
  return (
    <footer id="contact" className="page pt-24 pb-28 md:pt-40 md:pb-10">
      <h2 className="text-lg">For internships, collaborations or a question about Handshake cards</h2>
      <a href={`mailto:${profile.email}`} className="link mt-4 inline-flex min-h-11 items-center text-[clamp(1.375rem,6.2vw,5.5rem)] leading-[1.15] font-semibold decoration-2">
        {profile.email}
      </a>
      <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-2">
        {elsewhere.map(({ label, href }) => (
          <li key={href}>
            <a href={href} target="_blank" rel="noopener" className="link inline-flex min-h-11 items-center">{label}</a>
          </li>
        ))}
      </ul>
      <p className="mt-16 max-w-[62ch] text-sm text-soft">
        Commit counts are my own commits on every branch of the 36 projects, merges left out, counted on 27 December 2026. Several are team projects. Private projects have no code links.
      </p>
    </footer>
  );
}
