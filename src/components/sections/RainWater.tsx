'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { firstHeights, rainCode, rainSource, TALLEST, traceRain } from '@/lib/rain';

const STEP_MS = 620;
const percent = (units: number) => `${(units / TALLEST) * 100}%`;

export function RainWater() {
  const [heights, setHeights] = useState(firstHeights);
  const steps = useMemo(() => traceRain(heights), [heights]);
  /* Start on the answer, so the drawing means something before anyone presses play. */
  const [at, setAt] = useState(() => traceRain(firstHeights).length - 1);
  const [playing, setPlaying] = useState(false);
  const [column, setColumn] = useState(0);
  const plot = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLPreElement>(null);
  const last = steps.length - 1;
  const now = steps[Math.min(at, last)];

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (at < last) setAt(at + 1);
      if (at >= last - 1) setPlaying(false);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, at, last]);

  /* Keep the running line in sight when the listing scrolls sideways or down. */
  useEffect(() => {
    const box = code.current!;
    const line = box.children[now.line] as HTMLElement;
    if (box.scrollHeight > box.clientHeight) box.scrollTop = line.offsetTop - box.clientHeight / 2;
  }, [now.line]);

  const go = (step: number) => {
    setPlaying(false);
    setAt(Math.max(0, Math.min(last, step)));
  };
  const setHeight = (index: number, value: number) => {
    const height = Math.max(0, Math.min(TALLEST, value));
    if (heights[index] === height) return;
    const next = heights.map((old, i) => (i === index ? height : old));
    setPlaying(false);
    setHeights(next);
    setAt(traceRain(next).length - 1);
  };
  const drawAt = (event: PointerEvent) => {
    const box = plot.current!.getBoundingClientRect();
    const index = Math.floor(((event.clientX - box.left) / box.width) * heights.length);
    if (index < 0 || index >= heights.length) return;
    setColumn(index);
    setHeight(index, Math.round(((box.bottom - event.clientY) / box.height) * TALLEST));
  };
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const up = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    const along = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!up && !along) return;
    event.preventDefault();
    if (up) return setHeight(index, heights[index] + up);
    const next = (index + along! + heights.length) % heights.length;
    setColumn(next);
    (plot.current!.children[next] as HTMLElement).focus();
  };

  return (
    <section aria-labelledby="rain-title" className="page pt-24 md:pt-40">
      <div className="grid gap-x-6 gap-y-10 md:grid-cols-12">
        <div className="min-w-0 md:col-span-7">
          <h2 id="rain-title" className="text-2xl">Trapping rain water</h2>
          <p className="mt-3 max-w-[56ch] text-soft">
            One of my Take U Forward solutions, running line by line. Drag across the bars to change the heights.
          </p>

          <div
            ref={plot}
            role="group"
            aria-label="Bar heights. Left and right move between bars, up and down change one."
            className="mt-8 grid h-72 touch-none cursor-row-resize grid-cols-12 border-b-2 border-line bg-[linear-gradient(color-mix(in_srgb,var(--line)_30%,transparent)_1px,transparent_1px)] bg-[size:100%_20%] select-none md:h-96"
            onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); drawAt(event); }}
            onPointerMove={(event) => { if (event.buttons) drawAt(event); }}
          >
            {heights.map((height, i) => {
              const pointed = i === now.left || i === now.right;
              return (
                <div
                  key={i}
                  role="slider"
                  tabIndex={i === column ? 0 : -1}
                  aria-label={`Bar ${i + 1}`}
                  aria-orientation="vertical"
                  aria-valuemin={0}
                  aria-valuemax={TALLEST}
                  aria-valuenow={height}
                  onKeyDown={(event) => onKeyDown(event, i)}
                  className="relative mx-px h-full md:mx-1"
                >
                  <span className="absolute inset-x-0 bottom-0 border-t-2 border-line bg-line/35 transition-[height] duration-300 ease-out" style={{ height: now.held[i] ? percent(height + now.held[i]) : 0, borderTopWidth: now.held[i] ? 2 : 0 }} />
                  <span className={`absolute inset-x-0 bottom-0 ${pointed ? 'bg-ink' : 'bg-line'}`} style={{ height: percent(height) }} />
                </div>
              );
            })}
          </div>
          <div aria-hidden="true" className="grid grid-cols-12 text-center text-sm font-semibold">
            {heights.map((_, i) => (
              <span key={i} className="h-6 pt-1">{[i === now.left && 'L', i === now.right && 'R'].filter(Boolean).join(' ')}</span>
            ))}
          </div>

          <p className="mt-4 min-h-14 text-lg md:min-h-7" aria-live={playing ? 'off' : 'polite'}>{now.say}</p>
          <dl className="mt-3 flex flex-wrap gap-x-6 font-mono text-sm text-soft">
            {(['left', 'right', 'leftMax', 'rightMax', 'water'] as const).map((name) => (
              <div key={name} className="flex gap-2"><dt>{name}</dt><dd className="min-w-[2ch] text-ink">{now[name]}</dd></div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" className="button min-w-24 justify-center" onClick={() => { if (!playing && at >= last) setAt(0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play'}</button>
            <button type="button" className="link min-h-11" onClick={() => go(at - 1)}>Back</button>
            <button type="button" className="link min-h-11" onClick={() => go(at + 1)}>Step</button>
            <input type="range" min={0} max={last} value={Math.min(at, last)} onChange={(event) => go(Number(event.target.value))} aria-label="Step through the run" className="h-11 min-w-40 flex-1 accent-ink" />
          </div>
        </div>

        <div className="min-w-0 md:col-span-5">
          <pre ref={code} tabIndex={0} aria-label="Solution in C++" className="relative max-h-80 overflow-auto font-mono text-[0.8125rem] leading-[1.375rem] md:max-h-none">
            {rainCode.map((line, i) => (
              <code key={i} className={`block w-max min-w-full px-3 ${i === now.line ? 'bg-ink text-paper' : ''}`}>{line || ' '}</code>
            ))}
          </pre>
          <a href={rainSource} target="_blank" rel="noopener" className="link mt-4 ml-3 inline-flex min-h-11 items-center">See this file on GitHub</a>
        </div>
      </div>
    </section>
  );
}
