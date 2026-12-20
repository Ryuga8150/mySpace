import type { CSSProperties } from 'react';
import type { Placement, ScrapPlacement } from '../placement/index.ts';
import { CircledFrame } from '../circled-frame/index.ts';
import { Doodle, type DoodleVariant } from '../doodle/index.ts';
import { FilmEdge } from '../film-edge/index.ts';
import { PostmarkStamp } from '../postmark-stamp/index.ts';
import { RedPenMark, type RedPenMarkVariant } from '../red-pen-mark/index.ts';
import { Staple } from '../staple/index.ts';
import { StickyNote } from '../sticky-note/index.ts';
import { Tape } from '../tape/index.ts';
import styles from './scrap-layer.module.scss';

/**
 * The scrap layer (design-system.md §6 and §7.2, D-076, D-083): the decoration attached to ONE record item.
 * Put it inside the record's own box, which must be `position: relative`; every scrap is placed against it.
 *
 * What it does:
 * - Scraps are always in the markup. Tidy mode hides them with CSS alone (`html[data-tidy="on"]`, helpers/
 *   tidy), so turning tidy mode on or off never re-renders anything (D-078).
 * - It takes the placement already worked out for both layouts (placement/), and writes each scrap's numbers
 *   as CSS custom properties. The 768 px breakpoint picks between them in the stylesheet (D-074). Scraps past
 *   the mobile level's count are hidden below 768 px, because the mobile level drops one (D-075).
 * - Every scrap is hidden from screen readers. No scrap holds the only copy of a meaning (§8): each kind's
 *   meaning is also written by a record component (a status label, a place and date).
 *
 * SIDE ROOM. Scraps overhang their record: a postmark or sticky note up to 10 px past the right edge, a circle
 * mark 10 px past each side, a circled frame 8 px, tape 11 px above. And the record itself is shifted and
 * turned, by up to `maxReach()` (placement/) per side: for a 360 by 240 item, 6.5 px at level 1, 12.9 px at
 * level 2 and 21.9 px at level 3. An item at the very edge of the page can therefore stick out by about the
 * sum, 16.5, 22.9 and 31.9 px. QA measured no horizontal scroll on the sample content at 360 px with 16 px or
 * more of side padding, and at 768 and 1366 px with 24 px or more, so the page keeps at least that. A worst-case
 * seed on a taller item can need more (328 wide by 500 tall at level 2: 28 px), so the page wrapper should also
 * set `overflow-x: clip`, and then a scrap can never make the page scroll sideways.
 *
 * THE SHARED CONTRACT with the motion styles (T3 and T4): each scrap's OUTER element carries `data-scrap` and
 * `--scrap-index` (0, 1, 2 ...), and its final position is its `transform` (rotation) with `top`, `left`,
 * `right` and `bottom`. Nothing here sets the separate `translate`, `rotate` or `opacity` properties on that
 * element: settling animates only those three, so the two never overwrite each other.
 */

/** One scrap, as plain values: which piece, and the words it needs. */
export type ScrapSpec =
  | { readonly kind: 'tape' }
  | { readonly kind: 'staple' }
  | { readonly kind: 'postmark'; readonly place: string; readonly date?: string }
  | { readonly kind: 'sticky' }
  | { readonly kind: 'mark'; readonly variant: RedPenMarkVariant }
  | { readonly kind: 'frame' }
  | { readonly kind: 'doodle'; readonly variant?: DoodleVariant }
  | { readonly kind: 'film-edge' };

export interface ScrapLayerProps {
  /** The scraps to draw, in order. A level that allows fewer takes the first ones. */
  readonly scraps: readonly ScrapSpec[];
  /** The placement for the desktop layout (768 px and up). */
  readonly desktop: Placement;
  /** The placement for the mobile journal, from `place()` with `mobileLevel(...)`. */
  readonly mobile: Placement;
}

function piece(spec: ScrapSpec) {
  switch (spec.kind) {
    case 'tape':
      return <Tape />;
    case 'staple':
      return <Staple />;
    case 'postmark':
      return (
        <PostmarkStamp
          place={spec.place}
          {...(spec.date === undefined ? {} : { date: spec.date })}
        />
      );
    case 'sticky':
      return <StickyNote />;
    case 'mark':
      return <RedPenMark variant={spec.variant} />;
    case 'frame':
      return <CircledFrame />;
    case 'doodle':
      return <Doodle {...(spec.variant === undefined ? {} : { variant: spec.variant })} />;
    case 'film-edge':
      return <FilmEdge />;
  }
}

/** The kind's own style name (its anchor on the record), from its spec. */
function anchorClass(spec: ScrapSpec): string | undefined {
  switch (spec.kind) {
    case 'mark':
      return styles[`mark-${spec.variant}`];
    case 'film-edge':
      return styles['film-edge'];
    default:
      return styles[spec.kind];
  }
}

/** A scrap's three unit numbers as the custom properties of one layout, `suffix` d for desktop and m for mobile. */
function numbers(suffix: 'd' | 'm', scrap: ScrapPlacement): Record<string, string> {
  return {
    [`--scrap-along-${suffix}`]: String(scrap.along),
    [`--scrap-across-${suffix}`]: String(scrap.across),
    [`--scrap-turn-${suffix}`]: String(scrap.turn),
  };
}

export function ScrapLayer({ scraps, desktop, mobile }: ScrapLayerProps) {
  const count = Math.min(scraps.length, desktop.scraps.length);
  return (
    <>
      {scraps.slice(0, count).map((spec, index) => {
        const onDesktop = desktop.scraps[index];
        if (onDesktop === undefined) return null;
        const onMobile = mobile.scraps[index];
        const style = {
          '--scrap-index': index,
          ...numbers('d', onDesktop),
          ...(onMobile === undefined ? {} : numbers('m', onMobile)),
        } as CSSProperties;
        const classes = [
          styles.scrap,
          anchorClass(spec),
          onMobile === undefined ? styles.desktopOnly : undefined,
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <div
            key={index}
            className={classes}
            style={style}
            data-scrap=""
            data-scrap-kind={spec.kind}
            aria-hidden="true"
          >
            {piece(spec)}
          </div>
        );
      })}
    </>
  );
}
