import assert from 'node:assert/strict';
import { test } from 'node:test';
import { milestones } from '../src/data/journey.ts';
import { activeDays, formatDay, monthCommits } from '../src/lib/history.ts';

test('December 2026 is the month with the most commits', () => {
  const months = new Set(activeDays.map((day) => formatDay(day).split(' ').slice(1).join(' ')));
  const best = [...months].sort((a, b) => monthCommits(b) - monthCommits(a))[0];
  assert.equal(best, 'Dec 2026');
  assert.equal([...months].reduce((sum, month) => sum + monthCommits(month), 0), 3166);
});

test('no journey point is a wall of text', () => {
  for (const { title, more } of milestones) assert.ok(title.length <= 42 && more.length <= 150, `${title}: ${more.length}`);
});
