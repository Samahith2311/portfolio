import { THEME_KEY } from './theme-script';

const isDark = () => document.documentElement.dataset.theme === 'dark';

/** Tells drawings where a change of theme began, in screen pixels. */
export const RIPPLE = 'theme-ripple';

function change() {
  const next = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* Storage can be blocked. The theme still changes for this visit. */
  }
}

let newest: ViewTransition | null = null;

/** The new theme spreads over the page from the button. Browsers that cannot do that fade the colours instead. */
export function toggleTheme(from: Element) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  const root = document.documentElement;
  const box = from.getBoundingClientRect();
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
  root.style.setProperty('--ripple-x', `${x}px`);
  root.style.setProperty('--ripple-y', `${y}px`);
  root.style.setProperty('--ripple-reach', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  root.dataset.rippling = '';
  const ripple = document.startViewTransition(change);
  newest = ripple;
  /* A second press cuts the first ripple short, which is fine. */
  ripple.ready.then(() => dispatchEvent(new CustomEvent(RIPPLE, { detail: { x, y } })), () => {});
  ripple.finished.finally(() => {
    if (newest === ripple) delete root.dataset.rippling;
  });
}
