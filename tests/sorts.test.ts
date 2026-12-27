import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SAMPLES, weave } from '../src/lib/threads/shapes.ts';
import { algorithms, recordSort, shuffled } from '../src/lib/threads/sorts.ts';

const sorted = Array.from({ length: 36 }, (_, i) => i);

for (const algorithm of algorithms) {
  test(`${algorithm} sort puts the threads in order, one move at a time`, () => {
    for (let round = 0; round < 50; round++) {
      const run = recordSort(algorithm, shuffled(36));
      assert.deepEqual(run.states.at(-1), sorted);
      assert.equal(run.states.length, run.moves + 1);
    }
  });

  test(`${algorithm} sort weaves every thread into its own slot`, () => {
    const curves = weave(recordSort(algorithm, shuffled(36)));
    curves.forEach((curve, id) => assert.ok(Math.abs(curve[SAMPLES - 1] - id) < 0.01));
  });
}
