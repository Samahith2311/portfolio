'use client';

import { useSyncExternalStore } from 'react';
import { OPENING_KEY } from '../theme-script';

let stop: (() => void) | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((notify) => notify());

/** Set by the script that runs before first paint, when this visit should see the opening. */
export const openingWanted = () => document.documentElement.dataset.opening !== undefined;

export function openingStarted(end: () => void) {
  stop = end;
  document.documentElement.dataset.opening = 'playing';
  try {
    sessionStorage.setItem(OPENING_KEY, 'seen');
  } catch {
    /* Storage can be blocked. The opening then plays on every load. */
  }
  tell();
}

export function openingEnded() {
  stop = null;
  delete document.documentElement.dataset.opening;
  tell();
}

export const skipOpening = () => stop?.();

export const useOpening = () => useSyncExternalStore(
  (notify) => {
    listeners.add(notify);
    return () => listeners.delete(notify);
  },
  () => stop !== null,
  () => false,
);
