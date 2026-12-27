import { sections } from '@/data/profile';
import { ThemeButton } from './ThemeButton';

/** Links that still fit on a phone. The rest are one scroll away. */
const onPhones = new Set(['#handshake', '#work', '#contact']);

export function Header() {
  return (
    <header className="page sticky top-0 z-10 flex h-14 items-center justify-between gap-6 bg-paper transition-colors duration-700">
      <nav aria-label="Sections" className="flex gap-4 md:gap-6">
        {sections.map(({ label, href }) => (
          <a key={href} href={href} className={`min-h-11 items-center whitespace-nowrap hover:underline hover:underline-offset-4 ${onPhones.has(href) ? `flex ${href === '#contact' ? 'max-[22rem]:hidden' : ''}` : 'hidden md:flex'}`}>
            {label}
          </a>
        ))}
      </nav>
      <ThemeButton />
    </header>
  );
}
