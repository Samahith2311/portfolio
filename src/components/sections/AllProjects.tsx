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

      <ul ref={list} className="border-t border-line">
        {shown.map((project) => {
          const shot = previews[project.id];
          const open = preview === project.id;
          return (
            <li key={project.id} id={`project-${project.id}`} className="border-b border-line bg-paper py-3 transition-colors duration-700 lg:py-2">
              <div className="grid grid-cols-[minmax(0,1fr)_10.5rem] items-center gap-x-4 lg:min-h-11 lg:grid-cols-[10.5rem_minmax(0,2fr)_minmax(0,1fr)_2.5rem_10.5rem] xl:grid-cols-[13rem_minmax(0,1.1fr)_minmax(0,1fr)_3rem_10.5rem] lg:gap-x-6">
                <h3 className={project.id === 'handshake' ? 'text-accent' : ''}>{project.name}</h3>
                <p className="text-soft max-lg:order-1 max-lg:col-span-2">{project.what}</p>
                <ProjectThread days={project.days} accent={project.id === 'handshake'} className="max-lg:order-2" />
                <p className="text-right">
                  {formatNumber(project.commits)}<span className="sr-only"> commits</span>
                </p>
                <p className="flex justify-end gap-x-4 max-lg:order-3">
                  {shot && (
                    <button type="button" className="link min-h-11" aria-expanded={open} aria-controls={`preview-${project.id}`} onClick={() => setPreview(open ? null : project.id)}>
                      {open ? 'Close' : 'Preview'}<span className="sr-only"> {project.name}</span>
                    </button>
                  )}
                  {project.live && <Out href={project.live} name={project.name}>Visit</Out>}
                  {project.code && <Out href={project.code} name={project.name}>Code</Out>}
                  {!project.code && !project.live && <span className="flex min-h-11 items-center text-soft">Private</span>}
                </p>
              </div>
              {shot && (
                <div id={`preview-${project.id}`} hidden={!open} className="py-4 md:pl-[14.5rem] lg:pl-[12rem] xl:pl-[14.5rem]">
                  <Image src={shot.image} alt={shot.alt} className="w-full max-w-[720px]" sizes="(width >= 48rem) 720px, 100vw" />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-soft">Each thread runs across the 66 days I committed, from 6 June 2025 to 27 December 2026.</p>
    </section>
  );
}

function Out({ href, name, children }: { href: string; name: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="link flex min-h-11 items-center">
      {children}<span className="sr-only">, {name}</span>
    </a>
  );
}
