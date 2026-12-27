import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projects } from '../src/data/projects.ts';
import { commits } from '../src/lib/threads/commits.ts';
import { hangingTile, knots } from '../src/lib/threads/hanging.ts';

const hanger = { left: 12, right: 378, top: 100, bottom: 500 };
const marks = knots(hanger);

test('every project has one mark per day it was worked on, inside the drawing', () => {
  projects.forEach((project, thread) => assert.equal(marks.filter((m) => m.thread === thread).length, project.days.length, project.name));
  for (const { x, y } of marks) assert.ok(x > hanger.left && x < hanger.right && y > hanger.top && y < hanger.bottom);
});

test('newer days hang higher', () => {
  const sorted = [...marks].sort((a, b) => b.day - a.day);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].y >= sorted[i - 1].y);
});

test('every commit lands on the mark of its own day', () => {
  for (const { thread, day, at, of } of commits) {
    const mark = marks.find((m) => m.thread === thread && m.day === day)!;
    const tile = hangingTile(mark, at, of);
    assert.equal(tile.x, mark.x);
    assert.ok(tile.top >= mark.y - mark.h - 0.01 && tile.top <= mark.y + mark.h);
  }
});
