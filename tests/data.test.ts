import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badgeCount } from '../src/data/badges.ts';
import { messages } from '../src/data/messages.ts';
import { projects } from '../src/data/projects.ts';
import { work } from '../src/data/work.ts';
import { activeDays, formatDay, formatSpan, totalCommits } from '../src/lib/history.ts';

const byId = new Map(projects.map((p) => [p.id, p]));

test('36 projects add up to 3,166 commits on 66 days', () => {
  assert.equal(projects.length, 36);
  assert.equal(totalCommits, 3166);
  assert.equal(activeDays.length, 66);
  for (const p of projects) assert.equal(p.days.reduce((sum, [, n]) => sum + n, 0), p.commits, p.name);
});

test('only public projects link to code', () => {
  for (const p of projects) if (p.status !== 'public') assert.equal(p.code, undefined, p.name);
});

test('the client is not named', () => {
  const client = projects.filter((p) => p.status === 'client');
  assert.deepEqual(client.map((p) => p.name), ['Client project']);
  assert.deepEqual(client.map((p) => p.what), ['Client work, so the details stay private.']);
});

test('commit messages come from public repositories', () => {
  assert.equal(messages.length, 151);
  for (const [, id] of messages) assert.equal(byId.get(id)?.status, 'public', id);
});

test('every work card has one short line and one number', () => {
  assert.equal(work.length, 7);
  for (const { id, line, number } of work) {
    assert.ok(byId.has(id), id);
    assert.ok(line.length <= 110, `${id}: ${line.length} characters`);
    assert.match(number, /^\d+/, id);
  }
});

test('all commits of The Orrery are on the day its card names', () => {
  assert.deepEqual(byId.get('orrery')?.days.map(([day]) => formatDay(day)), ['27 Dec 2026']);
});

test('there are 13 badges', () => assert.equal(badgeCount, 13));

test('spans drop what both ends share', () => {
  assert.equal(formatSpan(514, 515), '28 to 29 Oct 2026');
  assert.equal(formatSpan(5, 5), '6 Jun 2025');
});
