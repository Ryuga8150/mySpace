import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { PRE_PAINT_SCRIPT } from '@/app/_state/index.ts';

/**
 * The pre-paint script (T4), run in a fake browser: a `document` with an `<html>` that records every attribute
 * it is given, in order, and a `window` whose `sessionStorage` the test controls.
 */
function run(sessionStorage: () => { getItem(key: string): string | null }) {
  const calls: Array<[string, string]> = [];
  const document = {
    documentElement: {
      setAttribute: (name: string, value: string) => void calls.push([name, value]),
    },
  };
  const window = {
    get sessionStorage() {
      return sessionStorage();
    },
  };
  vm.runInNewContext(PRE_PAINT_SCRIPT, { document, window });
  return calls;
}

const securityError = () => new DOMException('The operation is insecure.', 'SecurityError');

describe('the pre-paint script', () => {
  it('is safe to write into a <script> element as plain text', () => {
    expect(PRE_PAINT_SCRIPT.toLowerCase()).not.toContain('</script');
    expect(PRE_PAINT_SCRIPT).not.toContain('<!--');
  });

  it('sets data-js, and data-tidy when this tab has tidy mode on', () => {
    expect(run(() => ({ getItem: () => 'on' }))).toEqual([
      ['data-js', ''],
      ['data-tidy', 'on'],
    ]);
  });

  it('sets only data-js when tidy mode is off or was never set', () => {
    expect(run(() => ({ getItem: () => null }))).toEqual([['data-js', '']]);
    expect(run(() => ({ getItem: () => 'off' }))).toEqual([['data-js', '']]);
  });

  it('asks for the key App state writes', () => {
    const asked: string[] = [];
    run(() => ({
      getItem: (key) => {
        asked.push(key);
        return null;
      },
    }));
    expect(asked).toEqual(['myspace:tidy']);
  });

  it('still sets data-js, and throws nothing, when reaching sessionStorage throws a SecurityError', () => {
    const calls = run(() => {
      throw securityError();
    });
    expect(calls).toEqual([['data-js', '']]);
  });

  it('still sets data-js when reading it throws', () => {
    const calls = run(() => ({
      getItem: () => {
        throw securityError();
      },
    }));
    expect(calls).toEqual([['data-js', '']]);
  });

  it('still sets data-js when there is no sessionStorage at all', () => {
    expect(run(() => undefined as never)).toEqual([['data-js', '']]);
  });

  it('sets data-js before it touches storage at all', () => {
    const order: string[] = [];
    const document = { documentElement: { setAttribute: () => void order.push('attribute') } };
    const window = {
      get sessionStorage() {
        order.push('storage');
        return { getItem: () => null };
      },
    };
    vm.runInNewContext(PRE_PAINT_SCRIPT, { document, window });
    expect(order).toEqual(['attribute', 'storage']);
  });
});
