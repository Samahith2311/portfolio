import type { Link } from './types';

export const profile = {
  name: 'Samahith A',
  email: 'samahith23@hotmail.com',
  college: 'Maharaja Institute of Technology Mysore',
  classOf: 2028,
} as const;

export const handshake = {
  site: 'https://www.nfchandshake.in',
  demo: 'https://www.nfchandshake.in/u/demo',
} as const;

export const elsewhere: readonly Link[] = [
  { label: 'GitHub', href: 'https://github.com/Samahith2311' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/samahith23a/' },
  { label: 'Take U Forward', href: 'https://takeuforward.org/profile/samahith23' },
  { label: 'Google Skills', href: 'https://www.skills.google/public_profiles/3c047d1f-31d7-4097-b95d-598e236edf0f' },
];

export const sections: readonly Link[] = [
  { label: 'Handshake NFC', href: '#handshake' },
  { label: 'Work', href: '#work' },
  { label: 'All projects', href: '#all' },
  { label: 'Journey', href: '#journey' },
  { label: 'Contact', href: '#contact' },
];
