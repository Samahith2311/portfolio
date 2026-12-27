import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projects } from '../src/data/projects.ts';
import { examples, skills } from '../src/lib/skills.ts';

test('each skill counts exactly the projects that list it', () => {
  for (const { name, threads } of skills) assert.deepEqual(threads, projects.flatMap(({ tools }, i) => (tools.includes(name) ? [i] : [])), name);
});

test('no skill names the client project as an example', () => {
  for (const skill of skills) assert.ok(examples(skill).length > 0 && !examples(skill).includes('Client project'), skill.name);
});
