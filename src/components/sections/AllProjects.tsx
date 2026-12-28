'use client';

import Image from 'next/image';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ProjectThread } from '@/components/ProjectThread';
import { previews } from '@/data/previews';
import { projects } from '@/data/projects';
import type { Project } from '@/data/types';
import { formatNumber } from '@/lib/history';

const orders = {
  newest: { label: 'Newest', compare: (a: Project, b: Project) => projects.indexOf(a) - projects.indexOf(b) },
  commits: { label: 'Most commits', compare: (a: Project, b: Project) => b.commits - a.commits || a.name.localeCompare(b.name) },
  name: { label: 'A to Z', compare: (a: Project, b: Project) => a.name.localeCompare(b.name) },
} as const;
type Order = keyof typeof orders;

const toolCounts = new Map<string, number>();
for (const { tools } of projects) for (const tool of tools) toolCounts.set(tool, (toolCounts.get(tool) ?? 0) + 1);
const tools = [...toolCounts].filter(([, n]) => n > 1).sort(([a, m], [b, n]) => n - m || a.localeCompare(b));

/** Rows are close together for a mouse, and tall enough for a finger. */
const cell = 'flex min-h-8 items-center max-lg:min-h-11 pointer-coarse:min-h-11';

export function AllProjects() {
  const [order, setOrder] = useState<Order>('newest');
  const [tool, setTool] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const before = useRef<Map<string, number>>(null);

  const shown = useMemo(() => projects.filter((p) => !tool || p.tools.includes(tool)).sort(orders[order].compare), [order, tool]);

  const rows = () => [...(list.current?.children ?? [])] as HTMLElement[];
  const remember = () => { before.current = new Map(rows().map((row) => [row.id, row.getBoundingClientRect().top])); };

  /* Rows slide from where they were to where they now belong. */
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const row of rows()) {
      const from = old.get(row.id);
      const distance = from === undefined ? 0 : from - row.getBoundingClientRect().top;
      if (distance) row.animate([{ transform: `translateY(${distance}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    }
  }, [shown]);

  return (
    <section id="all" aria-labelledby="all-title" className="page pt-24 md:pt-40">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 pb-6">
        <h2 id="all-title" className="text-2xl">All 36 projects</h2>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div role="group" aria-label="Order" className="flex gap-5">
            {(Object.keys(orders) as Order[]).map((key) => (
              <button key={key} type="button" className="control" aria-pressed={order === key} onClick={() => { remember(); setOrder(key); }}>
                {orders[key].label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <span className="text-soft">Tool</span>
            <select value={tool} onChange={(event) => { remember(); setTool(event.target.value); }} className="min-h-11 border-b-2 border-ink bg-paper pr-2">
              <option value="">Any ({projects.length})</option>
              {tools.map(([name, n]) => <option key={name} value={name}>{name} ({n})</option>)}
            </select>
          </label>
        </div>
      </div>

      <p className="pb-6 text-sm text-soft">Each thread runs across the 66 days I committed, from 6 June 2025 to 27 December 2026.</p>
      <ul ref={list}>
        {shown.map((project) => {
          const shot = previews[project.id];
          const open = preview === project.id;
          const mine = project.id === 'handshake';
          return (
            <li key={project.id} id={`project-${project.id}`} className="bg-paper pt-3 transition-colors duration-700">
              <div className="swings grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 lg:grid-cols-[11rem_minmax(0,1fr)_3rem_10.5rem] lg:gap-x-6 xl:grid-cols-[16rem_minmax(0,1fr)_3rem_10.5rem]">
                <h3 className={`max-lg:col-span-2 max-lg:text-lg xl:text-lg ${mine ? 'text-accent' : ''}`}>{project.name}</h3>
                <p className="text-soft max-lg:col-span-2">{project.what}</p>
                <p className="font-semibold lg:text-right">
                  {formatNumber(project.commits)}<span className="font-normal text-soft lg:sr-only"> {project.commits === 1 ? 'commit' : 'commits'}</span>
                </p>
                <p className="flex justify-end gap-x-4">
                  {shot && (
                    <button type="button" className={`link ${cell}`} aria-expanded={open} aria-controls={`preview-${project.id}`} onClick={() => setPreview(open ? null : project.id)}>
                      {open ? 'Close' : 'Preview'}<span className="sr-only"> {project.name}</span>
                    </button>
                  )}
                  {project.live && <Out href={project.live} name={project.name}>Visit</Out>}
                  {project.code && <Out href={project.code} name={project.name}>Code</Out>}
                  {!project.code && !project.live && <span className={`text-soft ${cell}`}>Private</span>}
                </p>
              </div>
              {shot && (
                <div id={`preview-${project.id}`} hidden={!open} className="py-4 lg:pl-[12.5rem] xl:pl-[17.5rem]">
                  <Image src={shot.image} alt={shot.alt} className="w-full max-w-[720px]" sizes="(width >= 48rem) 720px, 100vw" />
                </div>
              )}
              {/* The project's own thread closes its row, in place of a plain line. */}
              <div className="draws">
                <ProjectThread days={project.days} accent={mine} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Out({ href, name, children }: { href: string; name: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className={`link ${cell}`}>
      {children}<span className="sr-only">, {name}</span>
    </a>
  );
}
