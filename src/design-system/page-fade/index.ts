/**
 * Module:        Page fade (design system, motion styles)
 * Purpose:       The 150 ms fade-in of page content on page navigation.
 * Exposes:       `PageFade`.
 * May depend on: Tokens only (`--fast`, `--ease`) and the Sass helpers.
 * Announcements: None.
 * Owns:          How the fade looks and how long it takes (D-089). Not when it runs: the app's
 *                fade-on-navigation behaviour decides that.
 */
export { PageFade, type PageFadeProps } from './PageFade.tsx';
