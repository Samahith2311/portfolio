'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import me from '@/assets/portrait/me.webp';
import { SkipOpening } from '@/components/SkipOpening';
import { profile } from '@/data/profile';
import { activeDays, countCommits, formatDay } from '@/lib/history';
import { openingEnded, openingStarted, openingWanted, skipOpening } from '@/lib/opening/state';
import { useIsPhone } from '@/lib/phone';
import type { Portrait } from '@/lib/portrait';
import { rainSource } from '@/lib/rain';
import { drawHanging, hangingTile, knots, type Hanger } from '@/lib/threads/hanging';

const MARGIN = 12;
const today = activeDays[activeDays.length - 1];
const colours = () => {
  const css = getComputedStyle(document.documentElement);
  return { line: css.getPropertyValue('--line').trim(), ink: css.getPropertyValue('--ink').trim(), paper: css.getPropertyValue('--paper').trim(), accent: css.getPropertyValue('--accent').trim() };
};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)');

/** My name, with a thread for each project hanging from it, and me in front of them. */
export function PhoneHero() {
  const phone = useIsPhone();
  const hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const baseline = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!phone) return;
    const [section, surface] = [hero.current!, canvas.current!];
    const ctx = surface.getContext('2d')!;
    let until = openingWanted() && scrollY < 40 ? -1 : today;
    let hanger: Hanger = { left: 0, right: 0, top: 0, bottom: 0 };
    let marks = knots(hanger);
    const paint = () => {
      ctx.clearRect(0, 0, surface.clientWidth, surface.clientHeight);
      if (until >= 0) drawHanging(ctx, hanger, marks, until, colours());
    };
    const fit = () => {
      const [width, height] = [surface.clientWidth, surface.clientHeight];
      const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const top = baseline.current!.getBoundingClientRect().bottom - section.getBoundingClientRect().top + 5;
      hanger = { left: MARGIN, right: width - MARGIN, top, bottom: height };
      marks = knots(hanger);
      paint();
    };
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
      const at = new Map(marks.map((mark) => [`${mark.thread} ${mark.day}`, mark]));
      try {
        openingStarted(loaded.playStream({
          over: surface,
          tiles: loaded.commits.map(({ thread, day, at: nth, of }) => hangingTile(at.get(`${thread} ${day}`)!, nth, of)),
          quiet: [0, 0, surface.clientWidth, hanger.top],
          ...colours(),
          opacity: 1,
          onLanded(landed) {
            if (!landed) return;
            /* The commits have the stage first. I come up as the last of them land. */
            if (landed > loaded.commits.length * 0.3) section.dataset.arrived = '';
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
      paint();
    });
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      gone = true;
      resizer.disconnect();
      themes.disconnect();
      for (const type of skips) removeEventListener(type, skipOpening);
      document.removeEventListener('visibilitychange', hidden);
      skipOpening();
    };
  }, [phone]);

  const [letters, setLetters] = useState(false);
  return (
    <section ref={hero} aria-label="Introduction" className="@container relative flex h-svh max-h-[58rem] min-h-[35rem] flex-col overflow-hidden md:hidden">
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
      <h1 className="relative z-[1] mt-[calc(1rem+env(safe-area-inset-top))] pl-2.5 text-[calc((100cqw-1.5rem)/4.14)] leading-[0.76] font-extrabold whitespace-nowrap [font-stretch:75%]">
        {profile.name}
        <span ref={baseline} aria-hidden="true" className="inline-block" />
      </h1>
      <Photo letters={letters} onTurn={setLetters} />
      <div className="relative z-[3] bg-paper px-5 pt-4 pb-[calc(4.25rem+env(safe-area-inset-bottom))] transition-colors duration-700">
        <p className="text-lg font-medium">
          I build software end to end. I founded <a href="#handshake" className="link py-2.5 text-accent">Handshake NFC</a>, and I study Computer Science.
        </p>
        <div className="relative mt-2 min-h-[3.25rem] text-soft">
          <SkipOpening />
          <span ref={count} aria-hidden="true" className="absolute inset-x-0 top-0 hidden text-ink in-data-opening:block" />
          <p role="status" className="note">
            {letters
              ? <>Drawn with my C++ for <a href={rainSource} target="_blank" rel="noopener" className="link py-3 text-ink">Trapping rain water</a>. Tap for the photo.</>
              : <>One thread per project, one mark per day I committed. Tap my photo.</>}
          </p>
        </div>
      </div>
    </section>
  );
}

/** A tap turns the photo into characters from my code, and another turns it back. */
function Photo({ letters, onTurn }: { letters: boolean; onTurn: (letters: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const portrait = useRef<Promise<Portrait>>(null);
  const [covered, setCovered] = useState(false);
  const stop = useRef(() => {});
  useEffect(() => () => stop.current(), []);

  /** The characters are only fetched once someone reaches for the photo. */
  const load = () => (portrait.current ??= import('@/lib/portrait').then(async ({ Portrait }) => {
    const surface = canvas.current!;
    const family = getComputedStyle(surface).fontFamily;
    await Promise.all([photo.current!.decode(), document.fonts.load(`600 9px ${family}`)]);
    const drawing = new Portrait(surface, photo.current!, calm(), setCovered);
    const fit = () => drawing.resize({ ...colours(), dark: document.documentElement.dataset.theme === 'dark', font: (size) => `600 ${size}px ${family}` });
    fit();
    const resizer = new ResizeObserver(fit);
    resizer.observe(surface);
    const themes = new MutationObserver(fit);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    stop.current = () => {
      resizer.disconnect();
      themes.disconnect();
      drawing.destroy();
    };
    return drawing;
  }));

  const onClick = async (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    /* A key press has no place, so it starts from my face. */
    const [x, y] = event.detail ? [event.clientX - box.left, event.clientY - box.top] : [box.width / 2, box.height * 0.4];
    const drawing = await load();
    drawing.turn(!letters, x, y);
    onTurn(!letters);
  };

  return (
    <button type="button" aria-pressed={letters} onPointerDown={load} onClick={onClick} className="arrives relative z-[2] mt-[-2.4cqw] min-h-0 flex-1 touch-manipulation -outline-offset-4!">
      <Image ref={photo} src={me} alt={`${profile.name}, facing the camera`} preload sizes="100vw" className={`cutout absolute inset-0 size-full object-cover object-top ${covered ? 'opacity-0' : ''}`} />
      <canvas ref={canvas} aria-hidden="true" className={`absolute inset-0 size-full font-mono ${covered ? '' : 'opacity-0'}`} />
      <span className="sr-only">. Draw me in characters from my own code</span>
    </button>
  );
}
