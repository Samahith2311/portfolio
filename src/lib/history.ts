import { projects } from '../data/projects.ts';

const EPOCH = Date.UTC(2025, 5, 1);
const DAY_MS = 864e5;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const totalCommits = projects.reduce((sum, p) => sum + p.commits, 0);

/** Every day I committed on, in order. The site's time axes use one step per active day. */
export const activeDays: readonly number[] = [...new Set(projects.flatMap((p) => p.days.map(([day]) => day)))].sort((a, b) => a - b);

const order = new Map(activeDays.map((day, i) => [day, i]));
export const dayIndex = (day: number): number => order.get(day) ?? 0;

export const busiestDay = Math.max(...projects.flatMap((p) => p.days.map(([, n]) => n)));

export function formatDay(day: number): string {
  const date = new Date(EPOCH + day * DAY_MS);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** Commits in one month, written the way `formatDay` does: "Dec 2026". */
export const monthCommits = (month: string): number =>
  projects.reduce((sum, { days }) => sum + days.reduce((n, [day, commits]) => (formatDay(day).endsWith(month) ? n + commits : n), 0), 0);

/** "28 to 29 Oct 2026", leaving out whatever both ends share. */
export function formatSpan(first: number, last: number): string {
  if (first === last) return formatDay(first);
  const [a, b] = [first, last].map((day) => formatDay(day).split(' '));
  const start = a[2] !== b[2] ? a : a[1] !== b[1] ? a.slice(0, 2) : a.slice(0, 1);
  return `${start.join(' ')} to ${b.join(' ')}`;
}

const grouped = new Intl.NumberFormat('en-US');
export const formatNumber = (n: number): string => grouped.format(n);
export const countCommits = (n: number): string => `${formatNumber(n)} commit${n === 1 ? '' : 's'}`;
