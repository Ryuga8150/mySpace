import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FadeOnNavigation } from '@/app/_behaviours/fade-on-navigation/index.ts';
import { SettleSection } from '@/app/_behaviours/settle-section/index.ts';
import { settleState, type SettleInputs } from '@/app/_behaviours/settle-state.ts';
import { whenVisible, type ObserverConstructor } from '@/app/_behaviours/when-visible.ts';
import { PageFade } from '@/design-system/page-fade/index.ts';
import { SETTLE_FAILSAFE_MS, SETTLE_STATES, Settling } from '@/design-system/settling/index.ts';

describe('what the server sends (the first paint of a first load)', () => {
  it('renders a settle section as `pending`, with its content and its scraps in the markup', () => {
    const html = renderToStaticMarkup(
      <SettleSection sectionKey="home">
        <p>Real record text</p>
        <div data-scrap="" aria-hidden="true" style={{ ['--scrap-index' as string]: 0 }} />
      </SettleSection>,
    );
    expect(html).toContain('data-settle="pending"');
    // The wrapper carries its own record key, for the pre-paint script to find (the same for every visitor).
    expect(html).toContain('data-settle-key="settle:home"');
    expect(html).toContain('Real record text');
    expect(html).toContain('data-scrap');
    // The safety timer's length comes from the one constant.
    expect(html).toContain(`--settle-failsafe:${SETTLE_FAILSAFE_MS}ms`);
  });

  it('renders the page fade with no step on a first load: nothing to animate', () => {
    const html = renderToStaticMarkup(
      <FadeOnNavigation>
        <p>Page</p>
      </FadeOnNavigation>,
    );
    expect(html).toContain('<p>Page</p>');
    expect(html).not.toContain('data-fade');
  });

  it('page fade steps alternate between two animations so each one restarts', () => {
    const at = (step: number) =>
      renderToStaticMarkup(<PageFade step={step}>x</PageFade>).match(/data-fade="(\w)"/)?.[1];
    expect(at(0)).toBeUndefined();
    expect(at(1)).toBe('a');
    expect(at(2)).toBe('b');
    expect(at(3)).toBe('a');
  });

  it('Settling renders every state as a value of data-settle', () => {
    for (const state of ['pending', 'waiting', 'play', 'done'] as const) {
      expect(renderToStaticMarkup(<Settling state={state}>x</Settling>)).toContain(
        `data-settle="${state}"`,
      );
    }
    // There is no `revealed` any more: a refresh in a played tab is never held, so there is nothing to reveal.
    expect(SETTLE_STATES).toEqual(['pending', 'waiting', 'play', 'done']);
    expect(renderToStaticMarkup(<Settling state="done">x</Settling>)).not.toContain(
      'data-settle-key',
    );
  });
});

describe('the section key', () => {
  const render = (sectionKey: string) =>
    renderToStaticMarkup(<SettleSection sectionKey={sectionKey}>x</SettleSection>);

  it('accepts keys of the shape the pre-paint script acts on', () => {
    for (const key of ['home', 'build-log', 'A_b-9', 'a'.repeat(40)]) {
      expect(render(key)).toContain(`data-settle-key="settle:${key}"`);
    }
  });

  it('throws at render, saying what is wrong and the allowed shape, for a key the script would ignore', () => {
    for (const key of ['', 'a'.repeat(41), 'a b', 'a"b', 'a]b', 'a:b', 'a/b', 'é', 'a\n', '<b>']) {
      expect(() => render(key)).toThrow(/SettleSection: sectionKey .* is not allowed/);
    }
    expect(() => render('a b')).toThrow(/1 to 40 characters/);
    expect(() => render('a b')).toThrow(/never one per entry/);
  });
});

