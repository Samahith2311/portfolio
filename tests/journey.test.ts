import assert from 'node:assert/strict';
import { test } from 'node:test';
import { milestones } from '../src/data/journey.ts';
import { projects } from '../src/data/projects.ts';
import { formatDay } from '../src/lib/history.ts';

test('what December names was started or worked on that month', () => {
  for (const name of ['College Bus Tracker', 'MirrorSync', 'Critter Quest', 'ForensiFace', 'Alumni portal']) {
    assert.match(formatDay(projects.find((project) => project.name === name)!.days[0][0]), /Dec 2026$/, name);
  }
});

test('no journey point is a wall of text', () => {
  for (const { title, more } of milestones) assert.ok(title.length <= 42 && more.length <= 150, `${title}: ${more.length}`);
});
