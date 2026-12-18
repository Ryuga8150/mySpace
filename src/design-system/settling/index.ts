/**
 * Module:        Settling (design system, motion styles)
 * Purpose:       The styles and timings of scraps settling into place, driven by one `data-settle` value.
 * Exposes:       `Settling`, `SettleState`, `SETTLE_STATES`, `SETTLE_FAILSAFE_MS`.
 * May depend on: Tokens only (`--slow`, `--stagger`, `--ease`, `--fast`, `--s-3`) and the Sass helpers.
 * Announcements: None.
 * Owns:          How settling looks and how long it takes (D-089: the design system owns animation styles).
 *                It never decides when: the app's settle-section behaviour does.
 */
export {
  Settling,
  SETTLE_FAILSAFE_MS,
  SETTLE_STATES,
  type SettleState,
  type SettlingProps,
} from './Settling.tsx';
