'use client';

import { useSyncExternalStore } from 'react';

const query = '(width < 48rem)';

function subscribe(notify: () => void) {
  const media = matchMedia(query);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

/** Null until the page has started, because the server cannot know. */
export const useIsPhone = () => useSyncExternalStore<boolean | null>(subscribe, () => matchMedia(query).matches, () => null);
