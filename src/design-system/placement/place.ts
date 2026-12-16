/**
 * Scrap placement (D-083, refining D-066; design-system.md §6): where a record item sits and where its scraps
 * go, worked out from three plain inputs and nothing else.
 *
 *   seed     the entry's id (the fixed seed)
 *   context  the section and component slot, for example "home/exhibit" (may change the result, so an entry
 *            can sit differently on Home than on its own page)
 *   level    the mess level for that section and layout (0 to 3, D-075)
 *
 * The same three inputs always give the same answer. `place()` is pure: no clock, no random numbers, no
 * viewport, no DOM, no stored state. Reloading, revisiting or building again changes nothing.
 *
 * Mobile is a second call, not a mode: the caller passes the level already adjusted with `mobileLevel()`, and
 * the section turns both results into CSS custom properties, so the 768 px breakpoint picks between them in
 * CSS (placement-style.ts). Tidy mode is not a level passed in here: it is a CSS switch that hides scraps and
 * clears the transforms (helpers/ tidy), so the calculation never depends on it.
 */

/** The mess levels (D-075). 0 is tidy mode: no scraps, no rotation, no overlap. */
export type MessLevel = 0 | 1 | 2 | 3;

/** What one mess level allows. These are the numbers in tokens.scss (`--mess-N-*`); a test keeps them equal. */
export interface LevelRules {
  /** How many scraps the item gets. */
  readonly scraps: number;
  /** The most the item rotates, either way, in degrees. */
  readonly rotationMax: number;
  /** The most the item shifts sideways, either way, in pixels (it shifts half as far up or down). */
  readonly offsetMax: number;
  /** Whether items may overlap. Only level 3 does. */
  readonly overlap: boolean;
}

/**
 * How far level 3 pulls an item up into the one before it, in pixels: always at least `PULL_UP_MIN` and at most
 * `PULL_UP_MAX`. The one place these are written; `place()` draws from the range, `maxReach()` bounds with the
 * top of it, and the tests read both, so changing one end cannot go unnoticed.
 */
export const PULL_UP_MIN = 4;
export const PULL_UP_MAX = 12;

export const LEVELS: Readonly<Record<MessLevel, LevelRules>> = {
  0: { scraps: 0, rotationMax: 0, offsetMax: 0, overlap: false },
  1: { scraps: 1, rotationMax: 1.2, offsetMax: 4, overlap: false },
  2: { scraps: 2, rotationMax: 2.4, offsetMax: 8, overlap: false },
  3: { scraps: 3, rotationMax: 4, offsetMax: 14, overlap: true },
};

/** The most scraps any level gives an item. The calculation always draws this many, whatever the level. */
const MOST_SCRAPS = 3;

/**
 * One scrap's place, as three unit numbers that every kind of scrap reads in its own way (the tape slides
 * along the top edge, the postmark sits in a corner). Kept kind-free so this module knows nothing about
 * materials.
 */
export interface ScrapPlacement {
  /** 0 up to (not including) 1: how far along the edge or corner range the scrap sits. */
  readonly along: number;
  /** 0 up to (not including) 1: how far in the other direction. */
  readonly across: number;
  /** -1 up to (not including) 1: the turn, as a share of the kind's own largest angle. */
  readonly turn: number;
}

export interface Placement {
  readonly level: MessLevel;
  /** The item's rotation, degrees. Never beyond the level's `rotationMax`. */
  readonly rotation: number;
  /** The item's shift to the right, pixels. */
  readonly offsetX: number;
  /** The item's shift downwards, pixels. Never beyond half the level's `offsetMax`. */
  readonly offsetY: number;
  /** Pixels the item is pulled up into the one before it. Zero unless the level allows overlap. */
  readonly pullUp: number;
  /** One place per scrap the level gives, in the order the caller's scraps are listed. */
  readonly scraps: readonly ScrapPlacement[];
}

/** The mobile journal drops one mess level but never goes below 1 (D-075), so the scrapbook stays. */
export function mobileLevel(desktopLevel: MessLevel): 1 | 2 | 3 {
  return Math.max(1, desktopLevel - 1) as 1 | 2 | 3;
}

