import { describe, expect, it, vi } from 'vitest';
import {
  FALLBACK_DELAY_MS,
  IDLE_TIMEOUT_MS,
  PREFETCH_ROUTES,
  schedulePrefetch,
  type PrefetchEnv,
} from '@/app/_data/prefetch.ts';

/** A fake browser: the test fires `load`, then the idle callback or the timer, by hand. */
function fakeEnv({ loaded = false, withIdle = true } = {}) {
  let loadListener: (() => void) | undefined;
  let idleCallback: (() => void) | undefined;
  let timerCallback: (() => void) | undefined;
  const idleRequest = vi.fn((callback: () => void) => {
    idleCallback = callback;
    return 3;
  });
  const idleCancel = vi.fn(() => {
    idleCallback = undefined;
  });
  const env = {
    isLoaded: () => loaded,
    onLoad: vi.fn((callback: () => void) => {
      loadListener = callback;
      return () => {
        loadListener = undefined;
      };
    }),
    setTimeout: vi.fn((callback: () => void) => {
      timerCallback = callback;
      return 7;
    }),
    clearTimeout: vi.fn(() => {
      timerCallback = undefined;
    }),
    ...(withIdle ? { idle: { request: idleRequest, cancel: idleCancel } } : {}),
  } satisfies PrefetchEnv;
  return {
    env,
    idleRequest,
    idleCancel,
    fireLoad: () => loadListener?.(),
    fireIdle: () => idleCallback?.(),
    fireTimer: () => timerCallback?.(),
  };
}

describe('D-142 prefetch trigger (T6 criterion 5)', () => {
  it('always prefetches the same four routes, in tab order, Home excluded', () => {
    expect(PREFETCH_ROUTES).toEqual(['/workbench', '/timeline', '/beyond-work', '/whats-next']);
  });

  it('with requestIdleCallback: waits for load, then requests idle with a 2 s timeout', () => {
    const fake = fakeEnv();
    const prefetch = vi.fn();
    schedulePrefetch(PREFETCH_ROUTES, prefetch, fake.env);

    expect(fake.env.onLoad).toHaveBeenCalledTimes(1);
    expect(fake.idleRequest).not.toHaveBeenCalled();
    fake.fireLoad();
    expect(fake.idleRequest).toHaveBeenCalledTimes(1);
    expect(fake.idleRequest).toHaveBeenCalledWith(expect.any(Function), {
      timeout: IDLE_TIMEOUT_MS,
    });
    expect(IDLE_TIMEOUT_MS).toBe(2000);
    expect(prefetch).not.toHaveBeenCalled();
    expect(fake.env.setTimeout).not.toHaveBeenCalled();

    fake.fireIdle();
    expect(prefetch.mock.calls.map(([route]) => route)).toEqual(PREFETCH_ROUTES);
  });

  it('without requestIdleCallback: a fixed 1 s timer after load', () => {
    const fake = fakeEnv({ withIdle: false });
    const prefetch = vi.fn();
    schedulePrefetch(PREFETCH_ROUTES, prefetch, fake.env);

    expect(fake.env.setTimeout).not.toHaveBeenCalled();
    fake.fireLoad();
    expect(fake.env.setTimeout).toHaveBeenCalledTimes(1);
    expect(fake.env.setTimeout).toHaveBeenCalledWith(expect.any(Function), FALLBACK_DELAY_MS);
    expect(FALLBACK_DELAY_MS).toBe(1000);
    expect(prefetch).not.toHaveBeenCalled();

    fake.fireTimer();
    expect(prefetch.mock.calls.map(([route]) => route)).toEqual(PREFETCH_ROUTES);
  });

  it('starts at once when the page has already loaded (hydration after load)', () => {
    const fake = fakeEnv({ loaded: true });
    const prefetch = vi.fn();
    schedulePrefetch(PREFETCH_ROUTES, prefetch, fake.env);
    expect(fake.env.onLoad).not.toHaveBeenCalled();
    expect(fake.idleRequest).toHaveBeenCalledTimes(1);
    fake.fireIdle();
    expect(prefetch).toHaveBeenCalledTimes(PREFETCH_ROUTES.length);
  });

  it('fires exactly once, however often the idle callback or the load event repeats', () => {
    const fake = fakeEnv();
    const prefetch = vi.fn();
    const onFired = vi.fn();
    schedulePrefetch(PREFETCH_ROUTES, prefetch, fake.env, onFired);
    fake.fireLoad();
    fake.fireIdle();
    fake.fireIdle();
    fake.fireLoad();
    expect(prefetch).toHaveBeenCalledTimes(PREFETCH_ROUTES.length);
    expect(onFired).toHaveBeenCalledTimes(1);
  });

  it('can be cancelled before load, and while pending (effect clean-up)', () => {
    const beforeLoad = fakeEnv();
    const prefetchA = vi.fn();
    const cancelA = schedulePrefetch(PREFETCH_ROUTES, prefetchA, beforeLoad.env);
    cancelA();
    beforeLoad.fireLoad();
    expect(beforeLoad.idleRequest).not.toHaveBeenCalled();
    expect(prefetchA).not.toHaveBeenCalled();

    const pendingIdle = fakeEnv({ loaded: true });
    const prefetchB = vi.fn();
    const cancelB = schedulePrefetch(PREFETCH_ROUTES, prefetchB, pendingIdle.env);
    cancelB();
    expect(pendingIdle.idleCancel).toHaveBeenCalledWith(3);
    pendingIdle.fireIdle();
    expect(prefetchB).not.toHaveBeenCalled();

    const pendingTimer = fakeEnv({ loaded: true, withIdle: false });
    const prefetchC = vi.fn();
    schedulePrefetch(PREFETCH_ROUTES, prefetchC, pendingTimer.env)();
    expect(pendingTimer.env.clearTimeout).toHaveBeenCalledWith(7);
    pendingTimer.fireTimer();
    expect(prefetchC).not.toHaveBeenCalled();
  });

  it('prefetches nothing at schedule time: the tabs never prefetch on view', () => {
    const fake = fakeEnv();
    const prefetch = vi.fn();
    schedulePrefetch(PREFETCH_ROUTES, prefetch, fake.env);
    expect(prefetch).not.toHaveBeenCalled();
  });
});
