'use client';

import { useEffect, useRef, useState } from 'react';
import { messages } from '@/data/messages';
import { projects } from '@/data/projects';
import { formatDay } from '@/lib/history';
import { CommitLens } from '@/lib/lens';

const names = new Map(projects.map((p) => [p.id, p.name]));
const rest = messages.findIndex(([, , text]) => text.startsWith('feat: teach every creature'));

export function CommitLog() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lens = useRef<CommitLens>(null);
  const [index, setIndex] = useState(rest);
  const [day, id, text] = messages[index];

  useEffect(() => {
    const surface = canvas.current!;
    const family = getComputedStyle(surface).fontFamily;
    let stop = () => {};
    let cancelled = false;
    const close = new Promise<void>((resolve) => {
      const watcher = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        resolve();
      }, { rootMargin: '100% 0px' });
      watcher.observe(surface);
      stop = () => watcher.disconnect();
    });
    close.then(() => document.fonts.load(`600 20px ${family}`)).then(() => {
      if (cancelled) return;
      const drawing = new CommitLens(surface, rest, matchMedia('(prefers-reduced-motion: reduce)'), setIndex);
      lens.current = drawing;
      const fit = () => {
        const css = getComputedStyle(document.documentElement);
        drawing.resize({
          line: css.getPropertyValue('--line').trim(),
          ink: css.getPropertyValue('--ink').trim(),
          soft: css.getPropertyValue('--soft').trim(),
          font: (weight, size) => `${weight} ${size}px ${family}`,
        });
      };
      const resizer = new ResizeObserver(fit);
      resizer.observe(surface);
      const themes = new MutationObserver(fit);
      themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      const viewer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        viewer.disconnect();
        drawing.sweep();
      }, { threshold: 0.4 });
      viewer.observe(surface);
      stop = () => {
        resizer.disconnect();
        themes.disconnect();
        viewer.disconnect();
        drawing.destroy();
      };
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  const readAt = (clientY: number) => lens.current?.moveToY(clientY - canvas.current!.getBoundingClientRect().top);
  const where = `${names.get(id)}, ${formatDay(day)}`;
  return (
    <section aria-labelledby="log-title" className="page pt-24 md:pt-40">
      <div className="grid gap-x-16 gap-y-2 pb-8 md:grid-cols-[minmax(0,1fr)_23rem] md:items-end">
        <div>
          <h2 id="log-title" className="text-lg">What I wrote when I committed</h2>
          <p className="mt-1 max-w-[52ch] text-soft">{messages.length} messages from my public repositories, first commit at the top. Move through them to read.</p>
        </div>
        <div>
          <p className="min-h-[4.5rem] text-lg font-semibold md:hidden">{text}</p>
          <p className="text-soft md:text-right">{where}</p>
          <input
            type="range"
            min={0}
            max={messages.length - 1}
            value={index}
            onChange={(event) => lens.current?.moveTo(Number(event.target.value))}
            aria-label="Commit message"
            aria-valuetext={`${text}. ${where}`}
            className="mt-1 h-11 w-full accent-ink"
          />
        </div>
      </div>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="h-[32rem] w-full touch-pan-y md:h-[46rem]"
        onPointerMove={(event) => { if (event.pointerType === 'mouse') readAt(event.clientY); }}
        onClick={(event) => readAt(event.clientY)}
      />
    </section>
  );
}
