'use client';

import type { FocusEvent, ReactNode } from 'react';

/** The list that holds the work cards. Tabbing into a covered card scrolls back to it, so focus is never hidden. */
export function CardPile({ count, children }: { count: number; children: ReactNode }) {
  const onFocus = ({ target, currentTarget: pile }: FocusEvent<HTMLElement>) => {
    const card = target.closest('li');
    if (!card || !target.matches(':focus-visible')) return;
    const style = getComputedStyle(card);
    if (style.position !== 'sticky') return;
    const step = card.offsetHeight + parseFloat(getComputedStyle(pile.firstElementChild!).marginBottom);
    const index = [...pile.children].indexOf(card);
    window.scrollTo({ top: pile.getBoundingClientRect().top + window.scrollY + index * step - parseFloat(style.top) });
  };
  return <ol onFocus={onFocus} className="pile" style={{ '--cards': count } as React.CSSProperties}>{children}</ol>;
}
