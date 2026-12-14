import { expect, test } from '@playwright/test';
import { PrefetchError, measureFirstVisit, type Hop, type Measurement } from './measure.ts';
import { startFixtureServer, type FixtureServer, type Sent } from './fixture-server.ts';
import { formatMeasurement } from './report.ts';

/**
 * Proof that the NFR-PERF-02 measurement counts correctly (evaluation.md §14 item 9): redirects once per hop, a
 * failing request under the failed-request rules, cached responses as 0, the window's end, look-ahead images,
 * and the Resource Timing comparison as a diagnostic. The fixture server knows how many bytes it really sent, so
 * every count here is compared with a known size. (These are blocking tests of the tool; the byte total of the
 * real site is advisory and measured in home.weight.spec.ts.)
 */

let fixtures: FixtureServer;
test.beforeAll(async () => {
  fixtures = await startFixtureServer();
});
test.afterAll(async () => {
  await fixtures.close();
});

const VIEWPORT = { width: 1000, height: 700 };
const measure = (
  browser: Parameters<typeof measureFirstVisit>[0],
  path: string,
  extra: Partial<Parameters<typeof measureFirstVisit>[1]> = {},
) =>
  measureFirstVisit(browser, {
    url: `${fixtures.url}${path}`,
    viewport: VIEWPORT,
    quietMs: 700,
    ...extra,
  });

/** What the server really sent for a request (the first time it was asked). */
function sentFor(key: string, nth = 0): Sent {
  const entry = fixtures.sent.get(key)?.[nth];
  if (!entry) throw new Error(`the fixture server never answered ${key}`);
  return entry;
}

const byPath = (m: Measurement, path: string): Hop[] =>
  m.hops.filter((hop) => new URL(hop.url).pathname === path);

test.beforeEach(() => fixtures.sent.clear());

test('a plain page: the document is counted from loadingFinished, equal to the bytes the server sent', async ({
  browser,
}) => {
  const m = await measure(browser, '/plain');
  expect(m.hops.map((hop) => new URL(hop.url).pathname)).toEqual(['/plain']);
  // HTTP/1.1 with Content-Length: encodedDataLength is the header block as received plus the body.
  expect(m.totalBytes).toBe(sentFor('GET /plain').total);
  expect(m.byCategory.document).toBe(m.totalBytes);
  expect(m.cached).toEqual([]);
  expect(m.failed).toEqual([]);
  expect(m.budget.over).toBe(false);
  expect(formatMeasurement(m)).toContain('TOTAL');
});

test.describe('redirects', () => {
  test('every hop is counted exactly once, and the total matches the fixture', async ({
    browser,
  }) => {
    const m = await measure(browser, '/redirects');
    const chain = m.hops.filter((hop) => hop.requestId === byPath(m, '/file.js')[0]?.requestId);

    // One request id, three hops, keyed by request id + hop index.
    expect(
      chain.map((hop) => [hop.index, hop.kind, hop.status, new URL(hop.url).pathname]),
    ).toEqual([
      [0, 'redirect', 302, '/redirect-a'],
      [1, 'redirect', 301, '/redirect-b'],
      [2, 'final', 200, '/file.js'],
    ]);
    expect(new Set(chain.map((hop) => hop.key)).size).toBe(3);
    expect(m.redirects).toHaveLength(2);

    // Redirect hops count their headers only (Chrome does not count a redirect's body, evaluation.md §6 step 7),
    // so the 302's 5-byte body is not in the count. The final hop counts headers and body.
    const first = sentFor('GET /redirect-a');
    const second = sentFor('GET /redirect-b');
    const last = sentFor('GET /file.js');
    expect(chain.map((hop) => hop.bytes)).toEqual([
      first.total - first.body,
      second.total,
      last.total,
    ]);

    const document = sentFor('GET /redirects').total;
    expect(m.totalBytes).toBe(document + (first.total - first.body) + second.total + last.total);
    // Counting only the last hop (the usual mistake) would lose the redirect bytes.
    expect(m.totalBytes).toBeGreaterThan(document + last.total);
    expect(m.cached).toEqual([]);
    expect(m.failed).toEqual([]);
  });
});

