import type { Browser, BrowserContext, CDPSession, Page } from '@playwright/test';

/**
 * The NFR-PERF-02 measurement (evaluation.md §6, D-142, D-146): how many bytes a first visit to a page
 * transfers, counted the way the requirement defines, from Chrome DevTools Protocol events.
 *
 * Method (§6):
 *  1. A fresh browser context (empty cache, no service worker) with the viewport set, and a CDP session with
 *     `Network.enable` opened BEFORE navigating. No scrolling, no input.
 *  2. Every request hop is keyed by `requestId` + hop index, because Chrome reuses a `requestId` across
 *     redirects. `requestWillBeSent` without `redirectResponse` opens hop 0; one WITH `redirectResponse` closes
 *     the current hop as a redirect (its bytes are `redirectResponse.encodedDataLength`) and opens the next.
 *     `responseReceived` records the final hop's status and whether it came from a cache; `dataReceived`
 *     accumulates the hop's `encodedDataLength`; `loadingFinished` closes the final hop with its
 *     `encodedDataLength`; `loadingFailed` closes it as failed.
 *  3. The four section prefetches are identified by path and by Next's prefetch request headers.
 *  4. The window starts at navigation start and ends after the load event, then every prefetch has finished
 *     with HTTP 200 (each within `prefetchTimeoutMs`), then `quietMs` (2 s) with no request in flight and none
 *     started. This is tracked from the events above, never with Playwright's network-idle.
 *  5. Counting: a redirect hop from its `redirectResponse`, the final hop from `loadingFinished`, each exactly
 *     once. Cached responses count 0 and are listed (flagged when the cache was empty). Failed requests
 *     (`loadingFailed`, or a final status of 400 or above) are listed and included in the total; a failed hop
 *     with no `loadingFinished` counts the sum of its `dataReceived` bytes plus the redirect hops before it.
 *     An image whose element is outside the first screen when the window ends is excluded and listed as
 *     look-ahead.
 *  6. The byte total is ADVISORY (D-082): this module reports it and never fails on it. What does fail is a
 *     prefetch that does not happen or complete (D-142's behaviour), which throws `PrefetchError`.
 *  7. Resource Timing is read only as a diagnostic cross-check, with no threshold.
 */

export const BUDGET_BYTES = 1_000_000;

/** One request hop. */
export interface Hop {
  /** `requestId#index`. */
  key: string;
  requestId: string;
  index: number;
  url: string;
  method: string;
  /** CDP's resource type: Document, Script, Stylesheet, Font, Image, Fetch, XHR, Other, ... */
  resourceType: string;
  /** Milliseconds from navigation start to the request being sent. */
  startedAt: number;
  endedAt?: number;
  status?: number;
  /** `redirect` for a hop that ended in a redirect, `final` otherwise. */
  kind: 'redirect' | 'final';
  fromCache: boolean;
  /** Closed by `loadingFinished` or by a redirect. */
  finished: boolean;
  /** Closed by `loadingFailed`. */
  failed: boolean;
  failureText?: string;
  /** What this hop adds to the total, by the counting rules (0 for a cached response). */
  bytes: number;
  /** The sum of `dataReceived.encodedDataLength` and of `dataReceived.dataLength` for the hop. */
  dataReceivedEncoded: number;
  dataReceivedDecoded: number;
  requestHeaders: Record<string, string>;
  /** Started after the window ended: ignored. */
  afterWindow: boolean;
}

export type Category =
  'document' | 'script' | 'stylesheet' | 'font' | 'image' | 'prefetch' | 'other';

/** A section prefetch to wait for: its route, and how to recognise its requests. */
export interface PrefetchGroup {
  route: string;
}

export interface ImageInfo {
  src: string;
  /** The element has a box (a broken or hidden image has none, so it is never called look-ahead). */
  placed: boolean;
  inFirstScreen: boolean;
}

export interface Measurement {
  url: string;
  viewport: { width: number; height: number };
  /** How long the window lasted, in ms. */
  windowMs: number;
  loadAt: number;
  prefetchesDoneAt: number | undefined;
  /** Every counted hop, in the order requests started. */
  hops: Hop[];
  /** Hops that started after the window ended (not counted). */
  ignoredAfterWindow: Hop[];
  /** Images whose element is outside the first screen when the window ends (not counted). */
  lookAhead: Hop[];
  /** The total of `bytes` over `hops`, excluding look-ahead images. */
  totalBytes: number;
  byCategory: Record<Category, number>;
  /** Bytes of each section prefetch, by route. */
  prefetchBytes: Record<string, number>;
  /** Hops served from a cache; with an empty cache, each is flagged. */
  cached: Hop[];
  /** Hops that failed or ended with status 400 or above; they are counted in the total. */
  failed: Hop[];
  /** Redirect hops, counted once each. */
  redirects: Hop[];
  images: ImageInfo[];
  /** Resource Timing next to CDP's body bytes, for each final hop (diagnostic only). */
  resourceTiming: ResourceTimingRow[];
  budget: { bytes: number; over: boolean; note: string };
}

