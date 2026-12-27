'use client';

import { useState } from 'react';
import { Strands } from '@/components/Strands';
import { badgeCount, badgeGroups, league } from '@/data/badges';
import { elsewhere } from '@/data/profile';
import { projects } from '@/data/projects';
import { countCommits, formatNumber } from '@/lib/history';
import { examples, skills } from '@/lib/skills';

const publicProfile = elsewhere.find(({ label }) => label === 'Google Skills')!;
const list = new Intl.ListFormat('en-GB');

/** Pick a tool and the projects that use it light up. */
export function Skills() {
  const [picked, setPicked] = useState(skills[0]);
  const { name, threads } = picked;
  const named = examples(picked);
  return (
    <section id="skills" aria-labelledby="skills-title" className="page pt-24 md:pt-40">
      <h2 id="skills-title" className="text-2xl md:text-3xl">What I build with</h2>
      <p className="mt-3 text-soft">Tap a tool to see which of my {projects.length} projects use it.</p>
      <div className="mt-8 grid gap-x-10 md:grid-cols-12">
        {/* On phones the answer stays in view while the tools scroll under it. */}
        <div className="bg-paper transition-colors duration-700 max-md:sticky max-md:top-0 max-md:z-[1] max-md:-mx-1 max-md:px-1 max-md:pt-2 max-md:pb-2 md:col-span-7">
          <Strands lit={threads} className="h-28 md:h-72" />
          <p aria-live="polite" className="mt-3 flex min-h-20 items-center gap-4">
            <span className="shrink-0 text-[5.5rem] leading-[0.8] font-extrabold [font-stretch:75%]">{threads.length}</span>{' '}
            <span>
              {threads.length === 1
                ? `project uses ${name}: ${named[0]}, with ${countCommits(projects[threads[0]].commits)}.`
                : `projects use ${name}${named.length < threads.length ? ', such as' : ':'} ${list.format(named)}.`}
            </span>
          </p>
        </div>
        <ul className="mt-1 flex flex-wrap content-start gap-x-5 md:col-span-5 md:mt-0">
          {skills.map((skill) => (
            <li key={skill.name}>
              <button type="button" aria-pressed={skill === picked} onClick={() => setPicked(skill)} className="control min-h-11 min-w-11 text-left text-lg">{skill.name}</button>
            </li>
          ))}
        </ul>
      </div>

      <h3 className="mt-16 text-xl">{badgeCount} Google Skills badges</h3>
      <p className="mt-1 text-soft">{league.name}, with {formatNumber(league.points)} points.</p>
      <div className="mt-5 border-t border-line">
        {badgeGroups.map(({ name: group, badges }) => (
          <details key={group} className="more border-b border-line">
            <summary><span><span className="font-semibold">{group}</span>, {badges.length} badges</span></summary>
            <ul className="pb-4">
              {badges.map(({ title, date }) => (
                <li key={title} className="flex items-baseline justify-between gap-6 py-1">
                  <span>{title}</span>
                  <time className="shrink-0 text-soft">{date}</time>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <a href={publicProfile.href} target="_blank" rel="noopener" className="link mt-2 inline-flex min-h-11 items-center">Check them on my public profile</a>
    </section>
  );
}
