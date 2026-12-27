import { projects } from '../../data/projects.ts';
import { activeDays, dayIndex } from '../history.ts';

export interface Commit {
  thread: number;
  day: number;
  /** Position within its day, and how many commits that project got that day. */
  at: number;
  of: number;
  /** Position within its project, first commit first. */
  nth: number;
  /** Place in my history from 0 to 1, half by count and half by date, so busy days take longer to pass. */
  when: number;
}

/** Every commit I made, oldest first. */
export const commits: readonly Commit[] = (() => {
  const all = projects.flatMap((project, thread) => {
    let nth = 0;
    return project.days.flatMap(([day, of]) => Array.from({ length: of }, (_, at) => ({ thread, day, at, of, nth: nth++, when: 0 })));
  });
  all.sort((a, b) => a.day - b.day || a.at / a.of - b.at / b.of);
  all.forEach((commit, i) => {
    commit.when = (i / all.length + (dayIndex(commit.day) + commit.at / commit.of) / activeDays.length) / 2;
  });
  return all;
})();
