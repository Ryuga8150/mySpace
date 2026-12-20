import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';
import { describe, expect, it } from 'vitest';

/**
 * Tidy mode is CSS only (D-078, design-system.md §9, the T3/T4 contract): `html[data-tidy="on"]` hides every
 * scrap and texture, removes record rotation, and switches handwriting to the body font with every word kept.
 * Nothing here runs a browser (the preview checks that); this reads the compiled stylesheets, so a component
 * that loses its tidy rule fails here.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const designSystem = path.join(repoRoot, 'src/design-system');
const TIDY = ":global(html[data-tidy='on'])";

const compile = (file: string) => sass.compile(file, { loadPaths: [designSystem] }).css;
const stylesheet = (folder: string) =>
  compile(path.join(designSystem, folder, `${folder}.module.scss`));

/** The declarations of the first rule whose selector includes `selector`, as one string. */
const rule = (css: string, selector: string): string => {
  const start = css.indexOf(selector);
  if (start === -1) return '';
  return css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
};

const SCRAP_FOLDERS = [
  'tape',
  'staple',
  'postmark-stamp',
  'sticky-note',
  'red-pen-mark',
  'circled-frame',
  'film-edge',
  'doodle',
  'texture',
  'scrap-layer',
] as const;

describe('scraps and textures are hidden in tidy mode', () => {
  for (const folder of SCRAP_FOLDERS) {
    it(`${folder}: display none under html[data-tidy="on"]`, () => {
      const css = stylesheet(folder);
      expect(rule(css, `${TIDY} .`)).toMatch(/display:\s*none/);
    });
  }
});

describe('handwriting switches to the body font in tidy mode, keeping every word', () => {
  for (const [folder, selector] of [
    ['red-pen-aside', '.aside'],
    ['photo', '.caption'],
  ] as const) {
    it(`${folder}: ${selector} gets the body font and a body size`, () => {
      const css = stylesheet(folder);
      const tidy = rule(css, `${TIDY} ${selector}`);
      expect(tidy).toMatch(/font-family:\s*var\(--font-body\)/);
      expect(tidy).toMatch(/font-size:\s*var\(--t-16\)/);
      // Nothing is hidden: words stay.
      expect(tidy).not.toMatch(/display:\s*none|visibility|clip|font-size:\s*0/);
    });

    it(`${folder}: ${selector} is handwriting at 20 px or more outside tidy mode`, () => {
      const css = stylesheet(folder);
      const normal = rule(css, `${selector} {`);
      expect(normal).toMatch(/font-family:\s*var\(--font-hand/);
      expect(normal).toMatch(/font-size:\s*var\(--t-20\)/);
    });
  }

  it('the 20 px step is 20 px in the tokens', () => {
    const tokens = readFileSync(path.join(designSystem, 'tokens/tokens.scss'), 'utf8');
    expect(tokens).toMatch(/--t-20:\s*20px;/);
  });
});

describe('the highlighter loses only its yellow in tidy mode', () => {
  it('removes the background and keeps the bold words', () => {
    const css = stylesheet('highlighter');
    expect(rule(css, `${TIDY} .highlight`)).toMatch(/background:\s*none/);
    expect(rule(css, '.highlight {')).toMatch(/font-weight:\s*700/);
  });
});

describe('record rotation is removed in tidy mode (the record-placement helper)', () => {
  const css = sass.compileString("@use 'helpers'; .item { @include helpers.record-placement; }", {
    loadPaths: [designSystem],
  }).css;

  it('rotates and shifts an item from its custom properties, and clears both under tidy mode', () => {
    expect(rule(css, '.item {')).toMatch(
      /transform:\s*translate\(var\(--place-x\), var\(--place-y\)\) rotate\(var\(--place-rotation\)\)/,
    );
    expect(rule(css, `${TIDY} .item`)).toMatch(/transform:\s*none/);
    expect(rule(css, `${TIDY} .item`)).toMatch(/margin-top:\s*0/);
  });

  it('picks the mobile or the desktop numbers at the one 768 px breakpoint', () => {
    expect(css).toContain('var(--place-rotation-m, 0deg)');
    expect(css).toMatch(/@media \(min-width: 768px\)[\s\S]*var\(--place-rotation-d, 0deg\)/);
  });
});

describe('the paper grain is made in the repository (D-080)', () => {
  it('is one inline SVG in the stylesheet: nothing downloaded, no image file', () => {
    const css = stylesheet('texture');
    const images = [...css.matchAll(/url\("([^"]*)"\)/g)].map((m) => m[1] ?? '');
    expect(images).toHaveLength(1);
    expect(images[0]).toMatch(/^data:image\/svg\+xml,/);
    expect(images[0]?.length).toBeLessThan(600);
    const files = readdirSync(path.join(designSystem, 'texture'));
    expect(files.filter((name) => /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(name))).toEqual([]);
  });
});
