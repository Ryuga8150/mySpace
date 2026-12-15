import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The contrast check (D-071, design-system.md §3.2 and §3.3, NFR-A11Y-01).
 *
 * Every foreground and background pair the design system uses is listed below, as the §3.3 table lists them.
 * The colours are read from `src/design-system/tokens/tokens.scss` (the roles, followed back to their raw
 * values), so a change to a token that breaks a pair fails here. For each pair:
 *   - an allowed pair must meet its threshold (4.5:1 for text, 3:1 for a boundary or focus outline);
 *   - a pair the table marks "not allowed" must FAIL its threshold, so the rule that forbids it stays true;
 *   - the ratio must match the one the table prints (to its one decimal place), so the table and the tokens
 *     cannot drift apart.
 * The formula is the WCAG 2.x one: relative luminance, then (lighter + 0.05) / (darker + 0.05).
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const TOKENS_FILE = 'src/design-system/tokens/tokens.scss';

// ---------- Reading the tokens ----------

/** Every `--name: value;` in the file (comments removed), by name. Hex colours are lower-cased. */
function parseTokens(scss: string): Map<string, string> {
  const withoutComments = scss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const tokens = new Map<string, string>();
  for (const match of withoutComments.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    tokens.set(match[1] ?? '', (match[2] ?? '').trim().toLowerCase());
  }
  return tokens;
}

const tokens = parseTokens(readFileSync(path.join(repoRoot, TOKENS_FILE), 'utf8'));

/** A token's value, with `var(--other)` followed until a raw value is reached. */
function resolveToken(name: string, seen: readonly string[] = []): string {
  if (seen.includes(name)) throw new Error(`token cycle: ${[...seen, name].join(' -> ')}`);
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`${name} is not defined in ${TOKENS_FILE}`);
  const reference = /^var\((--[a-z0-9-]+)\)$/.exec(value);
  return reference ? resolveToken(reference[1] ?? '', [...seen, name]) : value;
}

type Rgb = readonly [number, number, number];