/** 32-bit FNV-1a of the text, by code point, so any seed text hashes. */
function hash(text: string): number {
  let h = 2166136261;
  for (const char of text) {
    h ^= char.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A small seeded generator (mulberry32). Each call gives the next number from 0 up to (not including) 1. */
function generator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value: number, places: number) => {
  const factor = 10 ** places;
  // `+ 0` turns a rounded -0 into 0.
  return Math.round(value * factor) / factor + 0;
};

/**
 * The placement for one item at one level.
 *
 * The seed text and the context are joined with a length prefix, so ("ab", "c") and ("a", "bc") are different
 * inputs. The numbers are drawn in a fixed order that does not depend on the level: first the item's own
 * rotation, shift and pull, then three numbers for each of the three possible scraps. The level only scales
 * what was drawn, so changing a section's level never reshuffles the rest: the item at level 2 leans the same
 * way as at level 3, and the first scraps stay where they were.
 */
export function place(seed: string, context: string, level: MessLevel): Placement {
  // Own keys only: a plain `LEVELS[level]` would also answer to 'constructor' or '__proto__'.
  if (typeof level !== 'number' || !Object.hasOwn(LEVELS, level))
    throw new RangeError(`place(): mess level must be 0, 1, 2 or 3, not ${String(level)}`);
  const rules = LEVELS[level];

  const next = generator(hash(`${seed.length}:${seed}|${context}`));
  const rotation = next() * 2 - 1;
  const shiftX = next() * 2 - 1;
  const shiftY = next() * 2 - 1;
  const pull = next();
  const drawn = Array.from({ length: MOST_SCRAPS }, () => ({
    along: next(),
    across: next(),
    turn: next() * 2 - 1,
  }));

  return {
    level,
    rotation: round(rotation * rules.rotationMax, 2),
    offsetX: round(shiftX * rules.offsetMax, 1),
    offsetY: round((shiftY * rules.offsetMax) / 2, 1),
    pullUp: rules.overlap ? Math.round(PULL_UP_MIN + pull * (PULL_UP_MAX - PULL_UP_MIN)) : 0,
    scraps: drawn.slice(0, rules.scraps).map((scrap) => ({
      along: round(scrap.along, 3),
      across: round(scrap.across, 3),
      turn: round(scrap.turn, 3),
    })),
  };
}

/** The size of an item, in pixels, for `reach()`. */
export interface ItemSize {
  readonly width: number;
  readonly height: number;
}

/** How far a placed item's box reaches past the slot it was laid out in, in pixels, on each side. */
export interface Reach {
  readonly up: number;
  readonly down: number;
  readonly left: number;
  readonly right: number;
}

/**
 * What "overlap" means here, geometrically (design-system.md §6.1: the mess level says "whether items may
 * overlap").
 *
 * Items are laid out in slots with a gap between them. Placement then moves an item: it shifts by
 * (`offsetX`, `offsetY`), turns by `rotation` about its centre, and at level 3 is pulled up by `pullUp` into
 * the item before it. `reach()` is how far that moved box sticks out past its own slot, per side. For an item
 * `width` by `height` turned by an angle a, the turned box is `width*|cos a| + height*|sin a|` wide and
 * `height*|cos a| + width*|sin a|` tall, centred on the slot's centre, so it sticks out by half the
 * difference on each side; the shift adds to the side it moves towards and takes from the opposite side.
 *
 * Two neighbours overlap when the reaches that face each other add up to more than the gap between their
 * slots. The guarantee this module gives, and the tests prove over many seeds: at levels 0, 1 and 2 there is
 * no pull-up, and any item up to `REFERENCE_ITEM` reaches at most `MIN_GAP / 2` past its slot on every side,
 * so two such neighbours at least `MIN_GAP` apart never touch. Level 3 is the one that may (pull-up of 4 to 12
 * px, a shift of up to 14 px and a turn of up to 4 degrees), and does.
 *
 * A LARGER item turned the same angle reaches further: at level 2 a 1120 by 200 item reaches 27 px (the
 * Timeline and What's Next are level 2 on desktop), a 328 by 500 item 18 px. For any other size, ask
 * `minGap(size, level)`: the gap that item needs at that level, as a worst case worked out from the level's
 * limits and not from a sample of seeds. `maxReach()` is the same bound per side.
 */
export function reach(placement: Placement, size: ItemSize): Reach {
  const angle = (placement.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  const turnedX = (size.width * cos + size.height * sin - size.width) / 2;
  const turnedY = (size.height * cos + size.width * sin - size.height) / 2;
  const side = (turned: number, shift: number) => Math.max(0, turned + shift);
  return {
    up: side(turnedY, -placement.offsetY) + placement.pullUp,
    down: side(turnedY, placement.offsetY),
    left: side(turnedX, -placement.offsetX),
    right: side(turnedX, placement.offsetX),
  };
}

/**
 * The smallest gap, in pixels, between neighbouring slots that levels 0 to 2 are designed for (the `--s-6`
 * step), for items up to `REFERENCE_ITEM`. For a larger item use `minGap()`.
 */
export const MIN_GAP = 32;

/** The largest item, in pixels, that the no-overlap guarantee of levels 0 to 2 covers. */
export const REFERENCE_ITEM: ItemSize = { width: 360, height: 240 };

/**
 * The worst `reach()` any placement at this level can have for an item this size, per side, from the
 * level's limits alone (the biggest turn and the biggest shift, both at once, whatever the seed).
 *
 * The turned box grows with the angle up to the point where the item's diagonal lies along an axis
 * (`tan a = height / width` for the width, `tan a = width / height` for the height); a very flat item at a big
 * angle can pass it, so the biggest value is taken at the level's largest angle or at that point, whichever
 * comes first. The upward side includes the level's greatest pull-up (12 px at level 3, where overlap is
 * allowed on purpose).
 */
export function maxReach(size: ItemSize, level: MessLevel): Reach {
  const rules = LEVELS[level];
  const limit = (rules.rotationMax * Math.PI) / 180;
  const { width, height } = size;
  // The largest turned width and height over the angles from 0 to the limit.
  const peak = (own: number, other: number) => {
    const best = Math.min(limit, Math.atan2(other, own));
    return own * Math.cos(best) + other * Math.sin(best);
  };
  const turnedX = (peak(width, height) - width) / 2;
  const turnedY = (peak(height, width) - height) / 2;
  const side = Math.max(0, turnedX + rules.offsetMax);
  const down = Math.max(0, turnedY + rules.offsetMax / 2);
  return { up: down + (rules.overlap ? PULL_UP_MAX : 0), down, left: side, right: side };
}

/**
 * The gap, in whole pixels, to leave between two neighbouring items of this size at this level so that they
 * never touch, whatever their seeds: what one reaches towards the other, plus what the other does, side by
 * side or one above the other, whichever needs more. At level 3 the pull-up is deliberate overlap, and this
 * is the gap that would stop even that.
 */
export function minGap(size: ItemSize, level: MessLevel): number {
  const reached = maxReach(size, level);
  return Math.ceil(Math.max(reached.left + reached.right, reached.up + reached.down));
}
