import { describe, expect, it, vi } from 'vitest';
import {
  createAppState,
  type AppStateEnv,
  type AttributeTarget,
  type StorageLike,
} from '@/app/_state/app-state.ts';
import { PLAYED_KEY, TIDY_KEY } from '@/app/_state/storage-keys.ts';

/** A browser tab's storage: a map, with hooks to make any call fail. */
function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const storage: StorageLike & { data: Map<string, string>; writes: string[] } = {
    data,
    writes: [],
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      storage.writes.push(key);
      data.set(key, value);
    },
  };
  return storage;
}

/** `<html>`, as far as the store is concerned. */
function fakeRoot(initial: Record<string, string> = {}) {
  const attributes = new Map<string, string>(Object.entries(initial));
  /** Every write, in order: a write of the value already there still counts (a browser reports it too). */
  const writes: string[] = [];
  const root: AttributeTarget & { attributes: Map<string, string>; writes: string[] } = {
    attributes,
    writes,
    getAttribute: (name) => attributes.get(name) ?? null,
    setAttribute(name, value) {
      writes.push(`set ${name}=${value}`);
      attributes.set(name, value);
    },
    removeAttribute(name) {
      writes.push(`remove ${name}`);
      attributes.delete(name);
    },
  };
  return root;
}

const make = (storage: () => StorageLike | undefined, root = fakeRoot()) => {
  const env: AppStateEnv = { storage, root: () => root };
  return { state: createAppState(env), root };
};

const securityError = () => new DOMException('The operation is insecure.', 'SecurityError');
const quotaError = () => new DOMException('Storage is full.', 'QuotaExceededError');

