import { projects } from './projects.ts';
import type { WorkCard } from './types';

const orrery = projects.find(({ id }) => id === 'orrery')!;

/** The seven builds I show first. Each has one line and one number, and both come from my own records. */
export const work: readonly WorkCard[] = [
  {
    id: 'zerotrust',
    line: 'Joins identity and cloud logs into attack chains, and shows what is at risk.',
    number: '2nd',
    counts: 'place at HACKMITTEN 3.0, a 24-hour hackathon, with Team F40',
  },
  {
    id: 'mirror',
    line: 'Mirrors a Windows screen over the network, and sends mouse and touch back.',
    number: '5%',
    counts: 'of packets lost, and every one repaired, in my localhost tests',
  },
  {
    id: 'bus',
    line: 'Tells students when their bus will reach their stop, in English and Kannada.',
    number: '10 s',
    counts: 'between position reports from the driver’s phone',
  },
  {
    id: 'orrery',
    line: 'A mechanical solar system you turn by scrolling, with every model made in code.',
    number: String(orrery.commits),
    counts: 'commits, all on 27 December 2026',
  },
  {
    id: 'sentinel',
    line: 'A security console that ships with its own attacker. A team project.',
    number: '16',
    counts: 'safe scenarios to test it with: 11 attacks and 5 harmless controls',
  },
  {
    id: 'critter',
    line: 'A 3D monster-catching game that runs in the browser, with an ending.',
    number: '2',
    counts: 'towns to explore, and two badges to win',
  },
  {
    id: 'forensi',
    line: 'Can several damaged CCTV frames recover a face better than one? My main idea failed, and the report says so.',
    number: '3',
    counts: 'people in the final test, none seen by the system before',
  },
];
