import type { BadgeGroup } from './types';

export const badgeGroups: readonly BadgeGroup[] = [
  {
    name: 'Building a small language model, with Google DeepMind',
    badges: [
      { title: 'Build Your Own Small Language Model', date: '3 Oct 2026' },
      { title: 'Train a Small Language Model', date: '13 Oct 2026' },
      { title: 'Represent Your Language Data', date: '18 Oct 2026' },
      { title: 'Design and Train Neural Networks', date: '25 Oct 2026' },
      { title: 'Discover the Transformer Architecture', date: '26 Oct 2026' },
      { title: 'Fine-Tune Your Model', date: '1 Nov 2026' },
      { title: 'Accelerate Your Model', date: '1 Nov 2026' },
      { title: 'Capstone: Develop Your Model for Real-World Impact', date: '1 Nov 2026' },
    ],
  },
  {
    name: 'Data on Google Cloud',
    badges: [
      { title: 'Introduction to Data Analytics in Google Cloud', date: '15 Nov 2026' },
      { title: 'Data Management and Storage in the Cloud', date: '24 Nov 2026' },
    ],
  },
  {
    name: 'Generative AI',
    badges: [
      { title: 'Introduction to Generative AI', date: '4 Dec 2025' },
      { title: 'Introduction to Large Language Models', date: '4 Dec 2025' },
      { title: 'Introduction to Responsible AI', date: '4 Dec 2025' },
    ],
  },
];

export const badgeCount = badgeGroups.reduce((sum, group) => sum + group.badges.length, 0);
export const league = { name: 'Diamond League', points: 17585 } as const;
