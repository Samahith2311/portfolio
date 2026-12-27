import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projects } from '../src/data/projects.ts';
import { phoneStops, placeThreads, shotAt, stops } from '../src/lib/threads/flight.ts';

test('the flight stops at the biggest public projects and ends at Handshake NFC', () => {
  assert.deepEqual(stops.map((thread) => projects[thread].name), ['Live Pass', 'The Orrery', 'Critter Quest', 'Handshake NFC']);
  assert.equal(projects[phoneStops.at(-1)!].id, 'handshake');
});

test('the camera never goes back or jumps', () => {
  for (const route of [stops, phoneStops]) {
    const places = placeThreads(route);
    let before = shotAt(0, places, route, 0.3);
    for (let i = 1; i <= 2000; i++) {
      const now = shotAt(i / 2000, places, route, 0.3);
      assert.ok(now.z >= before.z - 1e-9 && now.z - before.z < 0.02 && Math.abs(now.x - before.x) < 0.02, `${i}`);
      before = now;
    }
  }
});

test('every stop has the stage at some point', () => {
  const places = placeThreads(stops);
  const seen = new Set(Array.from({ length: 400 }, (_, i) => shotAt(i / 399, places, stops, 0.3)).filter(({ focus }) => focus === 1).map(({ stop }) => stop));
  assert.equal(seen.size, stops.length);
});