test.describe('failing requests', () => {
  test('are listed and included in the total, under the failed-request rules', async ({
    browser,
  }) => {
    const m = await measure(browser, '/failures');

    // (a) A 404 that finishes loading (a fetch): counts its loadingFinished bytes, headers and body, and is
    // listed because its status is 400 or above.
    const json = byPath(m, '/missing.json')[0]!;
    expect([json.status, json.failed, json.finished]).toEqual([404, false, true]);
    expect(json.bytes).toBe(sentFor('GET /missing.json').total);

    // (b) A 500 for an image: Chrome closes it normally, so it counts its loadingFinished bytes. It has no
    // box on the page, so it is counted, not called look-ahead.
    const image = byPath(m, '/error-image')[0]!;
    expect([image.status, image.failed]).toEqual([500, false]);
    expect(image.bytes).toBeGreaterThan(0);
    expect(m.lookAhead).toEqual([]);

    // (c) A script that answers 404: Chrome refuses it and reports loadingFailed with no data, so by the rule
    // (the sum of its dataReceived bytes) it counts 0 although the server sent bytes. Recorded as a known
    // limit of the method, not hidden: it is listed as failed and its bytes are in the report.
    const script = byPath(m, '/missing.js')[0]!;
    expect([script.status, script.failed, script.failureText]).toEqual([
      404,
      true,
      'net::ERR_ABORTED',
    ]);
    expect(script.bytes).toBe(script.dataReceivedEncoded);
    expect(sentFor('GET /missing.js').total).toBeGreaterThan(script.bytes);

    // (d) A redirect, then a body that stops 2000 bytes into a promised 10000: the redirect hop counts its
    // headers once; the failed final hop counts the sum of its dataReceived bytes (no loadingFinished).
    const redirect = byPath(m, '/redirect-then-abort')[0]!;
    const aborted = byPath(m, '/aborted.js')[0]!;
    expect([redirect.kind, redirect.index, aborted.index]).toEqual(['redirect', 0, 1]);
    expect(redirect.requestId).toBe(aborted.requestId);
    expect(redirect.bytes).toBe(
      sentFor('GET /redirect-then-abort').total - sentFor('GET /redirect-then-abort').body,
    );
    expect(aborted.failed).toBe(true);
    expect(aborted.failureText).toBe('net::ERR_CONTENT_LENGTH_MISMATCH');
    expect(aborted.bytes).toBe(aborted.dataReceivedEncoded);
    // Chrome reports the 2000 bytes that arrived as decoded length (the encoded field stays 0 on this event), so
    // the rule gives 0 here. The decoded figure is kept next to it for the report.
    expect(aborted.dataReceivedDecoded).toBe(2000);

    // Everything failing is listed, and every one of them is in the total.
    expect(m.failed.map((hop) => new URL(hop.url).pathname).sort()).toEqual(
      ['/aborted.js', '/error-image', '/missing.js', '/missing.json'].sort(),
    );
    const document = sentFor('GET /failures').total;
    expect(m.totalBytes).toBe(
      document + json.bytes + image.bytes + script.bytes + redirect.bytes + aborted.bytes,
    );
    expect(m.hops.reduce((total, hop) => total + hop.bytes, 0)).toBe(m.totalBytes);
  });
});

test.describe('cached responses', () => {
  test('a response served from the cache counts 0 bytes and is listed', async ({ browser }) => {
    const m = await measure(browser, '/cached');
    const [first, second] = byPath(m, '/cacheable.json');
    expect(fixtures.sent.get('GET /cacheable.json')).toHaveLength(1);
    expect(first?.fromCache).toBe(false);
    expect(first?.bytes).toBe(sentFor('GET /cacheable.json').total);
    expect(second?.fromCache).toBe(true);
    expect(second?.bytes).toBe(0);
    expect(m.cached).toEqual([second]);
    expect(m.totalBytes).toBe(sentFor('GET /cached').total + sentFor('GET /cacheable.json').total);
    // With an empty cache, a cached answer is flagged in the report.
    expect(formatMeasurement(m)).toMatch(
      /Cached responses \(counted as 0 B; with an empty cache each is unexpected\)/,
    );
  });
});

