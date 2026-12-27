'use client';

import { toggleTheme } from '@/lib/theme';

export function ThemeButton({ className = 'link min-h-11' }: { className?: string }) {
  return (
    <button type="button" onClick={(event) => toggleTheme(event.currentTarget)} className={className}>
      <span className="sr-only">Switch to </span>
      <span className="dark:hidden">Dark</span>
      <span className="hidden dark:inline">Light</span>
      <span className="sr-only"> theme</span>
    </button>
  );
}
