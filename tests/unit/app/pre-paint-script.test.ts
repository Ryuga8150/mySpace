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
    expect(asked).toEqual(['myspace:tidy', 'myspace:played']);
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
    expect(order[0]).toBe('attribute');
    expect(order.slice(1).every((step) => step === 'storage')).toBe(true);
  });
});

/**
 * The same fake browser, plus a `<head>` that collects the `<style>` elements the script adds, and a storage
 * that returns the given text for the played record (and nothing for tidy mode).
 */
function runWithPlayed(played: string | null, options: { head?: boolean } = {}) {
  const calls: Array<[string, string]> = [];
  const styles: string[] = [];
  const document = {
    documentElement: {
      setAttribute: (name: string, value: string) => void calls.push([name, value]),
    },
    createElement: (tag: string) => ({ tag, textContent: '' }),
    head:
      options.head === false
        ? undefined
        : {
            appendChild: (element: { textContent: string }) =>
              void styles.push(element.textContent),
          },
  };
  const window = {
    sessionStorage: {
      getItem: (key: string) => (key === 'myspace:played' ? played : null),
    },
  };
  vm.runInNewContext(PRE_PAINT_SCRIPT, { document, window });
  return { calls, styles };
}

const rule = (key: string) => `[data-settle-key="${key}"] [data-scrap]{animation:none!important}`;

