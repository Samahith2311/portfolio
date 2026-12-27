/** Days since 1 June 2025, and the commits I made that day. */
export type DayCount = readonly [day: number, commits: number];

export interface Project {
  id: string;
  name: string;
  what: string;
  tools: readonly string[];
  commits: number;
  days: readonly DayCount[];
  /** Public repository. Private projects never carry one. */
  code?: string;
  live?: string;
  status: 'public' | 'private' | 'client';
}

/** One card in the selected work: a plain line, and a number with the words that say what it counts. */
export interface WorkCard {
  id: string;
  line: string;
  number: string;
  counts: string;
}

export type CommitMessage = readonly [day: number, projectId: string, text: string];

export interface Link {
  label: string;
  href: string;
}

export interface Badge {
  title: string;
  date: string;
}

export interface BadgeGroup {
  name: string;
  badges: readonly Badge[];
}

export interface Milestone {
  when: string;
  title: string;
  /** One or two sentences, shown on a tap. */
  more: string;
  /** Learning runs beside the main line, plans are still ahead. */
  kind: 'built' | 'learned' | 'ahead';
}
