'use client';

import { useSyncExternalStore } from 'react';
import { THEME_KEY } from './theme-script';

const isDark = () => document.documentElement.dataset.theme === 'dark';

function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

export const useIsDark = () => useSyncExternalStore(subscribe, isDark, () => false);

export function toggleTheme() {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* Storage can be blocked. The theme still changes for this visit. */
  }
}
