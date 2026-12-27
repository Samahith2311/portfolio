'use client';

import { toggleTheme } from '@/lib/theme';

export function ThemeButton() {
  return (
    <button type="button" onClick={toggleTheme} className="link min-h-11">
      <span className="sr-only">Switch to </span>
      <span className="dark:hidden">Dark</span>
      <span className="hidden dark:inline">Light</span>
      <span className="sr-only"> theme</span>
    </button>
  );
}
