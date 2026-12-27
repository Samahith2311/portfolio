import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

/** The two themes, read from the one place they are defined. */
const [light, dark] = read('app/globals.css').split("[data-theme='dark'] {").map((css) =>
  Object.fromEntries([...css.matchAll(/--(\w+): (#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex])));

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

test('text colours reach 4.5 to 1 on the page in both themes', () => {
  for (const theme of [light, dark]) {
    for (const name of ['ink', 'soft', 'accent']) assert.ok(contrast(theme[name], theme.paper) >= 4.5, `${name} ${theme[name]} on ${theme.paper}`);
  }
});

test('the favicon and the browser bar use colours from the palette', () => {
  const known = new Set([...Object.values(light), ...Object.values(dark)]);
  for (const file of ['app/icon.svg', 'app/layout.tsx']) {
    const used = read(file).match(/#[0-9a-f]{6}\b/gi) ?? [];
    assert.ok(used.length > 0, file);
    for (const hex of used) assert.ok(known.has(hex.toLowerCase()), `${file} uses ${hex}`);
  }
});

test('the line colour is never used for text', () => {
  for (const file of globSync('src/**/*.{ts,tsx,css}', { cwd: new URL('..', import.meta.url) })) {
    const code = readFileSync(new URL(`../${file.replaceAll('\\', '/')}`, import.meta.url), 'utf8');
    assert.doesNotMatch(code, /text-line\b|[^-]color: var\(--line\)/, file);
  }
});
