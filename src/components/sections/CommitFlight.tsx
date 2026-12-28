'use client';

import { useEffect, useRef } from 'react';
import { projects } from '@/data/projects';
import { countCommits } from '@/lib/history';
import { knots, across, type Hanger } from '@/lib/threads/hanging';
import { HANDSHAKE, THREADS } from '@/lib/threads/shapes';

/** How much of the scroll one thread's flight takes. The starts are spread over the rest. */
const FLIGHT = 0.22;
/** How far back a thread starts, and how far the eye is from the page, in CSS pixels. */
const DEPTH = 2200;
const EYE = 900;

interface Thread {
  id: number;
  /** The thread drawn once, at its resting size. Flying it is only moving and scaling this picture. */
  picture: HTMLCanvasElement;
  x: number;
  width: number;
  height: number;
}

/** When a thread sets off. The list runs newest first, so the last one goes first. */
const start = (id: number) => -0.1 + ((THREADS - 1 - id) / (THREADS - 1)) * (1.1 - FLIGHT);
const ease = (k: number) => 1 - (1 - k) ** 3;

/**
 * One thread for each project flies in from far back, oldest first, and takes
 * its place. The picture stays put while the page scrolls past, so scrolling
 * itself is untouched, and scrolling back plays it backwards.
 */
export function CommitFlight() {
  const section = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const [outer, inner, surface] = [section.current!, view.current!, canvas.current!];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = surface.getContext('2d')!;
    let threads: Thread[] = [];
    let top = 0;
    let frame = 0;
    /** How far the picture has got, and when it was last moved. It glides after the scroll, so a wheel's steps do not show. */
    let flown = -1;
    let last = 0;
    let named = -2;

    const progress = () => {
      const box = outer.getBoundingClientRect();
      /* The last part of the way holds the finished picture still. */
      return Math.max(0, Math.min(1, -box.top / ((box.height - inner.clientHeight) * 0.85)));
    };

    const paint = (now: number) => {
      frame = 0;
      const target = progress();
      const passed = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      let next = flown < 0 ? target : flown + (target - flown) * (1 - Math.exp(-passed * 7));
      if (Math.abs(target - next) < 0.0004) next = target;
      flown = next;
      last = next === target ? 0 : now;

      const [width, height] = [surface.clientWidth, surface.clientHeight];
      const [cx, cy] = [width / 2, height / 2];
      ctx.clearRect(0, 0, width, height);
      let latest = -1;
      /* Newest first, which is farthest first, so the nearer threads lie on top. */
      for (const { id, picture, x, width: w, height: h } of threads) {
        const k = Math.min(1, (next - start(id)) / FLIGHT);
        if (k <= 0) continue;
        if (latest < 0) latest = id;
        const left = 1 - ease(k);
        const scale = EYE / (EYE + DEPTH * left);
        /* Each one comes from its own side of a wide circle. */
        const turn = id * 2.4;
        const px = cx + (x + Math.cos(turn) * width * 0.9 * left - cx) * scale;
        const py = cy + (top + Math.sin(turn) * height * 0.7 * left - cy) * scale;
        ctx.globalAlpha = Math.min(1, k * 3);
        ctx.drawImage(picture, px - (w * scale) / 2, py, w * scale, h * scale);
      }
      ctx.globalAlpha = 1;
      /* The one to name is the last to have set off. */
      if (latest !== named) {
        named = latest;
        const project = projects[latest];
        name.current!.textContent = project ? `${project.name}, ${countCommits(project.commits)}` : 'Scroll to bring them in';
      }
      if (next !== target) frame = requestAnimationFrame(paint);
    };
    const draw = () => { frame ||= requestAnimationFrame(paint); };

    const build = () => {
      const [width, height] = [surface.clientWidth, surface.clientHeight];
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const css = getComputedStyle(document.documentElement);
      const [line, accent] = [css.getPropertyValue('--line').trim(), css.getPropertyValue('--accent').trim()];
      const margin = width < 1024 ? 12 : 40;
      top = words.current!.offsetTop + words.current!.offsetHeight + 16;
      const hanger: Hanger = { left: margin, right: width - margin, top, bottom: height - (width < 768 ? 72 : 24) };
      const marks = knots(hanger);
      const slot = (hanger.right - hanger.left) / THREADS;
      const weight = hanger.right - hanger.left > 900 ? 2 : 1.4;

      threads = projects.map((_, id) => {
        const mine = marks.filter((mark) => mark.thread === id);
        const [w, h] = [Math.max(slot, 6), hanger.bottom - top];
        const picture = document.createElement('canvas');
        picture.width = Math.ceil(w * ratio);
        picture.height = Math.ceil(h * ratio);
        const pen = picture.getContext('2d')!;
        pen.scale(ratio, ratio);
        pen.fillStyle = id === HANDSHAKE ? accent : line;
        /* The thread hangs down to the project's first day, the lowest of its marks. */
        pen.fillRect(w / 2 - weight / 2, 0, weight, Math.max(...mine.map((mark) => mark.y)) - top);
        pen.beginPath();
        for (const mark of mine) {
          pen.moveTo(w / 2 + mark.w, mark.y - top);
          pen.ellipse(w / 2, mark.y - top, mark.w, mark.h, 0, 0, Math.PI * 2);
        }
        pen.fill();
        return { id, picture, x: across(hanger, id), width: w, height: h };
      });
      flown = -1;
      named = -2;
      draw();
    };

    let size = '';
    const resizer = new ResizeObserver(() => {
      const next = `${surface.clientWidth}x${surface.clientHeight}`;
      if (next !== size) build();
      size = next;
    });
    resizer.observe(surface);
    const themes = new MutationObserver(build);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    addEventListener('scroll', draw, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      themes.disconnect();
      removeEventListener('scroll', draw);
    };
  }, []);

  return (
    <section ref={section} aria-label="My projects, oldest first" className="h-[320svh] motion-reduce:hidden [@media(scripting:none)]:hidden [@media(height<30rem)]:hidden">
      <div ref={view} className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
        <div ref={words} className="relative z-[1] px-5 pt-6 md:px-10 md:pt-20">
          <h2 className="text-2xl md:text-4xl">{THREADS} projects, oldest first</h2>
          <p ref={name} aria-hidden="true" className="mt-2 min-h-[3.25rem] text-soft">Scroll to bring them in</p>
        </div>
      </div>
    </section>
  );
}
