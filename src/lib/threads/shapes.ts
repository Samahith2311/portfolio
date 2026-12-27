import { projects } from '../../data/projects.ts';

export const THREADS = projects.length;
export const HANDSHAKE = projects.findIndex((p) => p.id === 'handshake');
