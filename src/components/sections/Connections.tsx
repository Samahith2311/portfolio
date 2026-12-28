'use client';

import { useEffect, useRef, useState } from 'react';
import { projects } from '@/data/projects';
import { countCommits } from '@/lib/history';
import { HANDSHAKE, THREADS } from '@/lib/threads/shapes';

const ROW = 56;
const BEND = 14;

/** Everything is worked out from the width, so the lines need no measuring of the rows. */
function layout(width: number) {
  const phone = width < 768;
  const margin = width < 1024 ? 12 : 40;
  const gap = phone ? 2.4 : 6;
  /** The stretch where the threads gather from across the page into one cord. */
  const gather = phone ? 200 : 300;
  const slot = (width - margin * 2) / THREADS;
  const cord = (thread: number) => width - margin - (THREADS - thread - 0.5) * gap;
  const end = cord(0) - BEND - (phone ? 6 : 24);
  const row = (thread: number) => gather + thread * ROW + ROW / 2;
  return {
    margin,
    end,
    gather,
    row,
    height: gather + THREADS * ROW,
    /* Down from where it hangs under my name, into the cord, and off to its project. The leftmost leaves first, so none cross. */
    path(thread: number) {
      const [from, x, y] = [margin + (thread + 0.5) * slot, cord(thread), row(thread)];
      return `M${from} 0C${from} ${gather / 2} ${x} ${gather / 2} ${x} ${gather}V${y - BEND}Q${x} ${y} ${x - BEND} ${y}H${end}`;
    },
  };
}

/**
 * The threads from the hero carry on down the page, one to each project. They
 * are drawn as far as you have scrolled, and a project lights up when its thread
 * reaches it. Scrolling is untouched. With reduced motion they are simply there.
 */
export function Connections() {
  const section = useRef<HTMLElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const resizer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    resizer.observe(section.current!);
    return () => resizer.disconnect();
  }, []);

  useEffect(() => {
    if (!width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { row, height } = layout(width);
    const [outer, svg, rows] = [section.current!, lines.current!, [...list.current!.children] as HTMLElement[]];
    let frame = 0;
    const paint = () => {
      frame = 0;
      /* The ends of the threads keep a little above the foot of the screen. */
      const drawn = Math.max(0, Math.min(height, innerHeight * 0.78 - outer.getBoundingClientRect().top));
      svg.style.clipPath = `inset(0 0 ${height - drawn}px 0)`;
      rows.forEach((item, thread) => item.toggleAttribute('data-waiting', row(thread) > drawn));
    };
    const draw = () => { frame ||= requestAnimationFrame(paint); };
    paint();
    addEventListener('scroll', draw, { passive: true });
    addEventListener('resize', draw);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('scroll', draw);
      removeEventListener('resize', draw);
    };
  }, [width]);

  const shape = width ? layout(width) : null;
  /* Handshake NFC is drawn last, so its thread lies on top. */
  const threads = [...projects.keys()].sort((a, b) => Number(a === HANDSHAKE) - Number(b === HANDSHAKE));
  return (
    <section ref={section} aria-label="Where each thread leads" className="relative">
      {shape && (
        <svg ref={lines} aria-hidden="true" width={width} height={shape.height} fill="none" className="pointer-events-none absolute top-0 left-0">
          {threads.map((thread) => (
            <g key={projects[thread].id} className={thread === HANDSHAKE ? '[--thread:var(--accent)]' : '[--thread:var(--line)]'}>
              <path d={shape.path(thread)} stroke="var(--thread)" strokeWidth={thread === HANDSHAKE ? 3 : width < 768 ? 1.2 : 2} />
              <circle cx={shape.end} cy={shape.row(thread)} r={thread === HANDSHAKE ? 6 : 4} fill="var(--thread)" />
            </g>
          ))}
        </svg>
      )}
      <ul ref={list} className="pt-[200px] md:pt-[300px]">
        {projects.map((project, thread) => {
          const href = thread === HANDSHAKE ? '#handshake' : (project.live ?? project.code ?? `#project-${project.id}`);
          return (
            <li key={project.id} className="flex h-14 items-center pl-3 transition-opacity duration-300 data-waiting:opacity-25 lg:pl-10" style={shape ? { width: shape.end - 14 } : undefined}>
              <a href={href} {...(href.startsWith('#') ? {} : { target: '_blank', rel: 'noopener' })} className="flex min-h-11 w-full min-w-0 flex-col justify-center pr-2 md:flex-row md:items-center md:justify-start md:gap-x-4">
                <span className={`shrink-0 truncate font-semibold max-md:max-w-full md:w-56 ${thread === HANDSHAKE ? 'text-accent' : ''}`}>{project.name}</span>
                <span className="min-w-0 flex-1 truncate text-soft max-md:hidden">{project.what}</span>
                <span className="shrink-0 text-sm text-soft md:ml-auto">{countCommits(project.commits)}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
