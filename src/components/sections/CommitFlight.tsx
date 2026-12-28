'use client';

import { useEffect, useRef } from 'react';
import { activeDays, countCommits, formatDay, totalCommits } from '@/lib/history';
import { drawHanging, hangingTile, knots, type Hanger } from '@/lib/threads/hanging';

/** The first moment with something to see. Earlier than this the strands are still fading in. */
const START = 0.2;

/**
 * The opening again, in your hands. The picture stays put while the page scrolls
 * past, and how far you have scrolled says how far the commits have flown.
 * Scrolling itself is untouched, and scrolling back plays it backwards.
 */
export function CommitFlight() {
  const section = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const [outer, inner, surface] = [section.current!, view.current!, canvas.current!];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = surface.getContext('2d')!;
    let library: typeof import('@/lib/opening/stream') | null = null;
    let stream: import('@/lib/opening/stream').Stream | null = null;
    let hanger: Hanger = { left: 0, right: 0, top: 0, bottom: 0 };
    let marks = knots(hanger);
    let colours = { line: '', accent: '' };
    let frame = 0;
    let near = false;
    let gone = false;
    /** The day the threads underneath were last drawn up to. They only change when it does. */
    let drawn: number | null = null;
    let shownCount = -1;
    /** How far the picture has got, and when it was last moved. It glides after the scroll, so a wheel's steps do not show. */
    let flown = -1;
    let last = 0;

    const progress = () => {
      const box = outer.getBoundingClientRect();
      /* The last part of the way holds the finished picture still. */
      return Math.max(0, Math.min(1, -box.top / ((box.height - inner.clientHeight) * 0.85)));
    };
    const paint = (now: number) => {
      frame = 0;
      if (!stream || !library) return;
      const target = progress();
      const passed = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      let next = flown < 0 ? target : flown + (target - flown) * (1 - Math.exp(-passed * 7));
      if (Math.abs(target - next) < 0.0004) next = target;
      const landed = stream.draw(START + next * (library.LENGTH - START));
      if (stream.failed()) {
        outer.hidden = true;
        return;
      }
      if (landed === null) {
        frame = requestAnimationFrame(paint);
        return;
      }
      flown = next;
      last = next === target ? 0 : now;
      if (next !== target) frame = requestAnimationFrame(paint);
      const day = landed ? library.commits[landed - 1].day : activeDays[0];
      if (landed !== shownCount) {
        shownCount = landed;
        count.current!.textContent = landed ? `${countCommits(landed)} by ${formatDay(day)}` : 'Scroll to weave them';
      }
      const upTo = landed ? day : -1;
      if (upTo !== drawn) {
        drawn = upTo;
        ctx.clearRect(0, 0, surface.clientWidth, surface.clientHeight);
        if (landed) drawHanging(ctx, hanger, marks, day, colours);
      }
    };
    const draw = () => { frame ||= requestAnimationFrame(paint); };

    const drop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      stream?.destroy();
      stream = null;
    };
    /** The graphics card is only asked for while the section is close. */
    const build = () => {
      drop();
      if (!near || !library) return;
      drawn = null;
      flown = -1;
      last = 0;
      shownCount = -1;
      const [width, height] = [surface.clientWidth, surface.clientHeight];
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const css = getComputedStyle(document.documentElement);
      colours = { line: css.getPropertyValue('--line').trim(), accent: css.getPropertyValue('--accent').trim() };
      const text = words.current!;
      const margin = width < 1024 ? 12 : 40;
      hanger = { left: margin, right: width - margin, top: text.offsetTop + text.offsetHeight + 16, bottom: height - (width < 768 ? 72 : 24) };
      marks = knots(hanger);
      const at = new Map(marks.map((mark) => [`${mark.thread} ${mark.day}`, mark]));
      try {
        stream = library.createStream({
          over: surface,
          tiles: library.commits.map(({ thread, day, at: nth, of }) => hangingTile(at.get(`${thread} ${day}`)!, nth, of)),
          quiet: [[0, 0, width, hanger.top - 16], [0, 0, 0, 0]],
          ...colours,
          opacity: 1,
        });
        draw();
      } catch {
        outer.hidden = true; /* No graphics card. */
      }
    };

    const watcher = new IntersectionObserver(async ([entry]) => {
      if (entry.isIntersecting === near) return;
      near = entry.isIntersecting;
      if (!near) return drop();
      library ??= await import('@/lib/opening/stream').catch(() => null);
      if (!gone) build();
    }, { rootMargin: '50% 0px' });
    watcher.observe(outer);
    let size = '';
    const resizer = new ResizeObserver(() => {
      const next = `${surface.clientWidth}x${surface.clientHeight}`;
      if (next !== size && size) build();
      size = next;
    });
    resizer.observe(surface);
    const themes = new MutationObserver(build);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    addEventListener('scroll', draw, { passive: true });
    return () => {
      gone = true;
      watcher.disconnect();
      resizer.disconnect();
      themes.disconnect();
      removeEventListener('scroll', draw);
      drop();
    };
  }, []);

  return (
    <section ref={section} aria-label="Every commit, in order" className="h-[340svh] motion-reduce:hidden [@media(scripting:none)]:hidden [@media(height<30rem)]:hidden">
      <div ref={view} className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
        <div ref={words} className="relative z-[1] px-5 pt-6 md:px-10 md:pt-20">
          <h2 className="text-2xl md:text-4xl">{countCommits(totalCommits)}, woven in order</h2>
          <p ref={count} aria-hidden="true" className="mt-2 text-soft">Scroll to weave them</p>
        </div>
      </div>
    </section>
  );
}
