import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  LEVELS,
  MIN_GAP,
  PULL_UP_MAX,
  PULL_UP_MIN,
  maxReach,
  minGap,
  REFERENCE_ITEM,
  mobileLevel,
  place,
  placementStyle,
  reach,
  type MessLevel,
  type Placement,
} from '@/design-system/placement/index.ts';

/**
 * The scrap placement calculation (D-075, D-083, design-system.md §6): pure, repeatable, and bounded by the
 * numbers in tokens.scss. The properties are tested over thousands of seeds, not one example.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const tokensText = readFileSync(
  path.join(repoRoot, 'src/design-system/tokens/tokens.scss'),
  'utf8',
);
const token = (name: string): string => {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(tokensText);
  if (!match) throw new Error(`${name} is not in tokens.scss`);
  return (match[1] ?? '').trim();
};

const LEVEL_NUMBERS: readonly MessLevel[] = [0, 1, 2, 3];
const SEEDS = Array.from({ length: 3000 }, (_, i) => `entry-${i}-sample`);
const CONTEXTS = ['home/exhibit', 'beyond-work/trip', 'timeline/row'];

describe('the level table matches the tokens (D-075)', () => {
  for (const level of LEVEL_NUMBERS) {
    it(`level ${level} has the token counts, angles, offsets and overlap`, () => {
      const rules = LEVELS[level];
      expect(String(rules.scraps)).toBe(token(`--mess-${level}-scraps`));
      expect(`${rules.rotationMax}deg`).toBe(token(`--mess-${level}-rotation-max`));
      expect(`${rules.offsetMax}px`).toBe(token(`--mess-${level}-offset-max`));
      expect(rules.overlap ? '1' : '0').toBe(token(`--mess-${level}-overlap`));
    });
  }

  it('mobileLevel of every section’s desktop level is that section’s mobile token', () => {
    const sections = ['home', 'workbench', 'timeline', 'whats-next', 'beyond-work'];
    for (const section of sections) {
      const desktop = Number(token(`--mess-${section}-desktop`)) as MessLevel;
      const mobile = Number(token(`--mess-${section}-mobile`));
      expect(mobileLevel(desktop), section).toBe(mobile);
    }
  });
});

describe('mobileLevel (D-075)', () => {
  it('drops one level and is never below 1', () => {
    expect(LEVEL_NUMBERS.map(mobileLevel)).toEqual([1, 1, 1, 2]);
    for (const level of LEVEL_NUMBERS) expect(mobileLevel(level)).toBeGreaterThanOrEqual(1);
  });
});

describe('place: the same inputs give the same placement (D-083)', () => {
  it('repeats exactly, for every level, over many seeds', () => {
    for (const seed of SEEDS.slice(0, 500)) {
      for (const level of LEVEL_NUMBERS) {
        expect(place(seed, 'home/exhibit', level)).toEqual(place(seed, 'home/exhibit', level));
      }
    }
  });

  it('may differ by context: the same entry sits differently somewhere else', () => {
    let differing = 0;
    for (const seed of SEEDS.slice(0, 500)) {
      const a = place(seed, 'home/exhibit', 2);
      const b = place(seed, 'timeline/row', 2);
      if (JSON.stringify(a) !== JSON.stringify(b)) differing += 1;
    }
    // Nearly every pair differs; a hash can in theory collide, but not often.
    expect(differing).toBeGreaterThan(490);
  });

  it('keeps seed and context apart (("ab", "c") is not ("a", "bc"))', () => {
    expect(place('ab', 'c', 3)).not.toEqual(place('a', 'bc', 3));
  });

  it('is not reshuffled by the level: lower levels lean the same way and keep the first scraps', () => {
    for (const seed of SEEDS.slice(0, 500)) {
      const high = place(seed, 'beyond-work/trip', 3);
      for (const level of [1, 2] as const) {
        const low = place(seed, 'beyond-work/trip', level);
        expect(low.rotation * high.rotation).toBeGreaterThanOrEqual(0);
        expect(low.scraps).toEqual(high.scraps.slice(0, low.scraps.length));
      }
    }
  });

  it('spreads across the whole allowed range instead of clustering', () => {
    const rotations = SEEDS.map((seed) => place(seed, 'home/exhibit', 3).rotation);
    expect(Math.min(...rotations)).toBeLessThan(-3.8);
    expect(Math.max(...rotations)).toBeGreaterThan(3.8);
    const mean = rotations.reduce((sum, value) => sum + value, 0) / rotations.length;
    expect(Math.abs(mean)).toBeLessThan(0.2);
  });

  it('rejects a level that is not 0 to 3, including names every object answers to', () => {
    for (const bad of [
      4,
      -1,
      1.5,
      Number.NaN,
      'constructor',
      '__proto__',
      'toString',
      'hasOwnProperty',
      '1',
      null,
      undefined,
    ]) {
      expect(() => place('a', 'b', bad as unknown as MessLevel), String(bad)).toThrow(RangeError);
    }
  });
});

describe('place: the level sets scrap count, rotation, shift and overlap (D-075)', () => {
  it('level 0 gives no scraps, no rotation, no shift and no pull', () => {
    for (const seed of SEEDS) {
      expect(place(seed, 'home/exhibit', 0)).toEqual({
        level: 0,
        rotation: 0,
        offsetX: 0,
        offsetY: 0,
        pullUp: 0,
        scraps: [],
      });
    }
  });

  it('gives exactly the level’s scrap count, within its rotation and shift limits', () => {
    // Plain comparisons collected into a list: tens of thousands of placements, one assertion.
    const problems: string[] = [];
    for (const seed of SEEDS) {
      for (const context of CONTEXTS) {
        for (const level of LEVEL_NUMBERS) {
          const rules = LEVELS[level];
          const p = place(seed, context, level);
          const where = `${seed} ${context} level ${level}`;
          if (p.scraps.length !== rules.scraps) problems.push(`${where}: scrap count`);
          if (Math.abs(p.rotation) > rules.rotationMax) problems.push(`${where}: rotation`);
          if (Math.abs(p.offsetX) > rules.offsetMax) problems.push(`${where}: offsetX`);
          if (Math.abs(p.offsetY) > rules.offsetMax / 2) problems.push(`${where}: offsetY`);
          for (const scrap of p.scraps) {
            if (scrap.along < 0 || scrap.along > 1) problems.push(`${where}: along`);
            if (scrap.across < 0 || scrap.across > 1) problems.push(`${where}: across`);
            if (Math.abs(scrap.turn) > 1) problems.push(`${where}: turn`);
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});

describe('place: levels 1 and 2 never overlap (design-system.md §6.1)', () => {
  // The definition is written on reach() in place.ts: an item overlaps a neighbour when the distance its moved
  // box reaches past its slot, plus the neighbour's, is more than the gap between the slots.
  it('never pull an item up into the one before it', () => {
    let pulled = 0;
    for (const seed of SEEDS) {
      for (const context of CONTEXTS) {
        for (const level of [0, 1, 2] as const) {
          if (place(seed, context, level).pullUp !== 0) pulled += 1;
        }
      }
    }
    expect(pulled).toBe(0);
  });

  it('keep an item up to the reference size within half the minimum gap on every side, so neighbours never touch', () => {
    let widest = 0;
    for (const seed of SEEDS) {
      for (const context of CONTEXTS) {
        for (const level of [1, 2] as const) {
          const r = reach(place(seed, context, level), REFERENCE_ITEM);
          widest = Math.max(widest, r.up, r.down, r.left, r.right);
        }
      }
    }
    // Two neighbours facing each other, each at its worst, still fit in the gap.
    expect(widest).toBeLessThanOrEqual(MIN_GAP / 2);
    // The bound is real, not vacuous: the worst case comes within a few pixels of it.
    expect(widest).toBeGreaterThan(MIN_GAP / 2 - 5);
  });

  it('the pull-up range is the preview sheet\u2019s own: 4 to 12 px (`4 + r() * 8` in design-system-preview.html)', () => {
    // Literals on purpose. The constants are the one place the range is written in the code, and the sheet
    // sets it; so changing either end is a design change that has to fail here and be decided, not slip by.
    expect(PULL_UP_MIN).toBe(4);
    expect(PULL_UP_MAX).toBe(12);
  });

  it('level 3 does overlap: it pulls up PULL_UP_MIN to PULL_UP_MAX px (4 to 12) and reaches past half the gap', () => {
    let beyond = 0;
    let pullOutOfRange = 0;
    for (const seed of SEEDS) {
      const placement = place(seed, 'beyond-work/trip', 3);
      if (placement.pullUp < PULL_UP_MIN || placement.pullUp > PULL_UP_MAX) pullOutOfRange += 1;
      const r = reach(placement, REFERENCE_ITEM);
      if (Math.max(r.up, r.down, r.left, r.right) > MIN_GAP / 2) beyond += 1;
    }
    expect(pullOutOfRange).toBe(0);
    // Not every level-3 item overlaps (some happen to land gently), but a large share does.
    expect(beyond).toBeGreaterThan(SEEDS.length / 4);
  });
});

describe('reach (what overlap means)', () => {
  const base = { level: 2, rotation: 0, offsetX: 0, offsetY: 0, pullUp: 0, scraps: [] } as const;

  it('is zero for an item that is not moved or turned', () => {
    expect(reach(base, REFERENCE_ITEM)).toEqual({ up: 0, down: 0, left: 0, right: 0 });
  });

  it('adds a shift to the side it moves towards and takes it from the opposite side', () => {
    expect(reach({ ...base, offsetX: 6, offsetY: -3 }, REFERENCE_ITEM)).toEqual({
      up: 3,
      down: 0,
      left: 0,
      right: 6,
    });
  });

  it('counts the pull-up on the top side', () => {
    expect(reach({ ...base, pullUp: 9 }, REFERENCE_ITEM).up).toBe(9);
  });

  it('grows with the turn and with the item’s width', () => {
    const turned = { ...base, rotation: 2 };
    const small = reach(turned, { width: 200, height: 100 });
    const wide = reach(turned, { width: 1000, height: 100 });
    expect(wide.up).toBeGreaterThan(small.up);
    expect(small.up).toBeCloseTo(
      (100 * Math.cos(Math.PI / 90) + 200 * Math.sin(Math.PI / 90) - 100) / 2,
      6,
    );
  });
});

describe('place is pure (D-083: nothing stored, nothing random)', () => {
  const source = readFileSync(path.join(repoRoot, 'src/design-system/placement/place.ts'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');

  it('uses no clock, no random numbers, no viewport and no DOM', () => {
    for (const forbidden of [
      /\bDate\b/,
      /Math\.random/,
      /\bwindow\b/,
      /\bdocument\b/,
      /\bnavigator\b/,
      /\binnerWidth\b/,
      /\bmatchMedia\b/,
      /\blocalStorage\b|\bsessionStorage\b/,
      /\bperformance\b/,
      /\bcrypto\b/,
    ]) {
      expect(source).not.toMatch(forbidden);
    }
  });

  it('does not change what it is given or keep anything between calls', () => {
    const before = place('entry-x', 'home/exhibit', 3);
    place('entry-y', 'home/exhibit', 1);
    expect(place('entry-x', 'home/exhibit', 3)).toEqual(before);
  });
});

describe('placementStyle', () => {
  it('writes both layouts as custom properties with units, the same text every time', () => {
    const desktop = place('entry-x', 'home/exhibit', 3);
    const mobile = place('entry-x', 'home/exhibit', mobileLevel(3));
    const style = placementStyle(desktop, mobile) as Record<string, string>;
    expect(Object.keys(style).sort()).toEqual(
      ['d', 'm']
        .flatMap((s) => ['rotation', 'x', 'y', 'pull'].map((n) => `--place-${n}-${s}`))
        .sort(),
    );
    expect(style['--place-rotation-d']).toBe(`${desktop.rotation}deg`);
    expect(style['--place-x-m']).toBe(`${mobile.offsetX}px`);
    expect(style['--place-pull-d']).toBe(`${desktop.pullUp}px`);
    expect(placementStyle(desktop, mobile)).toEqual(style);
  });
});

describe('maxReach and minGap: the worst case from the level limits, not from a sample', () => {
  const SIZES = [
    { width: 360, height: 240 },
    { width: 1120, height: 200 },
    { width: 328, height: 500 },
    { width: 720, height: 240 },
    { width: 100, height: 100 },
    { width: 1120, height: 40 },
    { width: 40, height: 600 },
  ];
  const SOME_SEEDS = SEEDS.slice(0, 1500);

  it('is never exceeded by a placement, on any side, for any size and level (many seeds)', () => {
    let exceeded = 0;
    for (const size of SIZES) {
      for (const level of LEVEL_NUMBERS) {
        const bound = maxReach(size, level);
        for (const seed of SOME_SEEDS) {
          for (const context of CONTEXTS) {
            const r = reach(place(seed, context, level), size);
            if (
              r.up > bound.up + 1e-9 ||
              r.down > bound.down + 1e-9 ||
              r.left > bound.left + 1e-9 ||
              r.right > bound.right + 1e-9
            )
              exceeded += 1;
          }
        }
      }
    }
    expect(exceeded).toBe(0);
  });

  it('is reached by the worst placement the level allows (so it is a bound, not a guess)', () => {
    for (const size of SIZES) {
      for (const level of [1, 2, 3] as const) {
        const rules = LEVELS[level];
        const bound = maxReach(size, level);
        // The turned box is widest at the level's largest angle, or sooner for a very flat item (where its
        // diagonal lines up with an axis), so each axis is tried at its own worst angle.
        const degrees = (radians: number) => (radians * 180) / Math.PI;
        const worstAt = (rotation: number): Placement => ({
          level,
          rotation,
          offsetX: rules.offsetMax,
          offsetY: rules.offsetMax / 2,
          pullUp: rules.overlap ? PULL_UP_MAX : 0,
          scraps: [],
        });
        const flat = Math.min(rules.rotationMax, degrees(Math.atan2(size.height, size.width)));
        const tall = Math.min(rules.rotationMax, degrees(Math.atan2(size.width, size.height)));
        // The worst shift is towards one side, so that side meets the bound; the opposite side is smaller.
        expect(reach(worstAt(flat), size).right).toBeCloseTo(bound.right, 6);
        expect(reach(worstAt(tall), size).down).toBeCloseTo(bound.down, 6);
        // Shifted the other way, the upward side meets its bound too (it adds the pull-up).
        const upward = { ...worstAt(tall), offsetY: -rules.offsetMax / 2 };
        expect(reach(upward, size).up).toBeCloseTo(bound.up, 6);
      }
    }
  });

  it('gives the figures QA measured: level 2, 1120 by 200 needs 27.4 px; 328 by 500 needs 18.3 px', () => {
    const wide = maxReach({ width: 1120, height: 200 }, 2);
    expect(wide.up).toBeGreaterThan(27);
    expect(wide.up).toBeLessThan(28);
    const tall = maxReach({ width: 328, height: 500 }, 2);
    expect(tall.left).toBeGreaterThan(18);
    expect(tall.left).toBeLessThan(18.5);
  });

  it('says the reference item needs no more than MIN_GAP at levels 0 to 2, and more at level 3', () => {
    for (const level of [0, 1, 2] as const)
      expect(minGap(REFERENCE_ITEM, level)).toBeLessThanOrEqual(MIN_GAP);
    expect(minGap(REFERENCE_ITEM, 3)).toBeGreaterThan(MIN_GAP);
  });

  it('asks for a bigger gap for a bigger item, and none at level 0', () => {
    expect(minGap({ width: 1120, height: 200 }, 2)).toBe(55);
    expect(minGap({ width: 1120, height: 200 }, 2)).toBeGreaterThan(minGap(REFERENCE_ITEM, 2));
    expect(minGap({ width: 1120, height: 200 }, 0)).toBe(0);
  });

  it('a gap of minGap keeps neighbours apart for every seed at levels 1 and 2 (facing sides never meet)', () => {
    let touching = 0;
    for (const size of SIZES) {
      for (const level of [1, 2] as const) {
        const gap = minGap(size, level);
        for (const seed of SOME_SEEDS) {
          // Two items one above the other: the upper one's `down` plus the lower one's `up` fit in the gap.
          const upper = reach(place(seed, 'timeline/row', level), size);
          const lower = reach(place(`${seed}-next`, 'timeline/row', level), size);
          if (upper.down + lower.up > gap) touching += 1;
          // Side by side: the left one's `right` plus the right one's `left`.
          if (upper.right + lower.left > gap) touching += 1;
        }
      }
    }
    expect(touching).toBe(0);
  });
});
