'use client';

import { useEffect, useState } from 'react';
import { ThemeButton } from './ThemeButton';

const links = [
  { label: 'Work', href: '#work' },
  { label: 'Journey', href: '#journey' },
  { label: 'Contact', href: '#contact' },
] as const;

/** Phones only: the menu, where a thumb can reach it. */
export function BottomBar() {
  const [current, setCurrent] = useState('');

  useEffect(() => {
    const targets = links.map(({ href }) => document.querySelector(href)!);
    /* A section is the current one while it crosses the middle of the screen. */
    const watcher = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        const href = `#${target.id}`;
        setCurrent((now) => (isIntersecting ? href : now === href ? '' : now));
      }
    }, { rootMargin: '-50% 0px -50% 0px' });
    targets.forEach((target) => watcher.observe(target));
    return () => watcher.disconnect();
  }, []);

  return (
    <nav aria-label="Sections" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] transition-colors duration-700 md:hidden">
      {links.map(({ label, href }) => (
        <a key={href} href={href} aria-current={current === href || undefined} className="bar">{label}</a>
      ))}
      <ThemeButton className="bar" />
    </nav>
  );
}
