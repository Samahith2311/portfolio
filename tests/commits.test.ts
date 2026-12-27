import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projects } from '../src/data/projects.ts';
import { totalCommits } from '../src/lib/history.ts';
import { commits } from '../src/lib/threads/commits.ts';

test('the opening has one piece per commit, each on its own project', () => {
  assert.equal(commits.length, totalCommits);
  projects.forEach((project, thread) => assert.equal(commits.filter((c) => c.thread === thread).length, project.commits, project.name));
});

test('commits run from oldest to newest', () => {
  for (let i = 1; i < commits.length; i++) {
    assert.ok(commits[i].day >= commits[i - 1].day);
    assert.ok(commits[i].when >= commits[i - 1].when);
  }
  assert.ok(commits[0].when >= 0 && commits[commits.length - 1].when <= 1);
});
