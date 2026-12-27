import type { StaticImageData } from 'next/image';
import critter from '@/assets/projects/critter.jpg';
import eco from '@/assets/projects/eco.jpg';
import ev from '@/assets/projects/ev.jpg';
import orrery from '@/assets/projects/orrery.jpg';
import sentinel from '@/assets/projects/sentinel.jpg';

/** Screenshots that open from the full list. The selected work shows some of them too. */
export const previews: Readonly<Record<string, { image: StaticImageData; alt: string }>> = {
  orrery: { image: orrery, alt: 'The Orrery: a brass mechanical solar system' },
  critter: { image: critter, alt: 'Critter Quest title art: three small 3D creatures on stone pedestals' },
  sentinel: { image: sentinel, alt: 'SENTINEL-X dashboard with open incidents ranked by risk' },
  eco: { image: eco, alt: 'EcoReport home page, with counts of resolved and open complaints' },
  ev: { image: ev, alt: 'EV Charging Warehouse dashboard with network totals' },
};
