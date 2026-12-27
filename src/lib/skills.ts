import { projects } from '../data/projects.ts';

export interface Skill {
  name: string;
  /** Which of the 36 threads use it, by position in the project list. */
  threads: readonly number[];
}

/** Every tool that carried two projects or a hundred commits, the most used first. */
export const skills: readonly Skill[] = [...new Set(projects.flatMap(({ tools }) => tools))]
  .map((name) => ({ name, threads: projects.flatMap(({ tools }, i) => (tools.includes(name) ? [i] : [])) }))
  .filter(({ threads }) => threads.length > 1 || projects[threads[0]].commits >= 100)
  .sort((a, b) => b.threads.length - a.threads.length || commitsOn(b) - commitsOn(a));

function commitsOn({ threads }: Skill) {
  return threads.reduce((sum, i) => sum + projects[i].commits, 0);
}

/** Up to three projects to name, biggest first. The client project has no details to show, so it is not one of them. */
export function examples({ threads }: Skill): string[] {
  return threads.map((i) => projects[i]).filter(({ status }) => status !== 'client').sort((a, b) => b.commits - a.commits).slice(0, 3).map(({ name }) => name);
}
