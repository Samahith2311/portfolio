'use client';

import { useEffect } from 'react';

/**
 * The browser skips laying out the sections below the hero until the page has
 * started (see `data-starting` in globals.css). This then brings them in one at
 * a time while nothing else is going on, so links land in the right place.
 */
export function RestOfPage() {
  useEffect(() => {
    const root = document.documentElement;
    const waiting = [...document.querySelectorAll<HTMLElement>('main > section, footer')];
    let timer = 0;
    const next = () => {
      const section = waiting.shift();
      if (!section) {
        delete root.dataset.starting;
        return;
      }
      section.style.contentVisibility = 'visible';
      timer = window.setTimeout(next, 60);
    };
    timer = window.setTimeout(next, 300);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
