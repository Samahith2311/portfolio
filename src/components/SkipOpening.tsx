'use client';

import { skipOpening, useOpening } from '@/lib/opening/state';

export function SkipOpening() {
  if (!useOpening()) return null;
  return (
    <button type="button" onClick={skipOpening} className="link pointer-events-auto absolute -top-2.5 right-0 min-h-11 px-1 font-semibold text-ink">
      Skip<span className="sr-only"> the opening</span>
    </button>
  );
}
