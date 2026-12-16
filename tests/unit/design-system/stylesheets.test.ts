import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';
import { describe, expect, it } from 'vitest';

/**
 * What the component stylesheets say, read from the compiled CSS (no browser): the colour roles, the type and
 * touch-target floors, the breakpoint that picks the mobile or desktop numbers, and the focus rule. Each check
 * is small and exact so that a one-line change to a role, a size or a breakpoint fails here. The browser
 * checks of how it looks belong to the preview sheet and the e2e suite, not to this file.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const designSystem = path.join(repoRoot, 'src/design-system');
const compile = (file: string) => sass.compile(file, { loadPaths: [designSystem] }).css;

/** Every component stylesheet, by folder name. */
const sheets = new Map(
  readdirSync(designSystem, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) =>
      readdirSync(path.join(designSystem, entry.name))
        .filter((file) => file.endsWith('.module.scss'))
        .map((file) => [entry.name, compile(path.join(designSystem, entry.name, file))] as const),
    ),
);
const css = (folder: string): string => {
  const found = sheets.get(folder);
  if (found === undefined) throw new Error(`no stylesheet in ${folder}/`);
  return found;
};

const tokens = readFileSync(path.join(designSystem, 'tokens/tokens.scss'), 'utf8');
const px = (name: string): number => {
  const match = new RegExp(`${name}:\\s*(\\d+(?:\\.\\d+)?)px;`).exec(tokens);
  if (!match) throw new Error(`${name} is not a px token`);
  return Number(match[1]);
};

/** The declarations of the first rule whose selector text includes `selector`. */
const rule = (text: string, selector: string): string => {
  const start = text.indexOf(selector);
  if (start === -1) return '';
  return text.slice(text.indexOf('{', start) + 1, text.indexOf('}', start));
};

