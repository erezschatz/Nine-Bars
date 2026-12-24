// The colours (docs/SPEC.md §6.2): both looks can be read.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { looks, type Colors } from '../src/look.ts';

// WCAG's contrast between two colours, from 1 to 21.
function contrast(a: string, b: string): number {
  const light = (color: string) => {
    const [r, g, blue] = [1, 3, 5].map(at => {
      const part = parseInt(color.slice(at, at + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [low, high] = [light(a), light(b)].sort((one, other) => one - other);
  return (high + 0.05) / (low + 0.05);
}

type Pair = [keyof Colors, keyof Colors];

const READ: Pair[] = [
  ['text', 'strip'], ['text', 'field'], ['text', 'key'], ['text', 'keyDown'],
  ['ink', 'chip'], ['chip', 'field'], ['accent', 'field'], ['accent', 'strip'],
];
const LINES: Pair[] = [['line', 'field'], ['line', 'key'], ['line', 'strip']];

test('text, chips, bases, OUT and the ring stand out at 4.5 to 1, and thin lines at 3 to 1, in both looks', () => {
  for (const [look, colors] of Object.entries(looks)) {
    for (const [pairs, least] of [[READ, 4.5], [LINES, 3]] as const) {
      for (const [on, under] of pairs) {
        const found = contrast(colors[on], colors[under]);
        assert.ok(found >= least, `${look}: ${on} on ${under} is ${found.toFixed(1)}`);
      }
    }
  }
});