describe('which settle state a section shows', () => {
  const base: SettleInputs = {
    hydrating: false,
    shownEarly: false,
    phase: 'idle',
    shouldPlay: true,
    reducedMotion: false,
  };
  const state = (change: Partial<SettleInputs>) => settleState({ ...base, ...change });

  it('matches the server markup while hydrating, whatever else is true', () => {
    expect(state({ hydrating: true, shouldPlay: false, reducedMotion: true })).toBe('pending');
  });

  it('leaves scraps the safety timer already showed on screen alone, whatever else is true', () => {
    expect(state({ shownEarly: true })).toBe('done');
    expect(state({ shownEarly: true, shouldPlay: false })).toBe('done');
    // ...but the markup still has to match the server's while hydrating.
    expect(state({ shownEarly: true, hydrating: true })).toBe('pending');
  });

  it('waits for the section to scroll into view when it should play', () => {
    expect(state({})).toBe('waiting');
  });

  it('plays while playing, even though it is now recorded as played', () => {
    expect(state({ phase: 'playing', shouldPlay: false })).toBe('play');
  });

  it('is done once finished', () => {
    expect(state({ phase: 'finished', shouldPlay: false })).toBe('done');
  });

  it('shows the final state straight away when already played or in tidy mode (shouldPlay is false)', () => {
    expect(state({ shouldPlay: false })).toBe('done');
  });

  it('is `done`, never a fade, for a section already played in this tab, however the page was loaded', () => {
    // (T4b) The pre-paint script released its scraps before the first paint, so nothing changes at hydration.
    for (const reducedMotion of [false, true]) {
      expect(state({ shouldPlay: false, reducedMotion })).toBe('done');
    }
  });

  it('no longer looks at where the section came from: `fromServer` changes nothing', () => {
    // The input was removed with `revealed`; an old caller passing it must get the same answers.
    const old = { ...base, shouldPlay: false, fromServer: true } as SettleInputs;
    expect(settleState(old)).toBe('done');
    expect(settleState({ ...old, reducedMotion: true })).toBe('done');
  });

  it('still matches the server markup while hydrating, even for a section already played', () => {
    expect(state({ hydrating: true, shouldPlay: false })).toBe('pending');
  });

  it('plays nothing under reduced motion', () => {
    expect(state({ reducedMotion: true })).toBe('done');
  });
});

describe('when a section scrolls into view', () => {
  /** A fake IntersectionObserver the test drives by hand. */
  function fake() {
    const created: Array<{
      callback: (entries: Array<{ isIntersecting: boolean }>) => void;
      options?: { rootMargin?: string };
      observed: Element[];
      disconnected: number;
    }> = [];
    const Observer = class {
      private readonly record;
      constructor(
        callback: (entries: Array<{ isIntersecting: boolean }>) => void,
        options?: { rootMargin?: string },
      ) {
        this.record = { callback, options, observed: [] as Element[], disconnected: 0 };
        created.push(this.record);
      }
      observe(element: Element) {
        this.record.observed.push(element);
      }
      disconnect() {
        this.record.disconnected += 1;
      }
    } as unknown as ObserverConstructor;
    return { created, Observer };
  }
  const element = {} as Element;

  it('calls back once, on the first intersection, then stops watching', () => {
    const { created, Observer } = fake();
    const onVisible = vi.fn();
    whenVisible(element, onVisible, Observer);
    const [watch] = created;
    expect(watch?.observed).toEqual([element]);
    // Any part on the screen counts (no shrunken edge): a short section at the very end of a page still does.
    expect(watch?.options).toBeUndefined();

    watch?.callback([{ isIntersecting: false }]);
    expect(onVisible).not.toHaveBeenCalled();
    watch?.callback([{ isIntersecting: true }]);
    expect(onVisible).toHaveBeenCalledTimes(1);
    expect(watch?.disconnected).toBe(1);
  });

  it('stops watching when cleaned up (React clean-up, strict mode)', () => {
    const { created, Observer } = fake();
    const onVisible = vi.fn();
    const stop = whenVisible(element, onVisible, Observer);
    stop();
    expect(created[0]?.disconnected).toBe(1);
    expect(onVisible).not.toHaveBeenCalled();
  });

  it('settles at once, on the next tick, with no IntersectionObserver: scraps are never held back', async () => {
    vi.useFakeTimers();
    try {
      const onVisible = vi.fn();
      whenVisible(element, onVisible, undefined);
      expect(onVisible).not.toHaveBeenCalled(); // never synchronous
      vi.runAllTimers();
      expect(onVisible).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('does the same if the observer throws, and cancels the pending call when cleaned up', () => {
    vi.useFakeTimers();
    try {
      const Throwing = class {
        constructor() {
          throw new Error('unsupported');
        }
      } as unknown as ObserverConstructor;
      const onVisible = vi.fn();
      const stop = whenVisible(element, onVisible, Throwing);
      stop();
      vi.runAllTimers();
      expect(onVisible).not.toHaveBeenCalled();
      whenVisible(element, onVisible, Throwing);
      vi.runAllTimers();
      expect(onVisible).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
