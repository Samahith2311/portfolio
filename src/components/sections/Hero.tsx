'use client';

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { SkipOpening } from '@/components/SkipOpening';
import { profile } from '@/data/profile';
import { projects } from '@/data/projects';
import { activeDays, countCommits, formatDay, formatNumber, formatSpan, totalCommits } from '@/lib/history';
import { openingEnded, openingStarted, openingWanted, skipOpening } from '@/lib/opening/state';
import { useIsPhone } from '@/lib/phone';
import { useIsDark } from '@/lib/theme';
import type { FieldLayout, ThreadField } from '@/lib/threads/field';
import { HANDSHAKE, THREADS } from '@/lib/threads/shapes';
import { algorithms, type Algorithm } from '@/lib/threads/sorts';

const names: Record<Algorithm, string> = { quick: 'Quick', merge: 'Merge', heap: 'Heap', insertion: 'Insertion' };

const describe = (id: number) => {
  const { name, commits, days } = projects[id];
  return { name, detail: `${countCommits(commits)}, ${formatSpan(days[0][0], days[days.length - 1][0])}` };
};

export function Hero() {
  const dark = useIsDark();
  const phone = useIsPhone();
  const hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const baseline = useRef<HTMLSpanElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const field = useRef<ThreadField>(null);
  const touching = useRef(false);
  const [ready, setReady] = useState(false);
  const [algorithm, setAlgorithm] = useState<Algorithm>('quick');
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    if (phone !== false) return;
    const [section, surface, heading] = [hero.current!, canvas.current!, title.current!];
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const family = getComputedStyle(heading).fontFamily;

    /* The heading is real text. The drawing copies its size and position. */
    const measure = (): FieldLayout => {
      const box = section.getBoundingClientRect();
      const small = section.clientWidth < 768;
      const margin = small ? 20 : 40;
      const text = intro.current!.getBoundingClientRect();
      const size = parseFloat(getComputedStyle(heading).fontSize);
      const base = baseline.current!.getBoundingClientRect().bottom - box.top;
      const introBottom = text.bottom - box.top;
      return {
        margin,
        sortTop: introBottom + 48,
        graphTop: small ? introBottom + 8 : 24,
        intro: { right: text.right - box.left, bottom: introBottom },
        name: {
          text: profile.name,
          size,
          left: heading.getBoundingClientRect().left - box.left,
          baseline: base,
          capTop: base - Math.ceil(size * 0.76),
          font: (px) => `800 ${small ? 'condensed ' : ''}${px}px ${family}`,
        },
        labelFont: (weight, px) => `${weight} ${px}px ${family}`,
      };
    };
    const palette = () => {
      const css = getComputedStyle(document.documentElement);
      const read = (name: string) => css.getPropertyValue(name).trim();
      return { line: read('--line'), ink: read('--ink'), accent: read('--accent') };
    };

    /* The opening is only fetched for a visit that gets the opening. If it is slow to arrive, the hero starts without it. */
    const opening = openingWanted() && scrollY < 40;
    const stream = opening ? Promise.race([import('@/lib/opening/stream'), new Promise<null>((give) => setTimeout(give, 2500, null))]).catch(() => null) : null;
    const play = async (drawing: ThreadField) => {
      const loaded = await stream;
      if (cancelled) return;
      const end = () => {
        drawing.endOpening();
        openingEnded();
      };
      if (!loaded || document.hidden || scrollY >= 40) return end();
      const { intro: text } = measure();
      const { line, accent } = palette();
      try {
        const stop = loaded.playStream({
          over: surface,
          tiles: drawing.tiles(),
          quiet: [20, 24, text.right, text.bottom],
          line,
          accent,
          opacity: drawing.threadOpacity,
          onLanded(landed) {
            drawing.landed(landed);
            if (count.current && landed) count.current.textContent = `${countCommits(landed)} by ${formatDay(loaded.commits[landed - 1].day)}`;
          },
          onEnd: end,
        });
        openingStarted(stop);
      } catch {
        end(); /* No graphics card. */
      }
    };

    let cancelled = false;
    let stop = () => {};
    Promise.all([import('@/lib/threads/field'), document.fonts.load(`800 100px ${family}`)]).then(([{ ThreadField }]) => {
      if (cancelled) return;
      const drawing = new ThreadField(surface, document.documentElement.dataset.theme === 'dark', calm, {
        onReady() {
          setReady(true);
          if (opening) play(drawing);
        },
        onProgress(comparisons, moves) {
          if (progress.current) progress.current.textContent = `${formatNumber(comparisons)} comparisons, ${formatNumber(moves)} moves.`;
        },
        onAnchor(x, y) {
          const box = tip.current;
          if (!box) return;
          const [w, h, margin] = [box.offsetWidth, box.offsetHeight, 12];
          const right = x + 18 + w > section.clientWidth - margin;
          const left = touching.current ? x - w / 2 : right ? x - 18 - w : x + 18;
          const top = touching.current ? y - h - 36 : y - h / 2;
          box.style.transform = `translate(${Math.round(Math.max(margin, Math.min(section.clientWidth - margin - w, left)))}px, ${Math.round(Math.max(4, top))}px)`;
        },
      }, opening);
      field.current = drawing;
      const fit = () => drawing.resize(measure(), palette());
      const resizer = new ResizeObserver(fit);
      resizer.observe(section);
      resizer.observe(intro.current!);
      const skips = ['wheel', 'touchmove', 'pointerdown', 'keydown', 'resize'] as const;
      const hidden = () => { if (document.hidden) skipOpening(); };
      for (const type of skips) addEventListener(type, skipOpening, { passive: true });
      document.addEventListener('visibilitychange', hidden);
      const themes = new MutationObserver(() => {
        skipOpening();
        setPicked(null);
        drawing.setTheme(document.documentElement.dataset.theme === 'dark');
        fit();
      });
      themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      const viewer = new IntersectionObserver(([entry]) => drawing.setVisible(entry.isIntersecting));
      viewer.observe(section);
      stop = () => {
        resizer.disconnect();
        themes.disconnect();
        viewer.disconnect();
        for (const type of skips) removeEventListener(type, skipOpening);
        document.removeEventListener('visibilitychange', hidden);
        skipOpening();
        drawing.destroy();
      };
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [phone]);

  const pick = (id: number | null, y?: number) => {
    setPicked(id);
    field.current?.pick(id, y);
  };
  const pickAt = (event: PointerEvent) => {
    const box = hero.current!.getBoundingClientRect();
    const y = event.clientY - box.top;
    pick(field.current?.threadAt(event.clientX - box.left, y) ?? null, y);
  };
  const sort = (next: Algorithm) => {
    setAlgorithm(next);
    setPicked(null);
    field.current?.sort(next);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const from = picked ?? HANDSHAKE;
    const next = { ArrowRight: from + 1, ArrowUp: from + 1, ArrowLeft: from - 1, ArrowDown: from - 1, Home: 0, End: THREADS - 1 }[event.key];
    if (event.key === 'Escape') return pick(null);
    if (next === undefined) return;
    event.preventDefault();
    touching.current = false;
    pick((next + THREADS) % THREADS);
  };
  const onFocus = (event: FocusEvent) => {
    if (event.target.matches(':focus-visible')) pick(picked ?? HANDSHAKE);
  };

  const current = describe(picked ?? HANDSHAKE);
  return (
    <section ref={hero} className="@container relative hidden h-[calc(100svh-3.5rem)] max-h-[1040px] min-h-[700px] overflow-hidden md:block" aria-label="Introduction">
      <div className="page pointer-events-none relative z-[1] pt-6 md:pt-8">
        <div ref={intro} className="grid gap-x-16 gap-y-4 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-end dark:md:w-[35rem] dark:lg:grid-cols-1">
          <p className="max-w-[26em] text-lg font-medium md:text-xl [&_a]:pointer-events-auto">
            I build software end to end. I founded <a href="#handshake" className="link text-accent">Handshake NFC</a>, and I study Computer Science.
          </p>
          <div>
            <div role="group" aria-label="Sorting algorithm" className="pointer-events-auto flex flex-wrap gap-x-5 dark:hidden">
              {algorithms.map((name) => (
                <button key={name} type="button" className="control" aria-pressed={algorithm === name} onClick={() => sort(name)}>
                  {names[name]}
                </button>
              ))}
              <button type="button" className="control lg:ml-auto" onClick={() => sort(algorithm)}>Shuffle</button>
            </div>
            <div className="relative mt-2 max-w-[44ch]">
              <SkipOpening />
              <p className="text-soft">
                <span ref={count} aria-hidden="true" className="absolute inset-x-0 top-0 hidden text-ink in-data-opening:block" />
                <span className="note dark:hidden">
                  Each line is one of my 36 projects, being sorted by its first commit. <Invite />
                  <span ref={progress} className="hidden h-[1.625rem] whitespace-nowrap [contain:strict] md:block" />
                </span>
                <span className="note hidden dark:inline">
                  {formatNumber(totalCommits)} commits. Each line is one of my 36 projects, each row one of the {activeDays.length} days I committed, and the marks grow with the day’s work. <Invite />
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div
        role="slider"
        tabIndex={0}
        aria-label="My projects, newest to oldest"
        aria-valuemin={1}
        aria-valuemax={THREADS}
        aria-valuenow={(picked ?? HANDSHAKE) + 1}
        aria-valuetext={`${current.name}, ${current.detail}`}
        className={`absolute inset-0 touch-pan-y -outline-offset-4! select-none ${picked === null ? '' : 'cursor-pointer'}`}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={() => pick(null)}
        onPointerDown={(event) => { touching.current = event.pointerType !== 'mouse'; pickAt(event); }}
        onPointerMove={(event) => { touching.current = event.pointerType !== 'mouse'; pickAt(event); }}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') pick(null); }}
      >
        <canvas ref={canvas} aria-hidden="true" className="size-full" />
      </div>

      <div ref={tip} aria-hidden="true" className={`pointer-events-none absolute top-0 left-0 z-[2] bg-ink px-3 py-2 text-paper ${picked === null ? 'invisible' : ''}`}>
        <p className="font-semibold whitespace-nowrap">{current.name}</p>
        <p className="text-sm whitespace-nowrap">{current.detail}</p>
      </div>

      <h1
        ref={title}
        className={`pointer-events-none absolute bottom-7 left-5 text-[calc((100cqw-2.5rem)/4.14)] leading-none font-extrabold whitespace-nowrap [font-stretch:75%] md:bottom-9 md:left-10 md:text-[calc((100cqw-5rem)/5.92)] md:[font-stretch:100%] ${ready ? 'opacity-0' : ''}`}
        style={{ marginBottom: '-0.2em' }}
      >
        {profile.name}
        <span ref={baseline} aria-hidden="true" className="inline-block" />
      </h1>
      <span className="sr-only">{dark ? 'The drawing shows my commit history.' : 'The drawing shows my projects being sorted.'}</span>
    </section>
  );
}

function Invite() {
  return (
    <>
      <span className="pointer-coarse:hidden">Point at one to read it.</span>
      <span className="hidden pointer-coarse:inline">Tap one to read it.</span>
    </>
  );
}
