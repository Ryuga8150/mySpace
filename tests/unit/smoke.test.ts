import { describe, expect, it } from 'vitest';

// Smoke test (T1): proves Vitest runs TypeScript tests in this project.
function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

describe('smoke', () => {
  it('runs a TypeScript unit test', () => {
    expect(sum([1, 2, 3])).toBe(6);
  });
});