describe('App state: tidy mode (D-041)', () => {
  it('writes data-tidy only when its value changes', () => {
    // Already on (the pre-paint script set it): subscribing, again and again, writes nothing.
    const on = fakeRoot({ 'data-tidy': 'on' });
    const { state } = make(() => fakeStorage({ [TIDY_KEY]: 'on' }), on);
    state.subscribe(() => undefined)();
    state.subscribe(() => undefined);
    expect(on.writes).toEqual([]);
    // Turning it off removes it once; turning it off again writes nothing more.
    state.setTidy(false);
    state.setTidy(false);
    expect(on.writes).toEqual(['remove data-tidy']);
    // Already off and absent: nothing to remove.
    const off = fakeRoot();
    make(() => fakeStorage(), off).state.subscribe(() => undefined);
    expect(off.writes).toEqual([]);
    // Out of step with the state: one write puts it right, then nothing.
    const stale = fakeRoot();
    const tidy = make(() => fakeStorage({ [TIDY_KEY]: 'on' }), stale);
    tidy.state.subscribe(() => undefined);
    tidy.state.subscribe(() => undefined);
    expect(stale.writes).toEqual(['set data-tidy=on']);
    const wrong = fakeRoot({ 'data-tidy': 'on' });
    make(() => fakeStorage(), wrong).state.subscribe(() => undefined);
    expect(wrong.writes).toEqual(['remove data-tidy']);
    // Changing the mode writes once.
    const flip = fakeRoot();
    const mode = make(() => fakeStorage(), flip);
    mode.state.subscribe(() => undefined);
    mode.state.setTidy(true);
    mode.state.setTidy(true);
    expect(flip.writes).toEqual(['set data-tidy=on']);
  });

  it('starts in scrapbook mode, with no data-tidy', () => {
    const { state, root } = make(() => fakeStorage());
    expect(state.isTidy()).toBe(false);
    expect(root.attributes.has('data-tidy')).toBe(false);
  });

  it('turns on and off, keeps the storage and data-tidy in step, and tells listeners', () => {
    const storage = fakeStorage();
    const { state, root } = make(() => storage);
    const heard = vi.fn();
    state.subscribe(heard);

    state.setTidy(true);
    expect(state.isTidy()).toBe(true);
    expect(storage.data.get(TIDY_KEY)).toBe('on');
    expect(root.attributes.get('data-tidy')).toBe('on');
    expect(heard).toHaveBeenCalledTimes(1);

    expect(state.toggleTidy()).toBe(false);
    expect(storage.data.get(TIDY_KEY)).toBe('off');
    expect(root.attributes.has('data-tidy')).toBe(false);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('does nothing, and tells nobody, when set to what it already is', () => {
    const storage = fakeStorage();
    const { state } = make(() => storage);
    const heard = vi.fn();
    state.subscribe(heard);
    state.setTidy(false);
    expect(heard).not.toHaveBeenCalled();
    expect(storage.writes).toEqual([]);
  });

  it('lets one throwing listener neither starve the others nor escape the call that changed the state', () => {
    const { state } = make(() => fakeStorage());
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const before = vi.fn();
      const after = vi.fn();
      state.subscribe(before);
      state.subscribe(() => {
        throw new Error('a listener bug');
      });
      state.subscribe(after);
      expect(() => state.setTidy(true)).not.toThrow();
      expect(() => state.markPlayed('a')).not.toThrow();
      expect(before).toHaveBeenCalledTimes(2);
      expect(after).toHaveBeenCalledTimes(2);
      expect(state.isTidy()).toBe(true);
      expect(quiet).toHaveBeenCalledTimes(2);
    } finally {
      quiet.mockRestore();
    }
  });

  it('stops telling a listener that unsubscribed', () => {
    const { state } = make(() => fakeStorage());
    const heard = vi.fn();
    const stop = state.subscribe(heard);
    stop();
    state.setTidy(true);
    expect(heard).not.toHaveBeenCalled();
  });

  it('stays on across a refresh (the same tab storage) and starts off in a new tab (a new storage)', () => {
    const tab = fakeStorage();
    make(() => tab).state.setTidy(true);

    const refreshed = make(() => tab);
    expect(refreshed.state.isTidy()).toBe(true);
    // Reading never touches the page (it happens while React renders)...
    expect(refreshed.root.attributes.has('data-tidy')).toBe(false);
    // ...but the first subscription (made in an effect) puts data-tidy back, in case the pre-paint script could not.
    refreshed.state.subscribe(() => {});
    expect(refreshed.root.attributes.get('data-tidy')).toBe('on');

    expect(make(() => fakeStorage()).state.isTidy()).toBe(false);
  });

  it('reads anything but "on" as off', () => {
    for (const value of ['off', 'true', 'ON', '']) {
      expect(make(() => fakeStorage({ [TIDY_KEY]: value })).state.isTidy()).toBe(false);
    }
  });
});

describe('App state: the played record (D-079)', () => {
  it('says an animation should play until it is marked, then not again', () => {
    const storage = fakeStorage();
    const { state } = make(() => storage);
    expect(state.shouldPlay('settle:home')).toBe(true);
    state.markPlayed('settle:home');
    expect(state.shouldPlay('settle:home')).toBe(false);
    expect(state.shouldPlay('settle:workbench')).toBe(true);
    expect(JSON.parse(storage.data.get(PLAYED_KEY) ?? 'null')).toEqual(['settle:home']);
  });

  it('is remembered across a refresh and forgotten in a new tab', () => {
    const tab = fakeStorage();
    make(() => tab).state.markPlayed('settle:home');
    expect(make(() => tab).state.shouldPlay('settle:home')).toBe(false);
    expect(make(() => fakeStorage()).state.shouldPlay('settle:home')).toBe(true);
  });

  it('writes once and tells listeners once, however often it is marked', () => {
    const storage = fakeStorage();
    const { state } = make(() => storage);
    const heard = vi.fn();
    state.subscribe(heard);
    state.markPlayed('a');
    state.markPlayed('a');
    expect(storage.writes).toEqual([PLAYED_KEY]);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('keeps every key, in order', () => {
    const storage = fakeStorage();
    const { state } = make(() => storage);
    state.markPlayed('a');
    state.markPlayed('b');
    expect(JSON.parse(storage.data.get(PLAYED_KEY) ?? 'null')).toEqual(['a', 'b']);
  });

  it('should not play in tidy mode, and does not count that as played', () => {
    const { state } = make(() => fakeStorage());
    state.setTidy(true);
    expect(state.shouldPlay('settle:home')).toBe(false);
    state.setTidy(false);
    expect(state.shouldPlay('settle:home')).toBe(true);
  });

  it('treats a record it cannot read as empty', () => {
    for (const text of ['not json', '{"a":1}', '"a"', '42', 'null', '']) {
      const { state } = make(() => fakeStorage({ [PLAYED_KEY]: text }));
      expect(state.shouldPlay('a')).toBe(true);
    }
  });

  it('ignores entries of the record that are not text', () => {
    const { state } = make(() =>
      fakeStorage({ [PLAYED_KEY]: JSON.stringify(['a', 3, null, 'b']) }),
    );
    expect(state.shouldPlay('a')).toBe(false);
    expect(state.shouldPlay('b')).toBe(false);
    expect(state.shouldPlay('3')).toBe(true);
  });
});

describe('App state: every storage failure stays in memory and never throws (T4)', () => {
  /** Each way storage can fail: absent, blocked from the first touch, unreadable, unwritable, full. */
  const failures: ReadonlyArray<readonly [string, () => StorageLike | undefined]> = [
    ['missing (no sessionStorage at all)', () => undefined],
    [
      'a SecurityError when it is reached (a blocked browser)',
      () => {
        throw securityError();
      },
    ],
    [
      'a SecurityError when it is read',
      () => ({
        getItem: () => {
          throw securityError();
        },
        setItem: () => {},
      }),
    ],
    [
      'a SecurityError when it is written',
      () => ({
        getItem: () => null,
        setItem: () => {
          throw securityError();
        },
      }),
    ],
    [
      'a QuotaExceededError when it is written (full)',
      () => ({
        getItem: () => null,
        setItem: () => {
          throw quotaError();
        },
      }),
    ],
  ];

  it.each(failures)('%s', (_name, storage) => {
    const { state, root } = make(storage);

    // Reading falls back to the defaults: scrapbook mode, nothing played.
    expect(state.isTidy()).toBe(false);
    expect(state.shouldPlay('settle:home')).toBe(true);

    // The toggle still works, for the page view, and data-tidy follows.
    const heard = vi.fn();
    state.subscribe(heard);
    expect(() => state.setTidy(true)).not.toThrow();
    expect(state.isTidy()).toBe(true);
    expect(root.attributes.get('data-tidy')).toBe('on');
    expect(state.toggleTidy()).toBe(false);
    expect(root.attributes.has('data-tidy')).toBe(false);
    expect(heard).toHaveBeenCalledTimes(2);

    // The played record works in memory too.
    expect(() => state.markPlayed('settle:home')).not.toThrow();
    expect(state.shouldPlay('settle:home')).toBe(false);
    expect(heard).toHaveBeenCalledTimes(3);
  });

  it('does not throw if the element for data-tidy is missing or refuses', () => {
    const state = createAppState({
      storage: () => fakeStorage(),
      root: () => {
        throw new Error('no document');
      },
    });
    expect(() => state.setTidy(true)).not.toThrow();
    expect(state.isTidy()).toBe(true);
    const noRoot = createAppState({ storage: () => fakeStorage(), root: () => undefined });
    expect(() => noRoot.setTidy(true)).not.toThrow();
  });

  it('asks the storage again on every write, so a storage that comes back is used again', () => {
    let blocked = true;
    const inner = fakeStorage();
    const { state } = make(() => {
      if (blocked) throw securityError();
      return inner;
    });
    state.markPlayed('a');
    expect(inner.writes).toEqual([]);
    blocked = false;
    state.markPlayed('b');
    expect(JSON.parse(inner.data.get(PLAYED_KEY) ?? 'null')).toEqual(['a', 'b']);
  });
});
