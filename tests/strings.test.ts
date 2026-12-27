import assert from 'node:assert/strict';
import { test } from 'node:test';
import { THREADS } from '../src/lib/threads/shapes.ts';
import { Strings } from '../src/lib/threads/strings.ts';

const across = (thread: number) => 20 + thread * 38;
const make = () => {
  const strings = new Strings();
  strings.fit(100, 700, 38);
  return strings;
};
const run = (strings: Strings, seconds: number) => {
  let moving = true;
  for (let t = 0; t < seconds && moving; t += 1 / 60) moving = strings.step(1 / 60);
  return moving;
};

test('threads lean away from a pointer and hang straight again after it', () => {
  const strings = make();
  strings.hold(across(10) + 10, 400, across);
  run(strings, 1);
  assert.ok(strings.aside(10, 400) < -5 && strings.aside(11, 400) > 5);
  assert.ok(Math.abs(strings.aside(10, 100)) < 1e-6, 'fixed at the top');
  assert.equal(strings.isBent(30), false);
  strings.release();
  assert.equal(run(strings, 4), false, 'comes to rest');
  assert.equal(strings.isBent(10), false);
});

test('a pluck and a wave stay within bounds and settle', () => {
  const strings = make();
  strings.pluck(across(5), 300, across);
  strings.wave(across(THREADS - 1), 300, across, 2400);
  for (let t = 0; t < 5; t += 1 / 60) {
    strings.step(1 / 60);
    for (let i = 0; i < THREADS; i++) assert.ok(Math.abs(strings.aside(i, 300)) < 90);
  }
  assert.equal(strings.step(1 / 60), false);
});
