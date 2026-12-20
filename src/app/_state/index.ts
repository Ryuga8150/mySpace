/**
 * Module:        App state
 * Purpose:       Owns tidy mode and the record of which animations have played in this browser tab, and makes
 *                every update to them itself (D-089, modules.md §5).
 * Exposes:       Tidy mode: `useTidy()`, `isTidy()`, `setTidy(on)`, `toggleTidy()`.
 *                The played record: `shouldPlay(key)` / `useShouldPlay(key)` ("should this animation play?")
 *                and `markPlayed(key)` ("it has played"). `PRE_PAINT_SCRIPT`, the text of the script the root
 *                layout puts in `<head>`: it sets `data-js`, restores tidy mode (`data-tidy`) and, for sections
 *                already played in this tab, adds one `<style>` that releases their scraps before the first
 *                paint (it reads the played record strictly: only keys of the shape `PLAYED_KEY_PATTERN`, at most
 *                32, the most recent). `PLAYED_KEY_PATTERN`, the one shape a played key may have, so a
 *                behaviour can refuse a key the script would ignore.
 * May depend on: Nothing of ours (browser storage and React only).
 * Announcements: None sent, none heard.
 * Owns:          The `sessionStorage` keys `myspace:tidy` and `myspace:played`, and `data-tidy` on `<html>`
 *                (it follows the state; `data-js` is the pre-paint script's, which also reads both keys and adds
 *                the played-sections `<style>`; the script only reads, App state does every write). Nothing else reaches past this
 *                file (the dependency check enforces it, modules.md §10).
 *
 * Who uses it:
 *   - The tidy toggle (the frame, T5) calls `toggleTidy()` / `setTidy()` and reads `useTidy()` for its pressed state.
 *   - Behaviours (settling, the red-pen circle later) call `useShouldPlay(key)` / `shouldPlay(key)` and then
 *     `markPlayed(key)`. They never write the record themselves.
 *   - Sections never talk to App state; they pass a key to a behaviour.
 *
 * If storage is missing, blocked or full, state lives in memory for the page view and no error reaches the
 * visitor (app-state.ts).
 */
import { appState } from './browser-state.ts';

export { useShouldPlay, useTidy } from './hooks.ts';
export { PRE_PAINT_SCRIPT } from './pre-paint-script.ts';
export { PLAYED_KEY_PATTERN } from './storage-keys.ts';

/** Is tidy mode on? (For code that isn't a React component. Components use `useTidy()`.) */
export const isTidy = (): boolean => appState.isTidy();
/** Turn tidy mode on or off for this tab. */
export const setTidy = (on: boolean): void => appState.setTidy(on);
/** Flip tidy mode for this tab. Returns the new value. */
export const toggleTidy = (): boolean => appState.toggleTidy();
/** Should this animation play now? False in tidy mode and once it has played in this tab. */
export const shouldPlay = (key: string): boolean => appState.shouldPlay(key);
/** Record that this animation has played, so it won't play again in this tab. */
export const markPlayed = (key: string): void => appState.markPlayed(key);