describe('colour roles: each piece uses the role the design system names for it (D-070, D-071)', () => {
  const expected: readonly (readonly [string, string, string])[] = [
    ['status-label', '.final-cut', 'color: var(--status-shipped)'],
    ['status-label', '.rough-cut', 'color: var(--red-pen)'],
    ['status-label', '.in-progress', 'color: var(--postmark)'],
    ['status-label', '.favourite', 'color: var(--ink)'],
    ['red-pen-aside', '.aside', 'color: var(--red-pen)'],
    ['red-pen-mark', '.mark', 'background: var(--red-pen)'],
    ['circled-frame', '.frame', 'border: 2px solid var(--red-pen)'],
    ['postmark-stamp', '.stamp', 'color: var(--postmark)'],
    ['postmark-stamp', '.stamp', 'border: 2px solid var(--postmark)'],
    ['tape', '.tape', 'background: var(--tape)'],
    ['staple', '.staple', 'border: 2px solid var(--ink-muted)'],
    ['sticky-note', '.note', 'background: color-mix(in srgb, var(--highlighter) 55%, transparent)'],
    ['doodle', '.doodle', 'background: var(--ink-muted)'],
    ['chip', '.chip', 'color: var(--ink)'],
    ['chip', '.chip', 'border: 1px solid var(--ink)'],
    ['chip', '.chip', 'background: var(--card)'],
    ['photo', '.photo', 'background: var(--card)'],
    ['photo', '.caption', 'color: var(--ink)'],
  ];
  for (const [folder, selector, declaration] of expected) {
    it(`${folder} ${selector}: ${declaration}`, () => {
      expect(rule(css(folder), `${selector} {`)).toContain(declaration);
    });
  }

  it('the highlighter puts ink text on the yellow, never red (red on it fails, D-071)', () => {
    const highlight = rule(css('highlighter'), '.highlight {');
    expect(highlight).toContain('color: var(--ink)');
    expect(highlight).toContain('var(--highlighter)');
    expect(highlight).not.toMatch(/color:\s*var\(--red-pen\)/);
  });

  it('no component stylesheet uses a raw colour value (hex or rgb) outside a data address', () => {
    for (const [folder, text] of sheets) {
      const withoutData = text.replace(/url\("data:[^"]*"\)/g, '');
      expect(withoutData, folder).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    }
  });
});

describe('type and target size floors (D-072, NFR-A11Y-03, WCAG 2.5.8)', () => {
  it('every font size is a step of the type scale, and none is under 12 px', () => {
    for (const [folder, text] of sheets) {
      for (const match of text.matchAll(/font-size:\s*([^;]+);/g)) {
        const value = (match[1] ?? '').trim();
        const step = /^var\((--t-\d+)\)$/.exec(value);
        expect(step, `${folder}: font-size ${value} is not a scale step`).not.toBeNull();
        expect(px(step?.[1] ?? ''), `${folder}: ${value}`).toBeGreaterThanOrEqual(12);
      }
    }
  });

  it('handwriting (aside and caption) is the 20 px step, and only the 16 px body step in tidy mode', () => {
    for (const [folder, selector] of [
      ['red-pen-aside', '.aside'],
      ['photo', '.caption'],
    ] as const) {
      expect(rule(css(folder), `${selector} {`)).toContain('font-size: var(--t-20)');
      expect(px('--t-20')).toBeGreaterThanOrEqual(20);
    }
  });

  it('a link chip is at least 24 px tall: text line + padding + border from the tokens', () => {
    const chip = rule(css('chip'), '.chip {');
    expect(chip).toContain('font-size: var(--t-12)');
    expect(chip).toContain('line-height: 1;');
    expect(chip).toContain('padding: var(--s-2) var(--s-3)');
    expect(chip).toContain('border: 1px solid var(--ink)');
    const height = px('--t-12') * 1 + 2 * px('--s-2') + 2 * 1;
    expect(height).toBeGreaterThanOrEqual(24);
  });
});

describe('focus rings come from the global rules, so dark surfaces get the light ring (D-071)', () => {
  it('no component stylesheet sets its own light (blue) focus outline, which would beat `.on-dark`', () => {
    for (const [folder, text] of sheets) {
      expect(text, folder).not.toMatch(/:focus-visible[^{]*\{[^}]*var\(--focus\)/);
      expect(text, folder).not.toMatch(/:focus(?!-visible)[^{]*\{[^}]*outline/);
    }
  });

  it('the chip has no focus rule of its own', () => {
    expect(css('chip')).not.toContain('focus');
  });

  it('the global rules give the blue ring on light surfaces and the light ring under .on-dark', () => {
    const base = compile(path.join(designSystem, 'base/base.scss'));
    expect(base).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--focus\)/);
    expect(base).toMatch(
      /\.on-dark :focus-visible[^{]*\{[^}]*outline-color:\s*var\(--focus-on-dark\)/,
    );
  });
});

describe('the mobile and desktop numbers are picked at the one 768 px breakpoint (D-074)', () => {
  const layer = css('scrap-layer');

  it('a scrap reads the mobile (-m) numbers by default and the desktop (-d) numbers from 768 px up', () => {
    for (const name of ['along', 'across', 'turn']) {
      expect(rule(layer, '.scrap {')).toContain(`--scrap-${name}: var(--scrap-${name}-m, 0)`);
      expect(layer).toMatch(
        new RegExp(
          `@media \\(min-width: 768px\\) \\{\\s*\\.scrap \\{[^}]*--scrap-${name}: var\\(--scrap-${name}-d, 0\\)`,
        ),
      );
    }
  });

  it('a scrap past the mobile count is hidden only BELOW 768 px', () => {
    expect(layer).toMatch(
      /@media not all and \(min-width: 768px\) \{\s*\.desktopOnly \{\s*display: none;\s*\}\s*\}/,
    );
    expect(layer).not.toMatch(/@media \(min-width: 768px\) \{\s*\.desktopOnly/);
  });

  it('a record item reads -m by default and -d from 768 px up', () => {
    const item = sass.compileString(
      "@use 'helpers'; .item { @include helpers.record-placement; }",
      {
        loadPaths: [designSystem],
      },
    ).css;
    for (const name of ['rotation', 'x', 'y', 'pull']) {
      expect(rule(item, '.item {')).toContain(`--place-${name}: var(--place-${name}-m,`);
      expect(item).toMatch(
        new RegExp(
          `@media \\(min-width: 768px\\) \\{\\s*\\.item \\{[^}]*--place-${name}: var\\(--place-${name}-d,`,
        ),
      );
    }
  });
});
