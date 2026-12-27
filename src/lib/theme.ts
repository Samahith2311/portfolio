import { THEME_KEY } from './theme-script';

const isDark = () => document.documentElement.dataset.theme === 'dark';

export function toggleTheme() {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* Storage can be blocked. The theme still changes for this visit. */
  }
}
