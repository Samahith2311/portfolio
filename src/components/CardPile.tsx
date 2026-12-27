'use client';

import { useEffect, useRef, useState, type FocusEvent, type MouseEvent, type ReactNode } from 'react';

/** Where the page has to be for a card to lie on top of the pile, or in a plain list, near the top of the screen. */
function placeOf(pile: HTMLElement, index: number) {
  const card = pile.children[index] as HTMLElement;
  const style = getComputedStyle(card);
  if (style.position !== 'sticky') return card.getBoundingClientRect().top + window.scrollY - 80;
  const step = card.offsetHeight + parseFloat(getComputedStyle(pile.firstElementChild!).marginBottom);
  return pile.getBoundingClientRect().top + window.scrollY + index * step - parseFloat(style.top);
}

/**
 * The work cards. Wide screens have room for the title and the names beside the
 * pile, and picking a name goes to its card. Tabbing into a covered card scrolls
 * back to it, so focus is never hidden.
 */
export function CardPile({ title, cards, children }: { title: ReactNode; cards: readonly { id: string; name: string }[]; children: ReactNode }) {
  const pile = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const wide = matchMedia('(width >= 80rem)');
    let frame = 0;
    const look = () => {
      frame = 0;
      if (!wide.matches) return;
      const tops = [...pile.current!.children].map((card) => card.getBoundingClientRect().top);
      setCurrent(Math.max(0, tops.filter((top) => top < innerHeight * 0.45).length - 1));
    };
    const onScroll = () => { frame ||= requestAnimationFrame(look); };
    addEventListener('scroll', onScroll, { passive: true });
    return () => {
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const onFocus = ({ target }: FocusEvent<HTMLElement>) => {
    const card = target.closest('li');
    if (!card || !target.matches(':focus-visible') || getComputedStyle(card).position !== 'sticky') return;
    window.scrollTo({ top: placeOf(pile.current!, [...pile.current!.children].indexOf(card)) });
  };
  const goTo = (event: MouseEvent, index: number) => {
    event.preventDefault();
    window.scrollTo({ top: placeOf(pile.current!, index) });
  };

  return (
    <div className="xl:grid xl:grid-cols-[minmax(17rem,1fr)_minmax(0,75rem)] xl:gap-x-12">
      <div>
        <div className="xl:sticky xl:top-17">
          {title}
          <nav aria-label="Selected work" className="max-xl:hidden">
            <ol>
              {cards.map(({ id, name }, i) => (
                <li key={id}>
                  <a href={`#work-${id}`} aria-current={i === current || undefined} onClick={(event) => goTo(event, i)} className="flex min-h-11 items-center border-l-2 border-line/40 pl-5 text-lg text-soft hover:text-ink aria-[current]:border-ink aria-[current]:font-semibold aria-[current]:text-ink">
                    {name}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </div>
      <ol ref={pile} onFocus={onFocus} className="pile" style={{ '--cards': cards.length } as React.CSSProperties}>{children}</ol>
    </div>
  );
}
