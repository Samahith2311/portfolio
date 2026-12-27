import { sections } from '@/data/profile';
import { ThemeButton } from './ThemeButton';

/** Phones have the bottom bar instead. */
export function Header() {
  return (
    <header className="page sticky top-0 z-10 flex max-md:hidden h-14 items-center justify-between gap-6 bg-paper transition-colors duration-700">
      <nav aria-label="Sections" className="flex gap-6">
        {sections.map(({ label, href }) => (
          <a key={href} href={href} className="flex min-h-11 items-center whitespace-nowrap hover:underline hover:underline-offset-4">
            {label}
          </a>
        ))}
      </nav>
      <ThemeButton />
    </header>
  );
}
