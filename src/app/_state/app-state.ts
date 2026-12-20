import { PLAYED_KEY, TIDY_ATTRIBUTE, TIDY_KEY, TIDY_ON } from './storage-keys.ts';

/**
 * The App state store (D-089, modules.md §5): tidy mode, and the record of which animations have played in
 * this browser tab. It makes every write itself; nothing else touches the storage or `data-tidy`.
 *
 * The browser is injected, so the logic is plain functions a test can run with no DOM. The real wiring is in
 * browser-state.ts.
 *
 * Nothing here may ever throw at the visitor. Storage can be missing, blocked (`SecurityError`, as in some
 * private modes and sandboxed frames) or full (`QuotaExceededError`). Every storage call is wrapped, and on
 * failure the value simply stays in memory: it lasts for the page view, the toggle still works, and a
 * navigation inside the app keeps it because the page's scripts keep running. What is lost is only the
 * memory across a refresh.
 */

/** The part of `Storage` this store uses. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The part of an element this store uses (`<html>`). */
export interface AttributeTarget {
  /** The attribute's value, or `null` where it is not set. */
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

export interface AppStateEnv {
  /** This tab's storage, or `undefined` if there is none. Reading it may throw (a blocked browser). */
  storage(): StorageLike | undefined;
  /** The element that carries `data-tidy`, or `undefined` where there is none (the server). */
  root(): AttributeTarget | undefined;
}

export interface AppState {
  /** Is tidy mode on? */
  isTidy(): boolean;
  /** Turn tidy mode on or off: remembered for the tab, and `data-tidy` follows. */
  setTidy(on: boolean): void;
  /** Flip tidy mode. Returns the new value. */
  toggleTidy(): boolean;
  /** Should this animation play now? False in tidy mode, and once it has played in this tab. */
  shouldPlay(key: string): boolean;
  /** Record that this animation has played, so it won't play again in this tab. */
  markPlayed(key: string): void;
  /** Hear every change, and put `data-tidy` in step with the state. Returns the function that stops listening. */
  subscribe(listener: () => void): () => void;
}

/** Runs `action`; returns `fallback` if it throws. The storage must never be able to hurt the page. */
function attempt<T>(action: () => T, fallback: T): T {
  try {
    return action();
  } catch {
    return fallback;
  }
}

/** The played keys in a stored JSON text; anything unreadable counts as "nothing played". */
function parsePlayed(text: string | null): string[] {
  if (text === null) return [];
  const value: unknown = attempt(() => JSON.parse(text), undefined);
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

export function createAppState(env: AppStateEnv): AppState {
  let loaded = false;
  let tidy = false;
  const played = new Set<string>();
  const listeners = new Set<() => void>();

  const storage = (): StorageLike | undefined => attempt(() => env.storage(), undefined);
  const write = (key: string, value: string): void => {
    attempt(() => storage()?.setItem(key, value), undefined);
  };

  /**
   * Puts `data-tidy` in step with the state, and writes only when the page disagrees. Even a write of the
   * value that is already there is a change the browser reports to every MutationObserver (and the page
   * would count it as a change before first paint), so an attribute that already matches is left alone.
   */
  function syncAttribute(): void {
    attempt(() => {
      const root = env.root();
      if (root === undefined) return;
      const current = root.getAttribute(TIDY_ATTRIBUTE);
      if (tidy) {
        if (current !== TIDY_ON) root.setAttribute(TIDY_ATTRIBUTE, TIDY_ON);
      } else if (current !== null) {
        root.removeAttribute(TIDY_ATTRIBUTE);
      }
    }, undefined);
  }

  /** Reads the tab's storage once, the first time anything asks. After that, memory is the truth. It changes nothing in the page. */
  function load(): void {
    if (loaded) return;
    loaded = true;
    const store = storage();
    tidy = attempt(() => store?.getItem(TIDY_KEY) === TIDY_ON, false);
    for (const key of attempt(() => parsePlayed(store?.getItem(PLAYED_KEY) ?? null), [])) {
      played.add(key);
    }
  }

  // A listener that throws is that listener's bug: it must not stop the others from hearing the change, and it
  // must not escape into setTidy or markPlayed (the toggle would then look broken). It is reported to the console.
  const emit = (): void => {
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch (error) {
        console.error('An App state listener threw:', error);
      }
    }
  };

  function setTidy(on: boolean): void {
    load();
    if (tidy === on) return;
    tidy = on;
    write(TIDY_KEY, on ? TIDY_ON : 'off');
    syncAttribute();
    emit();
  }

  return {
    isTidy() {
      load();
      return tidy;
    },
    setTidy,
    toggleTidy() {
      load();
      setTidy(!tidy);
      return tidy;
    },
    shouldPlay(key) {
      load();
      return !tidy && !played.has(key);
    },
    markPlayed(key) {
      load();
      if (played.has(key)) return;
      played.add(key);
      write(PLAYED_KEY, JSON.stringify([...played]));
      emit();
    },
    subscribe(listener) {
      // Subscribing happens in an effect, not while rendering, so this is the safe moment to make sure
      // `data-tidy` agrees with the state (the pre-paint script normally set it already: nothing is written). Reading the
      // state during a render never touches the page.
      load();
      syncAttribute();
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
