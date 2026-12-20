import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  announceEntryOpened,
  announcePageViewed,
  listenToAnnouncements,
  type EntryOpened,
  type PageViewed,
} from '@/app/_navigation/announcements.ts';
import { canonicalAddress, normalisePath } from '@/app/_navigation/canonical-address.ts';
import { entryToFragment, fragmentToEntry, getOpenEntry } from '@/app/_navigation/entries.ts';
import { pageMetadata } from '@/app/_navigation/metadata.ts';
import {
  MAX_STEPS,
  STEP_ID_PATTERN,
  parsePositions,
  startScrollTracking,
  takeTraversal,
} from '@/app/_navigation/scroll-steps.ts';
import { DATA_FILE_ENV, loadSiteDocument } from '@/app/_data/load.ts';

const doc = loadSiteDocument({ [DATA_FILE_ENV]: 'fixtures/published/sample-site.json' });
const ORIGIN = 'https://example.com';

describe('canonical addresses (one form for the page, the sitemap and the announcement)', () => {
  it('writes Home as the bare origin and every other page with no trailing slash', () => {
    expect(canonicalAddress(ORIGIN, '/')).toBe('https://example.com');
    expect(canonicalAddress(ORIGIN, '/workbench')).toBe('https://example.com/workbench');
    expect(canonicalAddress(ORIGIN, '/projects/plura')).toBe('https://example.com/projects/plura');
  });

  it('gives the same address for a path with trailing slashes', () => {
    expect(canonicalAddress(ORIGIN, '/workbench/')).toBe(canonicalAddress(ORIGIN, '/workbench'));
    expect(canonicalAddress(ORIGIN, '//')).toBe(canonicalAddress(ORIGIN, '/'));
    expect(normalisePath('/')).toBe('/');
    expect(normalisePath('/projects/x/')).toBe('/projects/x');
  });

  it('still refuses an origin that is not https, as the contract does', () => {
    expect(() => canonicalAddress('http://example.com', '/')).toThrow();
    expect(() => canonicalAddress('https://example.com/path', '/')).toThrow();
  });

  it('is what each page’s canonical address and og:url say, Home included', () => {
    for (const meta of [doc.pages.home.meta, doc.pages.workbench.meta, doc.projects[0]!.meta]) {
      const metadata = pageMetadata(doc, meta);
      expect(metadata.alternates?.canonical).toBe(canonicalAddress(doc.build.origin, meta.path));
      expect(metadata.openGraph?.url).toBe(canonicalAddress(doc.build.origin, meta.path));
    }
    expect(pageMetadata(doc, doc.pages.home.meta).alternates?.canonical).toBe(doc.build.origin);
  });
});

describe('the announcements interface (modules.md §8)', () => {
  const stops: Array<() => void> = [];
  afterEach(() => {
    for (const stop of stops.splice(0)) stop();
  });

  it('delivers page viewed and entry opened to a listener, each as its own typed announcement', () => {
    const pages: PageViewed[] = [];
    const entries: EntryOpened[] = [];
    stops.push(
      listenToAnnouncements({
        pageViewed: (event) => pages.push(event),
        entryOpened: (event) => entries.push(event),
      }),
    );
    announcePageViewed('https://example.com/workbench');
    announceEntryOpened('case-1', 'https://example.com/timeline');
    expect(pages).toEqual([{ address: 'https://example.com/workbench' }]);
    expect(entries).toEqual([{ entryId: 'case-1', page: 'https://example.com/timeline' }]);
  });

  it('lets a listener hear only the one it cares about', () => {
    const pages: PageViewed[] = [];
    stops.push(listenToAnnouncements({ pageViewed: (event) => pages.push(event) }));
    announceEntryOpened('x', 'https://example.com/timeline');
    announcePageViewed('https://example.com');
    expect(pages).toEqual([{ address: 'https://example.com' }]);
  });

  it('breaks nothing with no listener, a stopped one, or one that throws', () => {
    expect(() => announcePageViewed('https://example.com')).not.toThrow();
    const heard: string[] = [];
    stops.push(
      listenToAnnouncements({
        pageViewed: () => {
          throw new Error('a broken listener');
        },
      }),
      listenToAnnouncements({ pageViewed: (event) => heard.push(event.address) }),
    );
    expect(() => announcePageViewed('https://example.com/a')).not.toThrow();
    expect(heard).toEqual(['https://example.com/a']);
    const stop = listenToAnnouncements({
      pageViewed: (event) => heard.push(`late ${event.address}`),
    });
    stop();
    announcePageViewed('https://example.com/b');
    expect(heard).toEqual(['https://example.com/a', 'https://example.com/b']);
  });

  it('is two announcements and no more: the listener type has exactly these two methods', () => {
    const listener = {
      pageViewed: () => undefined,
      entryOpened: () => undefined,
    } satisfies Parameters<typeof listenToAnnouncements>[0];
    expect(Object.keys(listener).sort()).toEqual(['entryOpened', 'pageViewed']);
  });
});

describe('entries and the fragment', () => {
  it('reads the open entry from the fragment, decoded, and none from an empty one', () => {
    expect(fragmentToEntry('')).toBeNull();
    expect(fragmentToEntry('#')).toBeNull();
    expect(fragmentToEntry('#case-study-1')).toBe('case-study-1');
    expect(fragmentToEntry('entry%20one')).toBe('entry one');
  });

  it('survives a malformed escape instead of throwing', () => {
    expect(fragmentToEntry('#100%')).toBe('100%');
  });

  it('round-trips any ID through the fragment', () => {
    for (const id of ['a', 'entry with space/&?', 'ünï-çode', '100%', 'a#b']) {
      expect(fragmentToEntry(`#${entryToFragment(id)}`)).toBe(id);
    }
  });

  it('is none on the server, where there is no address', () => {
    expect(getOpenEntry()).toBeNull();
  });
});