function hexToRgb(hex: string): Rgb {
  const match = /^#([0-9a-f]{6})$/.exec(hex);
  if (!match) throw new Error(`not a 6-digit hex colour: ${hex}`);
  const n = Number.parseInt(match[1] ?? '', 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const rgbToHex = (rgb: Rgb) => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;

/** A role's colour as RGB. */
const role = (name: string): Rgb => hexToRgb(resolveToken(`--${name}`));

/** `top` painted over `bottom` at `alpha` (0 to 1), the way the browser mixes in sRGB, rounded to a byte. */
const over = (top: Rgb, alpha: number, bottom: Rgb): Rgb =>
  top.map((c, i) => Math.round(c * alpha + (bottom[i] ?? 0) * (1 - alpha))) as unknown as Rgb;

// ---------- The WCAG 2.x formula ----------

function luminance([r, g, b]: Rgb): number {
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// ---------- The pairs (design-system.md §3.3) ----------

const TEXT = 4.5; // text, and a status label's border (it uses the text colour)
const BOUNDARY = 3; // interactive boundaries and focus outlines (D-071)

interface Pair {
  readonly name: string;
  readonly fg: Rgb;
  readonly bg: Rgb;
  /** The hex values the table prints, which the tokens must still produce. */
  readonly docFg: string;
  readonly docBg: string;
  /** The ratio the table prints. */
  readonly docRatio: number;
  readonly needs: number;
  /** False for the rows the table marks "not allowed". */
  readonly allowed: boolean;
}

const pair = (
  name: string,
  fg: Rgb,
  bg: Rgb,
  docFg: string,
  docBg: string,
  docRatio: number,
  needs: number,
  allowed = true,
): Pair => ({ name, fg, bg, docFg, docBg, docRatio, needs, allowed });

const TABS = [
  ['Home', 'tab-home', '#e9c46a', '#edd59b', 9.3, 10.8, 3.2, 4.1],
  ['Workbench', 'tab-workbench', '#d9a38a', '#e4c1ae', 7.1, 9.3, 2.7, 3.1],
  ['Beyond Work', 'tab-beyond-work', '#9dbbd0', '#c0d0d8', 7.7, 9.8, 2.9, 3.4],
  ['Timeline', 'tab-timeline', '#b5cda9', '#cedbc1', 9.1, 10.7, 3.2, 4.0],
  ["What's Next", 'tab-whats-next', '#cdbfe6', '#ddd2e5', 9.0, 10.6, 3.2, 3.9],
] as const;

const SURFACES = [
  ['paper', '#f4efe4'],
  ['card', '#fbf8f1'],
  ['receipt', '#faf7f0'],
] as const;

function buildPairs(): Pair[] {
  const ink = role('ink');
  const paper = role('paper');
  const pairs: Pair[] = [];

  // Text roles on the three light surfaces.
  const textRows: [string, string, string, readonly [number, number, number]][] = [
    ['ink', 'ink', '#26241f', [13.5, 14.6, 14.5]],
    ['ink-muted', 'ink-muted', '#6b655a', [5.0, 5.4, 5.4]],
    ['red-pen', 'red-pen', '#b8362b', [5.1, 5.5, 5.5]],
    ['postmark blue', 'postmark', '#3e5c8a', [5.9, 6.4, 6.3]],
    ['status green', 'status-shipped', '#2b7549', [4.9, 5.3, 5.2]],
  ];
  for (const [label, token, hex, ratios] of textRows) {
    SURFACES.forEach(([surface, surfaceHex], i) => {
      pairs.push(
        pair(
          `${label} text on ${surface}`,
          role(token),
          role(surface),
          hex,
          surfaceHex,
          ratios[i] ?? 0,
          TEXT,
        ),
      );
    });
  }

  pairs.push(
    pair('ink on highlighter', ink, role('highlighter'), '#26241f', '#f6df6e', 11.6, TEXT),
  );

  // Tab labels: active, inactive (prototype, not allowed, D-084), inactive (D-084).
  for (const [section, token, tabHex, fadedHex, active, faded, prototype] of TABS) {
    const tab = role(token);
    const fadedTab = over(tab, 0.6, paper);
    expect(rgbToHex(fadedTab), `${section} faded tab colour`).toBe(fadedHex);
    pairs.push(pair(`tab label on ${section} (active)`, ink, tab, '#26241f', tabHex, active, TEXT));
    // The prototype faded the whole tab, label included, to 60% (D-084: that treatment must not ship).
    pairs.push(
      pair(
        `tab label on ${section} (inactive, prototype, not allowed)`,
        over(ink, 0.6, paper),
        fadedTab,
        '#78756e',
        fadedHex,
        prototype,
        TEXT,
        false,
      ),
    );
    pairs.push(
      pair(
        `tab label on ${section} (inactive, D-084: only the background fades)`,
        ink,
        fadedTab,
        '#26241f',
        fadedHex,
        faded,
        TEXT,
      ),
    );
  }

  // Dark and graveyard surfaces.
  pairs.push(
    pair(
      'muted label on film',
      role('on-film-muted'),
      role('surface-film'),
      '#a39c8e',
      '#141312',
      6.8,
      TEXT,
    ),
    pair(
      'light text on film',
      role('on-film'),
      role('surface-film'),
      '#eee7d8',
      '#141312',
      15.1,
      TEXT,
    ),
    pair(
      'label on dark drawer',
      role('on-drawer'),
      role('surface-drawer'),
      '#c9b89c',
      '#3a2e22',
      6.8,
      TEXT,
    ),
    pair(
      'text on graveyard card',
      role('on-graveyard'),
      role('surface-graveyard'),
      '#4a453c',
      '#d9d2c3',
      6.3,
      TEXT,
    ),
    pair(
      'epitaph on graveyard card',
      role('epitaph'),
      role('surface-graveyard'),
      '#7a2a20',
      '#d9d2c3',
      6.4,
      TEXT,
    ),
  );

  // Red-pen asides (at least 20 px) and chips.
  pairs.push(
    pair('red-pen aside on paper', role('red-pen'), role('paper'), '#b8362b', '#f4efe4', 5.1, TEXT),
    pair('red-pen aside on card', role('red-pen'), role('card'), '#b8362b', '#fbf8f1', 5.5, TEXT),
    pair(
      'red text on highlighter (not allowed, D-071)',
      role('red-pen'),
      role('highlighter'),
      '#b8362b',
      '#f6df6e',
      4.4,
      TEXT,
      false,
    ),
    pair('chip text and border on card', ink, role('card'), '#26241f', '#fbf8f1', 14.6, TEXT),
    pair(
      'chip hover text and border on card',
      role('red-pen'),
      role('card'),
      '#b8362b',
      '#fbf8f1',
      5.5,
      TEXT,
    ),
  );

  // Boundaries and focus outlines.
  const control = role('control-border');
  const focus = role('focus');
  pairs.push(
    pair('control-border vs paper', control, role('paper'), '#8c8371', '#f4efe4', 3.3, BOUNDARY),
    pair('control-border vs card', control, role('card'), '#8c8371', '#fbf8f1', 3.5, BOUNDARY),
    pair('focus vs paper', focus, role('paper'), '#3e5c8a', '#f4efe4', 5.9, BOUNDARY),
    pair('focus vs card', focus, role('card'), '#3e5c8a', '#fbf8f1', 6.4, BOUNDARY),
    pair('focus vs receipt', focus, role('receipt'), '#3e5c8a', '#faf7f0', 6.3, BOUNDARY),
    pair('focus vs highlighter', focus, role('highlighter'), '#3e5c8a', '#f6df6e', 5.1, BOUNDARY),
  );
  for (const [section, token, tabHex, , , , , ratio] of TABS) {
    pairs.push(
      pair(`focus vs ${section} tab`, focus, role(token), '#3e5c8a', tabHex, ratio, BOUNDARY),
    );
  }
  pairs.push(
    pair(
      'focus vs graveyard card',
      focus,
      role('surface-graveyard'),
      '#3e5c8a',
      '#d9d2c3',
      4.5,
      BOUNDARY,
    ),
    pair(
      'focus vs film (not allowed, D-071)',
      focus,
      role('surface-film'),
      '#3e5c8a',
      '#141312',
      2.7,
      BOUNDARY,
      false,
    ),
    pair(
      'focus-on-dark vs film',
      role('focus-on-dark'),
      role('surface-film'),
      '#f4efe4',
      '#141312',
      16.2,
      BOUNDARY,
    ),
    pair(
      'focus vs drawer (not allowed, D-071)',
      focus,
      role('surface-drawer'),
      '#3e5c8a',
      '#3a2e22',
      1.9,
      BOUNDARY,
      false,
    ),
    pair(
      'focus-on-dark vs drawer',
      role('focus-on-dark'),
      role('surface-drawer'),
      '#f4efe4',
      '#3a2e22',
      11.5,
      BOUNDARY,
    ),
  );
  return pairs;
}

const pairs = buildPairs();

describe('the contrast table (design-system.md §3.3), computed from tokens.scss', () => {
  it('covers every row of the table', () => {
    // 15 text + highlighter 1 + 15 tab rows + 5 dark/graveyard + 5 aside/chip + 2 control + 4 focus (light)
    // + 5 focus (tabs) + 1 graveyard + 4 focus (dark surfaces) = 57 rows.
    expect(pairs).toHaveLength(57);
  });

  describe.each(pairs.filter((p) => p.allowed))('allowed: $name', (p) => {
    it(`meets ${p.needs}:1`, () => {
      expect(contrast(p.fg, p.bg)).toBeGreaterThanOrEqual(p.needs);
    });
    it('uses the colours the table prints', () => {
      expect(rgbToHex(p.fg)).toBe(p.docFg);
      expect(rgbToHex(p.bg)).toBe(p.docBg);
    });
    it('has the ratio the table prints', () => {
      expect(Math.abs(contrast(p.fg, p.bg) - p.docRatio)).toBeLessThan(0.06);
    });
  });

  describe.each(pairs.filter((p) => !p.allowed))('not allowed: $name', (p) => {
    it(`fails ${p.needs}:1, so the rule that forbids it holds`, () => {
      expect(contrast(p.fg, p.bg)).toBeLessThan(p.needs);
    });
    it('uses the colours the table prints', () => {
      expect(rgbToHex(p.fg)).toBe(p.docFg);
      expect(rgbToHex(p.bg)).toBe(p.docBg);
    });
    it('has the ratio the table prints', () => {
      expect(Math.abs(contrast(p.fg, p.bg) - p.docRatio)).toBeLessThan(0.06);
    });
  });
});

describe('the day colour roles (design-system.md §3.1)', () => {
  it.each([
    ['paper', '#f4efe4'],
    ['card', '#fbf8f1'],
    ['receipt', '#faf7f0'],
    ['ink', '#26241f'],
    ['ink-muted', '#6b655a'],
    ['red-pen', '#b8362b'],
    ['postmark', '#3e5c8a'],
    ['status-shipped', '#2b7549'],
    ['highlighter', '#f6df6e'],
    ['edge', '#d9d0be'],
    ['grid', '#e7e0d1'],
    ['control-border', '#8c8371'],
    ['focus', '#3e5c8a'],
    ['focus-on-dark', '#f4efe4'],
    ['tab-home', '#e9c46a'],
    ['tab-workbench', '#d9a38a'],
    ['tab-beyond-work', '#9dbbd0'],
    ['tab-timeline', '#b5cda9'],
    ['tab-whats-next', '#cdbfe6'],
    ['surface-film', '#141312'],
    ['surface-drawer', '#3a2e22'],
    ['surface-graveyard', '#d9d2c3'],
  ])('--%s is %s', (name, hex) => {
    expect(resolveToken(`--${name}`)).toBe(hex);
  });

  it('--tape is the translucent tape yellow', () => {
    expect(resolveToken('--tape')).toBe('rgba(232, 196, 104, 0.6)');
  });

  it('every role is a reference to a raw value, never a raw colour of its own (D-070)', () => {
    for (const name of [
      'paper',
      'card',
      'receipt',
      'ink',
      'ink-muted',
      'red-pen',
      'postmark',
      'status-shipped',
      'highlighter',
      'edge',
      'grid',
      'control-border',
      'focus',
      'focus-on-dark',
      'tab-home',
      'tab-workbench',
      'tab-beyond-work',
      'tab-timeline',
      'tab-whats-next',
      'surface-film',
      'surface-drawer',
      'surface-graveyard',
      'on-film',
      'on-film-muted',
      'on-drawer',
      'on-graveyard',
      'epitaph',
    ]) {
      expect(tokens.get(`--${name}`), `--${name}`).toMatch(/^var\(--[a-z0-9-]+\)$/);
    }
  });
});

describe('the scales (design-system.md §4, §5, §10, §6.1)', () => {
  const valuesOf = (prefix: string) =>
    [...tokens.entries()].filter(([name]) => name.startsWith(prefix)).map(([, value]) => value);

  it('type: 12 · 14 · 16 · 20 · 24 · 34 · 48 px', () => {
    expect(valuesOf('--t-')).toEqual(['12px', '14px', '16px', '20px', '24px', '34px', '48px']);
  });

  it('spacing: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 px (D-073)', () => {
    expect(valuesOf('--s-')).toEqual([
      '4px',
      '8px',
      '12px',
      '16px',
      '24px',
      '32px',
      '48px',
      '64px',
      '96px',
    ]);
  });

  it('keeps the content width, the motion tokens and the mess levels', () => {
    expect(tokens.get('--max-content')).toBe('1120px');
    expect([
      tokens.get('--fast'),
      tokens.get('--base'),
      tokens.get('--slow'),
      tokens.get('--draw'),
    ]).toEqual(['150ms', '250ms', '700ms', '900ms']);
    expect(tokens.get('--ease')).toMatch(/^cubic-bezier\(/);
    // Tidy mode (level 0) has no scraps, no rotation and no overlap; the levels only grow from there.
    expect([0, 1, 2, 3].map((n) => tokens.get(`--mess-${n}-scraps`))).toEqual(['0', '1', '2', '3']);
    expect(tokens.get('--mess-0-rotation-max')).toBe('0deg');
    expect(tokens.get('--mess-0-overlap')).toBe('0');
  });

  it('assigns each section its level, and mobile drops one but never below 1 (D-075)', () => {
    for (const section of ['home', 'workbench', 'timeline', 'whats-next', 'beyond-work']) {
      const desktop = Number(tokens.get(`--mess-${section}-desktop`));
      const mobile = Number(tokens.get(`--mess-${section}-mobile`));
      expect(mobile, section).toBe(Math.max(1, desktop - 1));
    }
  });
});

describe('the mess levels match the preview sheet (D-075)', () => {
  // The preview sheet is the visual reference (D-081, and it wins on visual questions). Its LEVEL table is
  // the source of the numbers in tokens.scss, so a change to either one fails here.
  const preview = readFileSync(
    path.join(repoRoot, 'docs/design/reference/design-system-preview.html'),
    'utf8',
  );
  const table = /const LEVEL=\{([^;]+)\};/.exec(preview)?.[1] ?? '';
  const levels = [
    ...table.matchAll(/(\d):\{count:(\d+),rot:([\d.]+),off:(\d+),overlap:(true|false)\}/g),
  ];

  it('finds levels 1, 2 and 3 in the preview sheet', () => {
    expect(levels.map((match) => match[1])).toEqual(['1', '2', '3']);
  });

  it.each([1, 2, 3])(
    "level %i: scraps, rotation, offset and overlap are the preview sheet's",
    (n) => {
      const row = levels.find((match) => Number(match[1]) === n);
      expect(row, `level ${n} in the preview`).toBeDefined();
      expect(tokens.get(`--mess-${n}-scraps`)).toBe(row?.[2]);
      expect(tokens.get(`--mess-${n}-rotation-max`)).toBe(`${row?.[3]}deg`);
      expect(tokens.get(`--mess-${n}-offset-max`)).toBe(`${row?.[4]}px`);
      expect(tokens.get(`--mess-${n}-overlap`)).toBe(row?.[5] === 'true' ? '1' : '0');
    },
  );

  it('level 0 (tidy mode) has nothing: no scraps, no rotation, no offset, no overlap (D-078)', () => {
    expect(tokens.get('--mess-0-scraps')).toBe('0');
    expect(tokens.get('--mess-0-rotation-max')).toBe('0deg');
    expect(tokens.get('--mess-0-offset-max')).toBe('0px');
    expect(tokens.get('--mess-0-overlap')).toBe('0');
  });
});