describe('the pre-paint script and the played record (T4b)', () => {
  it('adds one style element with a rule for each played section', () => {
    const { calls, styles } = runWithPlayed(JSON.stringify(['settle:home', 'settle:work_bench-2']));
    expect(styles).toEqual([rule('settle:home') + rule('settle:work_bench-2')]);
    expect(calls).toEqual([['data-js', '']]);
  });

  it('adds nothing when there is no record, an empty one, or nothing valid in it', () => {
    for (const record of [null, '', '[]', '{}', '"settle:home"', 'null', '42', '[1, null, {}]']) {
      expect(runWithPlayed(record).styles).toEqual([]);
    }
  });

  it('survives malformed JSON and still sets data-js', () => {
    for (const record of ['not json', '[', '{"a":', "['settle:home']", '\u0000']) {
      const { calls, styles } = runWithPlayed(record);
      expect(styles).toEqual([]);
      expect(calls).toEqual([['data-js', '']]);
    }
  });

  it('uses only keys of exactly the shape SettleSection writes', () => {
    const bad = [
      'home', // no prefix
      'settle:', // empty
      'settle:a b',
      'settle:a"b',
      'settle:a]b',
      "settle:a'b",
      'settle:a\\b',
      'settle:a/b',
      'settle:a:b',
      'settle:<b>',
      'settle:\n',
      'settle:home\n', // `$` must not allow a trailing newline
      ' settle:home',
      'Settle:home',
      'settle:' + 'a'.repeat(41), // one over the limit
      '"]{} </style><script>alert(1)</script>',
      'settle:x"] [data-scrap]{animation:none!important}</style><img src=x onerror=alert(1)>',
      'settle:a{b}',
      'settle:a;b',
      'settle:a,b',
      'settle:é',
    ];
    const good = ['settle:home', 'settle:' + 'a'.repeat(40), 'settle:A-b_9'];
    const { styles } = runWithPlayed(JSON.stringify([...bad, ...good]));
    expect(styles).toEqual([good.map(rule).join('')]);
    expect(styles[0]).not.toMatch(/<|>|\\|'|;|,/);
    // Every quote in the text belongs to an attribute selector the script wrote itself.
    expect(styles[0]?.split('"').length).toBe(good.length * 2 + 1);
  });

  it('ignores non-string entries, and values that merely look like arrays', () => {
    const { styles } = runWithPlayed(
      JSON.stringify([5, null, ['settle:x'], { 0: 'settle:y' }, true, 'settle:home']),
    );
    expect(styles).toEqual([rule('settle:home')]);
  });

  it('drops duplicates', () => {
    const { styles } = runWithPlayed(JSON.stringify(['settle:home', 'settle:home', 'settle:home']));
    expect(styles).toEqual([rule('settle:home')]);
  });

  it('uses at most 32 keys, the most recent ones, in their stored order', () => {
    // The store appends in play order, so the newest keys are at the end.
    const keys = Array.from({ length: 100 }, (_, index) => `settle:s${index}`);
    const { styles } = runWithPlayed(JSON.stringify(keys));
    expect(styles).toEqual([keys.slice(-32).map(rule).join('')]);
    expect(styles[0]).toContain('settle:s99"');
    expect(styles[0]).toContain('settle:s68"');
    expect(styles[0]).not.toContain('settle:s67"');
    expect(styles[0]).not.toContain('settle:s0"');
  });

  it('counts a repeated key once, at its latest place, before applying the cap', () => {
    const keys = [
      'settle:old',
      ...Array.from({ length: 31 }, (_, index) => `settle:s${index}`),
      'settle:old', // played again later: it is among the 32 most recent
    ];
    const { styles } = runWithPlayed(JSON.stringify(keys));
    expect(styles[0]?.match(/data-settle-key=/g)).toHaveLength(32);
    expect(styles[0]).toContain('settle:old"');
    // Invalid entries do not use up the cap either.
    const noisy = [...keys, ...Array.from({ length: 50 }, () => 'not a key')];
    expect(runWithPlayed(JSON.stringify(noisy)).styles[0]?.match(/data-settle-key=/g)).toHaveLength(
      32,
    );
  });

  it('leaves no variables behind on the global object', () => {
    const document = {
      documentElement: { setAttribute: () => undefined },
      createElement: () => ({ textContent: '' }),
      head: { appendChild: () => undefined },
    };
    const window = { sessionStorage: { getItem: () => JSON.stringify(['settle:home', 'bad']) } };
    const context = vm.createContext({ document, window });
    vm.runInContext(PRE_PAINT_SCRIPT, context);
    expect(Object.keys(context).sort()).toEqual(['document', 'window']);
    // ...also when the record is unreadable and the work stops half-way.
    const broken = vm.createContext({
      document,
      window: { sessionStorage: { getItem: () => '{not json' } },
    });
    vm.runInContext(PRE_PAINT_SCRIPT, broken);
    expect(Object.keys(broken).sort()).toEqual(['document', 'window']);
  });

  it('does not even parse a record longer than 4096 characters', () => {
    const huge = JSON.stringify(['settle:home', 'x'.repeat(5000)]);
    expect(huge.length).toBeGreaterThan(4096);
    expect(runWithPlayed(huge).styles).toEqual([]);
    // A very long single key is simply not a valid key; a very long garbage record is ignored the same way.
    expect(runWithPlayed('['.repeat(100_000)).styles).toEqual([]);
    // Exactly at the limit is read.
    const padded = JSON.stringify(['settle:home']).padEnd(4096, ' ');
    expect(padded.length).toBe(4096);
    expect(runWithPlayed(padded).styles).toEqual([rule('settle:home')]);
  });

  it('treats a long run of brackets that is under the length limit as an unreadable record', () => {
    // Not a depth test (V8 copes with this): it checks that a bracket-only record is just ignored.
    const record = '['.repeat(2000) + ']'.repeat(2000);
    const { calls, styles } = runWithPlayed(record);
    expect(styles).toEqual([]);
    expect(calls).toEqual([['data-js', '']]);
  });

  it('still sets data-js, and tidy mode, when there is no <head> to add the style to', () => {
    const { calls, styles } = runWithPlayed(JSON.stringify(['settle:home']), { head: false });
    expect(styles).toEqual([]);
    expect(calls).toEqual([['data-js', '']]);
  });

  it('reads the played record even when tidy mode is on, and keeps tidy mode', () => {
    const calls: Array<[string, string]> = [];
    const styles: string[] = [];
    const document = {
      documentElement: { setAttribute: (n: string, v: string) => void calls.push([n, v]) },
      createElement: () => ({ textContent: '' }),
      head: { appendChild: (e: { textContent: string }) => void styles.push(e.textContent) },
    };
    const window = {
      sessionStorage: {
        getItem: (key: string) => (key === 'myspace:tidy' ? 'on' : JSON.stringify(['settle:home'])),
      },
    };
    vm.runInNewContext(PRE_PAINT_SCRIPT, { document, window });
    expect(calls).toEqual([
      ['data-js', ''],
      ['data-tidy', 'on'],
    ]);
    expect(styles).toEqual([rule('settle:home')]);
  });

  it('a failing played read does not undo tidy mode, and a failing tidy read does not stop the played rules', () => {
    const calls: Array<[string, string]> = [];
    const styles: string[] = [];
    const make = (getItem: (key: string) => string | null) => {
      calls.length = 0;
      styles.length = 0;
      vm.runInNewContext(PRE_PAINT_SCRIPT, {
        document: {
          documentElement: { setAttribute: (n: string, v: string) => void calls.push([n, v]) },
          createElement: () => ({ textContent: '' }),
          head: { appendChild: (e: { textContent: string }) => void styles.push(e.textContent) },
        },
        window: { sessionStorage: { getItem } },
      });
    };
    make((key) => {
      if (key === 'myspace:played') throw securityError();
      return 'on';
    });
    expect(calls).toEqual([
      ['data-js', ''],
      ['data-tidy', 'on'],
    ]);
    make((key) => {
      if (key === 'myspace:tidy') throw securityError();
      return JSON.stringify(['settle:home']);
    });
    expect(calls).toEqual([['data-js', '']]);
    expect(styles).toEqual([rule('settle:home')]);
  });

  it('adds nothing and throws nothing when storage throws', () => {
    expect(runWithPlayed(null, {}).styles).toEqual([]);
    const thrown = (): never => {
      throw securityError();
    };
    expect(() => run(thrown)).not.toThrow();
  });

  it('writes the same attribute and key shape that SettleSection and App state write', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { createElement } = await import('react');
    const { SettleSection } = await import('@/app/_behaviours/settle-section/index.ts');
    const html = renderToStaticMarkup(createElement(SettleSection, { sectionKey: 'workbench' }));
    expect(html).toContain('data-settle-key="settle:workbench"');
    expect(runWithPlayed(JSON.stringify(['settle:workbench'])).styles).toEqual([
      rule('settle:workbench'),
    ]);
  });
});