test.describe('the window', () => {
  test('keeps going while requests keep coming, and ignores anything that starts after it ends', async ({
    browser,
  }) => {
    const m = await measure(browser, '/late', { quietMs: 2000, observeAfterMs: 3000 });
    // 1.5 s after load is inside a 2 s quiet period: it restarts the quiet time, and it is counted.
    expect(byPath(m, '/late-inside.json')).toHaveLength(1);
    expect(m.windowMs).toBeGreaterThan(m.loadAt + 1500 + 1900);
    // 4.5 s after load is after the window ended: seen, listed, not counted.
    expect(byPath(m, '/late-after.json')).toEqual([]);
    expect(m.ignoredAfterWindow.map((hop) => new URL(hop.url).pathname)).toEqual([
      '/late-after.json',
    ]);
    expect(m.totalBytes).toBe(sentFor('GET /late').total + sentFor('GET /late-inside.json').total);
  });

  test('a prefetch that never finishes is a failure of D-142, not a number', async ({
    browser,
  }) => {
    const error: unknown = await measure(browser, '/prefetching-stuck', {
      prefetches: ['/a', '/b', '/c', '/h'].map((route) => ({ route })),
      prefetchTimeoutMs: 1500,
    }).then(
      () => undefined,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(PrefetchError);
    expect((error as Error).message).toMatch(/Missing or incomplete: \/h\./);
  });

  test('waits for all four prefetches, identifies them by path and header, and reports each one separately', async ({
    browser,
  }) => {
    const routes = ['/a', '/b', '/c', '/d'];
    const m = await measure(browser, '/prefetching', {
      prefetches: routes.map((route) => ({ route })),
    });
    expect(m.prefetchesDoneAt).toBeDefined();
    for (const route of routes) {
      const name = route.slice(1);
      const expected =
        sentFor(`HEAD ${route}`).total +
        sentFor(`GET ${route}/__next._tree.txt`).total +
        sentFor(`GET ${route}/__next.${name}.__PAGE__.txt`).total;
      expect(m.prefetchBytes[route], route).toBe(expected);
    }
    expect(m.byCategory.prefetch).toBe(Object.values(m.prefetchBytes).reduce((a, b) => a + b, 0));
    // The page itself is not a prefetch.
    expect(m.byCategory.document).toBe(sentFor('GET /prefetching').total);
  });
});

test.describe('images', () => {
  test('an image outside the first screen is excluded and listed as look-ahead', async ({
    browser,
  }) => {
    const m = await measure(browser, '/images');
    const above = byPath(m, '/above.png');
    expect(above).toHaveLength(1);
    expect(m.lookAhead.map((hop) => new URL(hop.url).pathname)).toEqual(['/below.png']);
    expect(byPath(m, '/below.png')).toEqual([]);
    expect(m.images.map((image) => [new URL(image.src).pathname, image.inFirstScreen])).toEqual([
      ['/above.png', true],
      ['/below.png', false],
    ]);
    expect(m.totalBytes).toBe(sentFor('GET /images').total + sentFor('GET /above.png').total);
    expect(m.byCategory.image).toBe(sentFor('GET /above.png').total);
    expect(formatMeasurement(m)).toContain('Look-ahead images (excluded');
  });
});

test.describe('Resource Timing, as a diagnostic only', () => {
  test('is placed next to the CDP body bytes for each final hop, with the differences listed and no threshold', async ({
    browser,
  }) => {
    const m = await measure(browser, '/redirects');
    expect(m.resourceTiming.map((row) => new URL(row.url).pathname).sort()).toEqual(
      ['/file.js', '/redirects'].sort(),
    );
    const file = m.resourceTiming.find((row) => row.url.endsWith('/file.js'))!;
    // A body of 3000 bytes: Resource Timing's encodedBodySize and the sum of CDP's dataReceived agree.
    expect(file.encodedBodySize).toBe(3000);
    expect(file.cdpDataReceived).toBe(3000);
    expect(file.difference).toBe(0);
    // transferSize is body + a fixed 300 for headers: it is not comparable with the CDP count and is only shown.
    expect(file.transferSize).toBe(3300);
    expect(file.cdpCounted).toBe(sentFor('GET /file.js').total);
    expect(file.cdpCounted).not.toBe(file.transferSize);
    // No pass/fail on any difference: the report just lists them.
    expect(formatMeasurement(m)).toMatch(/Diagnostic, no threshold/);
  });
});
