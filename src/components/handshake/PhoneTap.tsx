'use client';

import { useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import { elsewhere, profile } from '@/data/profile';
import { HandshakeCard } from './HandshakeCard';

const TRAVEL_MS = 460;
const HOLD_MS = 650;

function everyMinute(tick: () => void) {
  const timer = setInterval(tick, 10_000);
  return () => clearInterval(timer);
}
const time = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const date = () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const beforeMount = () => '';

/** Tap the card on the phone, or drag it there, and the phone opens my profile. */
export function PhoneTap() {
  const card = useRef<HTMLButtonElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const clock = useSyncExternalStore(everyMinute, time, beforeMount);
  const today = useSyncExternalStore(everyMinute, date, beforeMount);

  const move = (x: number, y: number) => { card.current!.style.transform = `translate(${x}px, ${y}px)`; };
  const goHome = () => { card.current!.style.transform = ''; };
  const read = () => {
    setBusy(true);
    setOpen(true);
    setTimeout(() => { goHome(); setBusy(false); }, HOLD_MS);
  };

  const tap = () => {
    if (busy) return;
    if (open) return setOpen(false);
    setBusy(true);
    const from = card.current!.getBoundingClientRect();
    const to = phone.current!.getBoundingClientRect();
    move(to.left + to.width / 2 - from.left - from.width / 2, to.top + 40 - from.top - from.height / 2);
    setTimeout(read, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : TRAVEL_MS);
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (busy) return;
    drag.current = { x: event.clientX, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const from = drag.current;
    if (!from) return;
    const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
    if (!from.moved && Math.hypot(dx, dy) < 7) return;
    from.moved = true;
    event.currentTarget.style.transition = 'none';
    move(dx, dy);
  };
  const onPointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
    const from = drag.current;
    drag.current = null;
    if (!from?.moved) return;
    /* A drag still ends in a click, which must not count as a tap. */
    dragged.current = true;
    event.currentTarget.style.transition = '';
    const a = event.currentTarget.getBoundingClientRect();
    const b = phone.current!.getBoundingClientRect();
    const touching = a.left < b.right && a.right > b.left && a.top < b.top + b.height * 0.55 && a.bottom > b.top;
    if (touching && event.type === 'pointerup') read();
    else goHome();
  };
  const onCardClick = () => {
    if (!dragged.current) tap();
    dragged.current = false;
  };

  return (
    <div className="relative max-md:h-[44rem] md:absolute md:inset-0">
      <Thread />
      <div ref={phone} className="absolute top-24 left-1/2 h-[30rem] w-[15.5rem] -translate-x-1/2 rounded-[2.25rem] border-2 border-line bg-paper p-2 md:top-32 md:left-(--slot) md:h-[33rem] md:w-[17rem]">
        <div className={`relative h-full overflow-hidden rounded-[1.625rem] transition-colors duration-300 ${open ? 'bg-paper dark:bg-ink' : 'bg-ink dark:bg-paper'}`}>
          <div className={`absolute inset-0 flex flex-col items-center px-6 pt-28 text-center text-paper transition-opacity dark:text-ink duration-300 ${open ? 'opacity-0' : ''}`} aria-hidden={open}>
            <p className="min-h-16 text-3xl font-semibold">{clock}</p>
            <p className="mt-1 min-h-5 text-sm">{today}</p>
            <p className="mt-10 max-w-[18ch] text-sm">Bring the card to the top of the phone</p>
          </div>
          <div className={`absolute inset-0 flex flex-col bg-paper px-5 pt-10 text-ink dark:bg-ink dark:text-paper transition-[opacity,translate] duration-500 ease-out ${open ? '' : 'pointer-events-none translate-y-8 opacity-0'}`} inert={!open}>
            <p className="text-xl font-semibold">{profile.name}</p>
            <p className="text-sm">Founder, Handshake NFC</p>
            <ul className="mt-6 border-t border-current/25">
              {[...elsewhere, { label: 'Email me', href: `mailto:${profile.email}` }].map(({ label, href }) => (
                <li key={href} className="border-b border-current/25">
                  <a href={href} target="_blank" rel="noopener" className="flex min-h-12 items-center underline-offset-4 outline-current! -outline-offset-2! hover:underline">{label}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="absolute top-[31rem] left-1/2 w-60 -translate-x-1/2 md:top-[21rem] md:left-0 md:w-[clamp(12rem,calc(var(--slot)-9.5rem),20rem)] md:translate-x-0">
        <button
          ref={card}
          type="button"
          aria-label="My Handshake NFC card. Tap it on the phone."
          onClick={onCardClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          className="relative z-[1] block w-full cursor-grab touch-none transition-transform duration-[460ms] ease-out active:cursor-grabbing"
        >
          <HandshakeCard className="block w-full" />
        </button>
        <button type="button" onClick={tap} className="link mt-4 min-h-11 w-full text-center md:text-left">
          {open ? 'Lock the phone' : 'Tap the card on the phone'}
        </button>
        <p className="sr-only" role="status">{open ? 'The phone opened my profile.' : ''}</p>
      </div>
    </div>
  );
}

/** The end of the Handshake thread from the hero. It stops where the phone reads the card. */
function Thread() {
  return (
    <>
      <div aria-hidden="true" className="absolute top-0 left-(--slot) hidden h-32 w-1 -translate-x-1/2 bg-accent md:block" />
      <svg aria-hidden="true" viewBox="0 0 100 96" preserveAspectRatio="none" className="absolute top-0 left-0 h-24 w-full fill-none stroke-accent stroke-[3] md:hidden">
        <path d="M31.944 0V6C31.944 46 50 30 50 70V96" vectorEffect="non-scaling-stroke" />
      </svg>
    </>
  );
}
