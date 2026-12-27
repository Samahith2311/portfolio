'use client';

import { useEffect, useRef } from 'react';
import { projects } from '@/data/projects';
import { countCommits } from '@/lib/history';
import { drawFlight, phoneStops, placeThreads, shotAt, stops } from '@/lib/threads/flight';
import { HANDSHAKE, THREADS } from '@/lib/threads/shapes';

/** The same condition as `flight` in globals.css. Without it the section is one still picture and a list. */
const FLYING = '(prefers-reduced-motion: no-preference) and (height >= 30rem)';

/**
 * Scrolling flies through the threads, past my biggest public projects and on to
 * Handshake NFC. The page scrolls as always: the picture only follows it.
 */
export function Flight() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const [track, surface] = [section.current!, canvas.current!];
    const ctx = surface.getContext('2d')!;
    const flying = matchMedia(FLYING);
    const texts = [...list.current!.children] as HTMLElement[];
    let [width, height, phone] = [0, 0, false];
    let route = stops;
    let places = placeThreads(route);
    let colours = { line: '', accent: '' };
    let way = -1;
    let frame = 0;
    let last = 0;
    let visible = false;

    const paint = () => {
      const inset = phone ? 20 : 40;
      const exit = { x: inset + ((HANDSHAKE + 0.5) / THREADS) * (width - inset * 2), weight: phone ? 3 : 4 };
      const shot = shotAt(flying.matches ? way : 0.09, places, route, phone ? 0.16 : exit.x / width);
      drawFlight(ctx, shot, places, route, { width, height, ...colours, exit, phone });
      for (const text of texts) text.toggleAttribute('data-here', shot.focus > 0.5 && text.dataset.thread === String(route[shot.stop]));
    };
    const step = (now: number) => {
      frame = 0;
      const box = track.getBoundingClientRect();
      const goal = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - innerHeight)));
      /* A mouse wheel moves in jumps, so the picture glides after it. */
      const glide = way < 0 ? 1 : 1 - Math.exp((-(last ? Math.min(50, now - last) : 16) / 1000) * (phone ? 20 : 11));
      last = now;
      way = Math.abs(goal - way) < 0.0004 ? goal : Math.max(0, way) + (goal - Math.max(0, way)) * glide;
      paint();
      if (way !== goal) frame = requestAnimationFrame(step);
      else last = 0;
    };
    const wake = () => {
      if (visible && flying.matches) frame ||= requestAnimationFrame(step);
    };
    const fit = () => {
      [width, height] = [surface.clientWidth, surface.clientHeight];
      phone = innerWidth < 768;
      route = phone ? phoneStops : stops;
      places = placeThreads(route);
      const ratio = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2);
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const css = getComputedStyle(document.documentElement);
      colours = { line: css.getPropertyValue('--line').trim(), accent: css.getPropertyValue('--accent').trim() };
      if (!visible) return;
      if (!flying.matches || way >= 0) paint();
      wake();
    };

    const resizer = new ResizeObserver(fit);
    resizer.observe(surface);
    const viewer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) fit();
    }, { rootMargin: '25%' });
    viewer.observe(track);
    const themes = new MutationObserver(fit);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    addEventListener('scroll', wake, { passive: true });
    flying.addEventListener('change', fit);
    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      viewer.disconnect();
      themes.disconnect();
      removeEventListener('scroll', wake);
      flying.removeEventListener('change', fit);
    };
  }, []);

  return (
    <section ref={section} id="flight" aria-labelledby="flight-title" className="flight">
      <div className="flight-view">
        <h2 id="flight-title" className="sr-only">My biggest public projects, and Handshake NFC</h2>
        <canvas ref={canvas} aria-hidden="true" className="flight-picture" />
        <ol ref={list} className="flight-stops">
          {stops.map((thread) => {
            const { id, name, what, commits, days } = projects[thread];
            return (
              <li key={id} data-thread={thread} className={`flight-stop ${phoneStops.includes(thread) ? '' : 'max-md:hidden'}`}>
                <h3 className="text-2xl lg:text-3xl">{name}</h3>
                <p className="mt-2 text-soft lg:mt-3 lg:text-lg">{countCommits(commits)}, made on {days.length === 1 ? 'one day' : `${days.length} days`}.</p>
                <p className="mt-2 lg:text-lg">{what}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