export interface ResourceTimingRow {
  url: string;
  resourceType: string;
  /** Resource Timing's `encodedBodySize`, or undefined when the entry is missing. */
  encodedBodySize: number | undefined;
  /** The sum of CDP's `dataReceived.encodedDataLength` for the final hop. */
  cdpDataReceived: number;
  /** `cdpDataReceived - encodedBodySize`, or undefined. */
  difference: number | undefined;
  /** Resource Timing's `transferSize` (body + a fixed 300 for headers, or 0 when cached): shown, not compared. */
  transferSize: number | undefined;
  /** What the byte count above is (`encodedDataLength` from CDP). */
  cdpCounted: number;
}

/** Thrown when the D-142 prefetches do not happen or do not complete. This is a blocking failure. */
export class PrefetchError extends Error {}

export interface MeasureOptions {
  url: string;
  viewport: { width: number; height: number };
  /** The prefetches to wait for. None means the window ends after load and the quiet period. */
  prefetches?: readonly PrefetchGroup[];
  /** Quiet time with no request, in ms. Default 2000 (§6). */
  quietMs?: number;
  /** How long each prefetch may take to finish, in ms. Default 15000 (§6). */
  prefetchTimeoutMs?: number;
  /** Set up the context before navigation (answer the photo host locally, for example). */
  prepare?: (context: BrowserContext, page: Page) => Promise<void>;
  /** Keep listening this long after the window ends, to show that later hops are ignored. Default 0. */
  observeAfterMs?: number;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function categoryOf(hop: Hop, prefetchRoute: string | undefined): Category {
  if (prefetchRoute !== undefined) return 'prefetch';
  switch (hop.resourceType) {
    case 'Document':
      return 'document';
    case 'Script':
      return 'script';
    case 'Stylesheet':
      return 'stylesheet';
    case 'Font':
      return 'font';
    case 'Image':
      return 'image';
    default:
      return 'other';
  }
}

/** The route a request is a section prefetch of, by path and Next's prefetch header, or undefined. */
function prefetchRouteOf(hop: Hop, groups: readonly PrefetchGroup[]): string | undefined {
  const path = new URL(hop.url).pathname;
  for (const { route } of groups) {
    // Next asks for the route with HEAD, and for its files with the prefetch header set.
    if (hop.method === 'HEAD' && path === route) return route;
    if (
      path.startsWith(`${route}/`) &&
      path.endsWith('.txt') &&
      hop.requestHeaders['next-router-prefetch'] === '1'
    ) {
      return route;
    }
  }
  return undefined;
}

/** True once the group has its route-tree and page files and every request of it has finished with 200. */
function groupDone(route: string, hops: readonly Hop[], groups: readonly PrefetchGroup[]): boolean {
  const members = hops.filter((hop) => prefetchRouteOf(hop, groups) === route);
  const hasFile = (suffix: string) =>
    members.some((hop) => hop.kind === 'final' && new URL(hop.url).pathname.endsWith(suffix));
  if (
    !hasFile('/__next._tree.txt') ||
    !members.some((hop) => /__PAGE__\.txt$/.test(hop.url.split('?')[0] ?? ''))
  ) {
    return false;
  }
  const finals = members.filter((hop) => hop.kind === 'final');
  return (
    finals.length > 0 && finals.every((hop) => hop.finished && !hop.failed && hop.status === 200)
  );
}

export async function measureFirstVisit(
  browser: Browser,
  options: MeasureOptions,
): Promise<Measurement> {
  const { url, viewport } = options;
  const groups = options.prefetches ?? [];
  const quietMs = options.quietMs ?? 2000;
  const prefetchTimeoutMs = options.prefetchTimeoutMs ?? 15_000;

  // 1. A fresh context: empty cache, no service worker.
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await options.prepare?.(context, page);
    const cdp: CDPSession = await context.newCDPSession(page);
    await cdp.send('Network.enable');

    const t0 = Date.now();
    const since = () => Date.now() - t0;
    const chains = new Map<string, Hop[]>();
    const all: Hop[] = [];
    let inFlight = 0;
    let lastActivity = since();
    const span: { end?: number } = {};
    const touch = () => {
      lastActivity = since();
    };
    const current = (requestId: string) => chains.get(requestId)?.at(-1);

    // 2. Recording, per request hop, keyed by requestId + hop index.
    cdp.on('Network.requestWillBeSent', (event) => {
      touch();
      const list = chains.get(event.requestId) ?? [];
      if (event.redirectResponse !== undefined) {
        const previous = list.at(-1);
        if (previous !== undefined) {
          previous.kind = 'redirect';
          previous.status = event.redirectResponse.status;
          previous.bytes = event.redirectResponse.encodedDataLength;
          previous.finished = true;
          previous.endedAt = since();
        }
      } else {
        inFlight += 1;
      }
      const index = event.redirectResponse !== undefined ? list.length : 0;
      const hop: Hop = {
        key: `${event.requestId}#${index}`,
        requestId: event.requestId,
        index,
        url: event.request.url,
        method: event.request.method,
        resourceType: event.type ?? 'Other',
        startedAt: since(),
        kind: 'final',
        fromCache: false,
        finished: false,
        failed: false,
        bytes: 0,
        dataReceivedEncoded: 0,
        dataReceivedDecoded: 0,
        requestHeaders: Object.fromEntries(
          Object.entries(event.request.headers).map(([name, value]) => [
            name.toLowerCase(),
            String(value),
          ]),
        ),
        afterWindow: span.end !== undefined && since() > span.end,
      };
      chains.set(event.requestId, [...(index === 0 ? [] : list), hop]);
      all.push(hop);
    });
    cdp.on('Network.responseReceived', (event) => {
      touch();
      const hop = current(event.requestId);
      if (hop === undefined) return;
      hop.status = event.response.status;
      if (
        event.response.fromDiskCache ||
        event.response.fromPrefetchCache ||
        event.response.fromServiceWorker
      ) {
        hop.fromCache = true;
      }
    });
    cdp.on('Network.requestServedFromCache', (event) => {
      const hop = current(event.requestId);
      if (hop !== undefined) hop.fromCache = true;
    });
    cdp.on('Network.dataReceived', (event) => {
      touch();
      const hop = current(event.requestId);
      if (hop === undefined) return;
      hop.dataReceivedEncoded += event.encodedDataLength;
      hop.dataReceivedDecoded += event.dataLength;
    });
    cdp.on('Network.loadingFinished', (event) => {
      touch();
      inFlight -= 1;
      const hop = current(event.requestId);
      if (hop === undefined) return;
      hop.finished = true;
      hop.endedAt = since();
      hop.bytes = event.encodedDataLength;
    });
    cdp.on('Network.loadingFailed', (event) => {
      touch();
      inFlight -= 1;
      const hop = current(event.requestId);
      if (hop === undefined) return;
      hop.failed = true;
      hop.finished = true;
      hop.endedAt = since();
      hop.failureText = event.errorText;
      // No loadingFinished: the bytes that did arrive.
      hop.bytes = hop.dataReceivedEncoded;
    });

    // 4. The window: navigation start, the load event, every prefetch finished with 200, then quiet.
    await page.goto(url, { waitUntil: 'load' });
    const loadAt = since();

    let prefetchesDoneAt: number | undefined;
    if (groups.length > 0) {
      const deadline = Date.now() + prefetchTimeoutMs;
      while (!groups.every(({ route }) => groupDone(route, all, groups))) {
        if (Date.now() > deadline) {
          const missing = groups
            .filter(({ route }) => !groupDone(route, all, groups))
            .map(({ route }) => route);
          throw new PrefetchError(
            `The section prefetches did not all finish with HTTP 200 within ${prefetchTimeoutMs} ms of the load event. Missing or incomplete: ${missing.join(', ')}.`,
          );
        }
        await wait(50);
      }
      prefetchesDoneAt = since();
    }

    // Quiet: no request in flight and none started for quietMs (from the events, not network-idle).
    while (!(inFlight <= 0 && since() - lastActivity >= quietMs)) await wait(50);
    span.end = since();

    // What was on screen when the window ended.
    const images: ImageInfo[] = await page.evaluate(() =>
      [...document.images].map((img) => {
        const box = img.getBoundingClientRect();
        const placed = box.width > 0 && box.height > 0;
        return {
          src: img.currentSrc || img.src,
          placed,
          inFirstScreen:
            placed &&
            box.bottom > 0 &&
            box.top < window.innerHeight &&
            box.right > 0 &&
            box.left < window.innerWidth,
        };
      }),
    );
    const timing = await page.evaluate(() =>
      (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
        .map((entry) => ({
          name: entry.name,
          encodedBodySize: entry.encodedBodySize,
          transferSize: entry.transferSize,
        }))
        .concat(
          (performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]).map(
            (entry) => ({
              name: entry.name,
              encodedBodySize: entry.encodedBodySize,
              transferSize: entry.transferSize,
            }),
          ),
        ),
    );
    const endOfWindow = span.end;

    // Keep listening a little, so a later request is seen to be ignored.
    if ((options.observeAfterMs ?? 0) > 0) await wait(options.observeAfterMs ?? 0);

    // Hops that started after the window ended are ignored.
    const inWindow = all.filter((hop) => hop.startedAt <= endOfWindow);
    const ignoredAfterWindow = all.filter((hop) => hop.startedAt > endOfWindow);
    for (const hop of ignoredAfterWindow) hop.afterWindow = true;

    // 5. Counting. A cached response counts 0 bytes; a 4xx or 5xx that finished counts its loadingFinished bytes
    // (already in `bytes`); a failed hop counts its dataReceived bytes (set when it failed).
    for (const hop of inWindow) {
      if (hop.fromCache && hop.kind === 'final') hop.bytes = 0;
    }

    // Images matched to their elements: outside the first screen means look-ahead.
    const lookAhead: Hop[] = [];
    const counted: Hop[] = [];
    for (const hop of inWindow) {
      if (hop.resourceType === 'Image') {
        const matching = images.filter((image) => image.src === hop.url);
        // Look-ahead: every element that shows this image is placed on the page, and none of them is in the first
        // screen. An image with no element, or one without a box (broken, hidden), is counted.
        if (
          matching.length > 0 &&
          matching.every((image) => image.placed && !image.inFirstScreen)
        ) {
          lookAhead.push(hop);
          continue;
        }
      }
      counted.push(hop);
    }

    const byCategory: Record<Category, number> = {
      document: 0,
      script: 0,
      stylesheet: 0,
      font: 0,
      image: 0,
      prefetch: 0,
      other: 0,
    };
    const prefetchBytes: Record<string, number> = Object.fromEntries(
      groups.map(({ route }) => [route, 0]),
    );
    for (const hop of counted) {
      const route = prefetchRouteOf(hop, groups);
      byCategory[categoryOf(hop, route)] += hop.bytes;
      if (route !== undefined) prefetchBytes[route] = (prefetchBytes[route] ?? 0) + hop.bytes;
    }
    const totalBytes = counted.reduce((sum, hop) => sum + hop.bytes, 0);

    // Resource Timing names an entry by the address first asked for, so a redirected request is found under
    // its first hop's address. Entries with the same name are taken in order.
    const queues = new Map<string, typeof timing>();
    for (const entry of timing) queues.set(entry.name, [...(queues.get(entry.name) ?? []), entry]);
    const finals = counted.filter((hop) => hop.kind === 'final');
    const resourceTiming: ResourceTimingRow[] = finals.map((hop) => {
      const asked = all.find(
        (candidate) => candidate.requestId === hop.requestId && candidate.index === 0,
      );
      const entry = queues.get(asked?.url ?? hop.url)?.shift();
      const encodedBodySize = entry?.encodedBodySize;
      return {
        url: hop.url,
        resourceType: hop.resourceType,
        encodedBodySize,
        cdpDataReceived: hop.dataReceivedEncoded,
        difference:
          encodedBodySize === undefined ? undefined : hop.dataReceivedEncoded - encodedBodySize,
        transferSize: entry?.transferSize,
        cdpCounted: hop.bytes,
      };
    });

    return {
      url,
      viewport,
      windowMs: endOfWindow,
      loadAt,
      prefetchesDoneAt,
      hops: counted,
      ignoredAfterWindow,
      lookAhead,
      totalBytes,
      byCategory,
      prefetchBytes,
      cached: counted.filter((hop) => hop.fromCache),
      failed: counted.filter(
        (hop) => hop.failed || (hop.kind === 'final' && (hop.status ?? 0) >= 400),
      ),
      redirects: counted.filter((hop) => hop.kind === 'redirect'),
      images,
      resourceTiming,
      budget: {
        bytes: BUDGET_BYTES,
        over: totalBytes > BUDGET_BYTES,
        note: 'Advisory (D-082): reported at each release, never blocks.',
      },
    };
  } finally {
    await context.close();
  }
}
