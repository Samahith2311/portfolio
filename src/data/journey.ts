import { countCommits, monthCommits } from '../lib/history.ts';
import type { Milestone } from './types';

export const milestones: readonly Milestone[] = [
  { when: 'June 2025', title: 'First project on GitHub', more: 'Untrip, a trip planner from a hackathon.', kind: 'built' },
  { when: 'December 2025', title: 'First Google Cloud badges', more: 'On generative AI, large language models and responsible AI.', kind: 'learned' },
  { when: 'August and September 2026', title: 'LeetCode and small web tools', more: 'Such as a word counter and a bestseller tracker.', kind: 'built' },
  { when: 'October 2026', title: '2nd place at HACKMITTEN 3.0', more: 'On 28 and 29 October, with the Zero Trust Engine. SENTINEL-X began the same month.', kind: 'built' },
  { when: 'October and November 2026', title: 'Google DeepMind’s language model series', more: 'Eight badges, ending with a capstone. Then two on data in Google Cloud.', kind: 'learned' },
  { when: 'November 2026', title: 'Started Handshake NFC', more: 'EcoReport and the EV charging warehouse began the same month.', kind: 'built' },
  { when: 'December 2026', title: 'My busiest month', more: `${countCommits(monthCommits('Dec 2026'))}, on the College Bus Tracker, MirrorSync, ForensiFace, Critter Quest and more. My 365-day streak began on the 12th.`, kind: 'built' },
  { when: 'January 2027', title: 'Commit 45 starts', more: 'Take U Forward’s challenge begins on the 1st. I am aiming to finish in the top 500.', kind: 'ahead' },
];

export const alsoDoing: readonly string[] = [
  'I lead the Robotics and Drones Lab club at my college.',
  'I am a student coordinator for a three-day workshop on AI agents.',
  'I am preparing for Google Summer of Code.',
];