describe('the saved scroll positions', () => {
  const pairs = (value: unknown) => JSON.stringify(value);

  it('reads a good record', () => {
    expect(
      parsePositions(
        pairs([
          ['abc123', 40.4],
          ['def456', 0],
        ]),
      ),
    ).toEqual(
      new Map([
        ['abc123', 40],
        ['def456', 0],
      ]),
    );
  });

  it('reads nothing from a record that is missing, malformed, hostile or too big', () => {
    expect(parsePositions(null).size).toBe(0);
    expect(parsePositions('not json').size).toBe(0);
    expect(parsePositions(pairs({ abc123: 4 })).size).toBe(0);
    expect(parsePositions('x'.repeat(20_000)).size).toBe(0);
  });

  it('keeps only well-formed pairs: a step ID of the right shape and a finite, non-negative number', () => {
    const record = pairs([
      ['good-id-1', 10],
      ['__proto__', 5],
      ['UPPER123', 5],
      ['short', 5],
      ['a'.repeat(41), 5],
      ['neg-id-1', -1],
      ['str-id-1', '12'],
      ['nan-id-1', null],
      ['inj-id-<script>', 1],
      'not a pair',
      ['too', 'many', 3],
    ]);
    const kept = parsePositions(record);
    expect([...kept.keys()]).toEqual(['good-id-1']);
    for (const id of kept.keys()) expect(STEP_ID_PATTERN.test(id)).toBe(true);
  });

  it('keeps the newest MAX_STEPS when there are more', () => {
    const many = Array.from({ length: MAX_STEPS + 10 }, (_, i) => [
      `step-${String(i).padStart(4, '0')}`,
      i,
    ]);
    const kept = parsePositions(pairs(many));
    expect(kept.size).toBe(MAX_STEPS);
    expect(kept.has('step-0000')).toBe(false);
    expect(kept.has(`step-${String(MAX_STEPS + 9).padStart(4, '0')}`)).toBe(true);
  });
});

describe('the popstate a #link click fires while a Back is loading', () => {
  // A small stand-in for the browser: just enough of `window`, `document` and `history` for the tracker.
  class FakeLink {
    readonly href: string;
    constructor(href: string) {
      this.href = href;
    }
    closest(): FakeLink {
      return this;
    }
    getAttribute(name: string): string | null {
      return name === 'href' ? this.href : null;
    }
  }
  const clickOn = (href: string) => {
    const event = new Event('click');
    Object.defineProperty(event, 'target', { value: new FakeLink(href) });
    document.dispatchEvent(event);
  };
  const popstate = () => window.dispatchEvent(new Event('popstate'));

  let stop: (() => void) | undefined;
  let now = 1000;
  let location = '/timeline';
  let step = 'back-step-1';

  beforeEach(() => {
    now = 1000;
    location = '/timeline';
    step = 'back-step-1';
    const win = new EventTarget();
    Object.assign(win, {
      history: {
        scrollRestoration: 'auto',
        get state() {
          return { myspaceStep: step };
        },
        replaceState: () => {},
      },
      scrollY: 0,
      scrollTo: () => {},
      requestAnimationFrame: () => 0,
      crypto: { getRandomValues: (bytes: Uint8Array) => bytes },
      sessionStorage: { getItem: () => null, setItem: () => {} },
    });
    Object.defineProperty(win, 'location', {
      get: () => ({
        pathname: location,
        href: `http://127.0.0.1${location}`,
        origin: 'http://127.0.0.1',
      }),
    });
    const doc = new EventTarget();
    Object.assign(doc, { visibilityState: 'visible' });
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', doc);
    vi.stubGlobal('Element', FakeLink);
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    // The page on screen is /workbench; a Back toward /timeline is noted by its popstate.
    stop = startScrollTracking(() => '/workbench');
    popstate();
  });

  afterEach(() => {
    stop?.();
    takeTraversal();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is ignored: the Back still loading keeps its note', () => {
    clickOn('#main_content');
    now += 5;
    location = '/workbench';
    step = 'fragment-step';
    popstate();
    expect(takeTraversal()).toEqual({ step: 'back-step-1', path: '/timeline' });
  });

  it('is ignored once only: a Back right after it is noted as a Back', () => {
    clickOn('#main_content');
    now += 5;
    popstate(); // the click's own, ignored
    now += 5; // still inside the first 50 ms
    location = '/beyond-work';
    step = 'back-step-2';
    popstate(); // a real Back
    expect(takeTraversal()).toEqual({ step: 'back-step-2', path: '/beyond-work' });
  });

  it('is not expected after about 50 ms', () => {
    clickOn('#main_content');
    now += 60;
    location = '/beyond-work';
    step = 'back-step-3';
    popstate();
    expect(takeTraversal()).toEqual({ step: 'back-step-3', path: '/beyond-work' });
  });

  it('is expected only for a link whose href starts with #', () => {
    clickOn('/workbench#part');
    now += 5;
    location = '/beyond-work';
    step = 'back-step-4';
    popstate();
    expect(takeTraversal()).toEqual({ step: 'back-step-4', path: '/beyond-work' });
  });
});
