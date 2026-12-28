'use client';

import { useEffect, useRef } from 'react';
import { SkipOpening } from '@/components/SkipOpening';
import { profile } from '@/data/profile';
import { activeDays, countCommits, formatDay } from '@/lib/history';
import { openingEnded, openingStarted, openingWanted, skipOpening } from '@/lib/opening/state';
import { RIPPLE } from '@/lib/theme';
import { typeOut } from '@/lib/typing';
import { across, drawHanging, hangingTile, knots, type Hanger } from '@/lib/threads/hanging';
import { THREADS } from '@/lib/threads/shapes';
import { Strings } from '@/lib/threads/strings';

/** From here up the hero is laid out across the screen: my name along the top, the words at the bottom left. */
const WIDE = 1024;
const today = activeDays[activeDays.length - 1];
const colours = () => {
  const css = getComputedStyle(document.documentElement);
  return { line: css.getPropertyValue('--line').trim(), ink: css.getPropertyValue('--ink').trim(), paper: css.getPropertyValue('--paper').trim(), accent: css.getPropertyValue('--accent').trim() };
};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)');

/** My name, with a thread for each project hanging from it. */
export function Hero() {
  const hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const baseline = useRef<HTMLSpanElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLParagraphElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const [section, surface] = [hero.current!, canvas.current!];
    const ctx = surface.getContext('2d')!;
    let until = openingWanted() && scrollY < 40 ? -1 : today;
    let hanger: Hanger = { left: 0, right: 0, top: 0, bottom: 0 };
    let marks = knots(hanger);
    let palette = colours();
    const strings = new Strings();
    const still = calm();
    const paint = () => {
      ctx.clearRect(0, 0, surface.clientWidth, surface.clientHeight);
      if (until >= 0) drawHanging(ctx, hanger, marks, until, palette, strings);
    };
    const fit = () => {
      const [width, height] = [surface.clientWidth, surface.clientHeight];
      const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const [margin, gap] = width < WIDE ? [12, 5] : [40, 12];
      const top = baseline.current!.getBoundingClientRect().bottom - section.getBoundingClientRect().top + gap;
      hanger = { left: margin, right: width - margin, top, bottom: height };
      marks = knots(hanger);
      strings.fit(top, height, (hanger.right - hanger.left) / THREADS);
      paint();
    };

    /* The threads bend while a pointer moves among them. A finger is busy scrolling, so a touch plucks them once. */
    let frame = 0;
    let last = 0;
    const swing = (now: number) => {
      const moving = strings.step(last ? Math.min(0.032, (now - last) / 1000) : 0.016);
      last = now;
      paint();
      frame = moving ? requestAnimationFrame(swing) : 0;
    };
    const bend = (how: (x: number, y: number, across: (thread: number) => number) => void, x: number, y: number) => {
      if (until !== today || still.matches) return;
      const box = surface.getBoundingClientRect();
      how(x - box.left, y - box.top, (thread) => across(hanger, thread));
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(swing);
    };
    const onMove = ({ pointerType, clientX, clientY }: PointerEvent) => {
      if (pointerType === 'mouse') bend((...at) => strings.hold(...at), clientX, clientY);
    };
    const onDown = ({ clientX, clientY }: PointerEvent) => bend((...at) => strings.pluck(...at), clientX, clientY);
    const onLeave = () => bend(() => strings.release(), 0, 0);
    /* A change of theme goes through the threads as it passes them. */
    const onRipple = (event: Event) => {
      if (section.getBoundingClientRect().bottom < 80) return;
      const { x } = (event as CustomEvent<{ x: number }>).detail;
      const speed = innerWidth * (innerWidth < 768 ? 2.6 : 1.7);
      bend((left, y, place) => strings.wave(left, y, place, speed), x, surface.getBoundingClientRect().top + hanger.top + (hanger.bottom - hanger.top) * 0.3);
    };
    addEventListener(RIPPLE, onRipple);
    section.addEventListener('pointermove', onMove, { passive: true });
    section.addEventListener('pointerdown', onDown, { passive: true });
    section.addEventListener('pointerleave', onLeave);
    const end = () => {
      until = today;
      paint();
      openingEnded();
    };

    let gone = false;
    const play = async () => {
      /* If the opening is slow to arrive, the hero goes on without it. */
      const loaded = await Promise.race([import('@/lib/opening/stream'), new Promise<null>((give) => setTimeout(give, 2500, null))]).catch(() => null);
      if (gone) return;
      if (!loaded || document.hidden || scrollY >= 40) return end();
      const [place, text] = [surface.getBoundingClientRect(), words.current!.getBoundingClientRect()];
      const at = new Map(marks.map((mark) => [`${mark.thread} ${mark.day}`, mark]));
      try {
        openingStarted(loaded.playStream({
          over: surface,
          tiles: loaded.commits.map(({ thread, day, at: nth, of }) => hangingTile(at.get(`${thread} ${day}`)!, nth, of)),
          /* On phones the words sit on the page's own colour, in front of the drawing. */
          quiet: [[0, 0, surface.clientWidth, hanger.top], surface.clientWidth < WIDE ? [0, 0, 0, 0] : [text.left - place.left, text.top - place.top, text.right - place.left, text.bottom - place.top]],
          ...palette,
          opacity: 1,
          onLanded(landed) {
            if (!landed) return;
            const { day } = loaded.commits[landed - 1];
            if (day !== until) {
              until = day;
              paint();
            }
            if (count.current) count.current.textContent = `${countCommits(landed)} by ${formatDay(day)}`;
          },
          onEnd: end,
        }));
      } catch {
        end(); /* No graphics card. */
      }
    };

    const resizer = new ResizeObserver(fit);
    resizer.observe(surface);
    document.fonts.ready.then(() => { if (!gone) fit(); });
    if (until < 0) requestAnimationFrame(play);
    const skips = ['wheel', 'touchmove', 'keydown', 'scroll', 'resize'] as const;
    const hidden = () => { if (document.hidden) skipOpening(); };
    for (const type of skips) addEventListener(type, skipOpening, { passive: true });
    document.addEventListener('visibilitychange', hidden);
    const themes = new MutationObserver(() => {
      skipOpening();
      palette = colours();
      paint();
    });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      removeEventListener(RIPPLE, onRipple);
      section.removeEventListener('pointermove', onMove);
      section.removeEventListener('pointerdown', onDown);
      section.removeEventListener('pointerleave', onLeave);
      resizer.disconnect();
      themes.disconnect();
      for (const type of skips) removeEventListener(type, skipOpening);
      document.removeEventListener('visibilitychange', hidden);
      skipOpening();
    };
  }, []);

  useEffect(() => typeOut(intro.current!), []);

  return (
    <section ref={hero} aria-label="Introduction" className="@container relative flex h-svh max-h-[58rem] min-h-[35rem] flex-col overflow-hidden md:h-[calc(100svh-3.5rem)] lg:block lg:max-h-[min(80rem,72vw)] lg:[--name:calc((100cqw-5rem)/5.94)]">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
      <h1 className="relative z-[1] mt-[calc(1rem+env(safe-area-inset-top))] pl-2.5 text-[calc((100cqw-1.5rem)/4.14)] leading-[0.76] font-extrabold whitespace-nowrap [font-stretch:75%] lg:mt-6 lg:pl-9 lg:text-(length:--name) lg:[font-stretch:100%]">
        {profile.name}
        <span ref={baseline} aria-hidden="true" className="inline-block" />
      </h1>
      {/* The room the threads hang in. */}
      <div className="min-h-0 flex-1 lg:hidden" />
      <div ref={words} className="relative z-[3] bg-paper px-5 pt-4 pb-[calc(4.25rem+env(safe-area-inset-bottom))] transition-colors duration-700 md:px-10 md:pb-6 lg:absolute lg:bottom-10 lg:left-10 lg:w-[31cqw] lg:max-w-[40rem] lg:bg-transparent lg:p-0">
        <p ref={intro} className="typed text-lg font-medium xl:text-xl xl:font-medium 2xl:text-[2rem] 2xl:leading-[2.5rem]">
          I build software end to end. I founded <a href="#handshake" className="link py-2.5 text-accent">Handshake NFC</a>, and I study Computer Science.
        </p>
        <div className="relative mt-2 min-h-[3.25rem] text-soft">
          <SkipOpening />
          <span ref={count} aria-hidden="true" className="absolute inset-x-0 top-0 hidden text-ink in-data-opening:block" />
          <p className="note">One thread per project, one mark per day I committed.</p>
        </div>
      </div>
    </section>
  );
}
