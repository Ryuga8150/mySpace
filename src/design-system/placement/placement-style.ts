import type { CSSProperties } from 'react';
import type { Placement } from './place.ts';

/**
 * The CSS custom properties that carry a record item's placement to its stylesheet (helpers/ record-placement).
 * The section calls `place()` once for the desktop layout and once for the mobile journal, and the 768 px
 * breakpoint in CSS picks the pair to use (D-074, D-083), so no script measures anything.
 *
 * Numbers are written with their unit, to a fixed number of places, so the same placement always makes the
 * same style text (which also keeps the pre-rendered page and the browser's copy identical).
 */
export function placementStyle(desktop: Placement, mobile: Placement): CSSProperties {
  const one = (suffix: 'd' | 'm', placement: Placement) => ({
    [`--place-rotation-${suffix}`]: `${placement.rotation}deg`,
    [`--place-x-${suffix}`]: `${placement.offsetX}px`,
    [`--place-y-${suffix}`]: `${placement.offsetY}px`,
    [`--place-pull-${suffix}`]: `${placement.pullUp}px`,
  });
  return { ...one('m', mobile), ...one('d', desktop) } as CSSProperties;
}
