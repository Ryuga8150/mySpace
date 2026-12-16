import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { findPhoneLike } from '@/pipeline/phone.ts';
import { CircledFrame } from '@/design-system/circled-frame/index.ts';
import { Doodle } from '@/design-system/doodle/index.ts';
import { FilmEdge } from '@/design-system/film-edge/index.ts';
import { Highlighter } from '@/design-system/highlighter/index.ts';
import {
  mobileLevel,
  place,
  type MessLevel,
  type Placement,
} from '@/design-system/placement/index.ts';
import { PostmarkStamp } from '@/design-system/postmark-stamp/index.ts';
import { RedPenMark } from '@/design-system/red-pen-mark/index.ts';
import { ScrapLayer, type ScrapSpec } from '@/design-system/scrap-layer/index.ts';
import { Staple } from '@/design-system/staple/index.ts';
import { StickyNote } from '@/design-system/sticky-note/index.ts';
import { Tape } from '@/design-system/tape/index.ts';
import { Texture } from '@/design-system/texture/index.ts';

/**
 * The scrap pieces and the scrap layer (design-system.md §7.2, D-076, D-077, D-078). A scrap is decoration:
 * hidden from screen readers, so it can hold no meaning that the record does not also write in text.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const markup = (node: React.ReactElement) => renderToStaticMarkup(node);

const PIECES: readonly (readonly [string, () => React.ReactElement])[] = [
  ['tape', () => <Tape />],
  ['staple', () => <Staple />],
  ['postmark stamp', () => <PostmarkStamp place="Sample City" date="2025" />],
  ['postmark stamp without a date', () => <PostmarkStamp place="Sample City" />],
  ['sticky note', () => <StickyNote />],
  ['red-pen circle', () => <RedPenMark variant="circle" />],
  ['red-pen underline', () => <RedPenMark variant="underline" />],
  ['red-pen arrow', () => <RedPenMark variant="arrow" />],
  ['red-pen strike', () => <RedPenMark variant="strike" />],
  ['circled frame', () => <CircledFrame />],
  ['film edge', () => <FilmEdge />],
  ['doodle squiggle', () => <Doodle />],
  ['doodle star', () => <Doodle variant="star" />],
  ['doodle loop', () => <Doodle variant="loop" />],
  ['paper texture', () => <Texture variant="paper" />],
  ['grid texture', () => <Texture variant="grid" />],
];

describe('every scrap piece is hidden from screen readers (D-076)', () => {
  for (const [name, element] of PIECES) {
    it(`${name}: the outer element is aria-hidden`, () => {
      expect(markup(element())).toMatch(/^<(div|span) [^>]*aria-hidden="true"/);
    });
  }

  it('no piece makes anything focusable or interactive', () => {
    for (const [, element] of PIECES) {
      const html = markup(element());
      expect(html).not.toMatch(/tabindex|href=|<button|<a |<input/i);
    }
  });

  it('the postmark’s printed words are inside the hidden element, so they are not read twice', () => {
    const html = markup(<PostmarkStamp place="Sample City" date="2025" />);
    expect(html).toContain('Sample City');
    expect(html.indexOf('aria-hidden')).toBeLessThan(html.indexOf('Sample City'));
  });

  it('the red-pen marks and doodles are named for the styles that animate them', () => {
    for (const variant of ['circle', 'underline', 'arrow', 'strike'] as const) {
      expect(markup(<RedPenMark variant={variant} />)).toContain(`data-mark="${variant}"`);
    }
    for (const variant of ['squiggle', 'star', 'loop'] as const) {
      expect(markup(<Doodle variant={variant} />)).toContain(`data-doodle="${variant}"`);
    }
  });
});

describe('the red-pen marks stretch to fill their box, as the sheet’s SVGs do', () => {
  // A mask image is drawn inside its box at the shape's own aspect ratio unless the SVG says
  // preserveAspectRatio="none". Without it a circle around a short phrase is letterboxed: narrower than the
  // box it was given. So every mark's shape must carry it.
  const css = sass.compile(
    path.join(repoRoot, 'src/design-system/red-pen-mark/red-pen-mark.module.scss'),
    { loadPaths: [path.join(repoRoot, 'src/design-system')] },
  ).css;
  const shapes = [
    ...css.matchAll(
      /data-mark=["']?(\w+)["']?\]\s*\{[^}]*?mask-image:\s*url\("data:image\/svg\+xml,([^"]+)"\)/g,
    ),
  ].map((match) => [match[1] ?? '', decodeURIComponent(match[2] ?? '')] as const);

  it('uses the sheet’s own view boxes, so the ring is the size the sheet draws', () => {
    const boxes = Object.fromEntries(
      shapes.map(([variant, svg]) => [variant, /viewBox='([^']*)'/.exec(svg)?.[1]]),
    );
    expect(boxes).toEqual({
      circle: '0 0 200 60',
      underline: '0 0 120 10',
      arrow: '0 0 60 30',
      strike: '0 0 120 10',
    });
  });

  it('has a shape for each of the four marks', () => {
    expect(shapes.map(([variant]) => variant).sort()).toEqual([
      'arrow',
      'circle',
      'strike',
      'underline',
    ]);
  });

  for (const variant of ['circle', 'underline', 'arrow', 'strike']) {
    it(`${variant}: the shape is stretched (preserveAspectRatio none) and fills the box`, () => {
      const svg = shapes.find(([name]) => name === variant)?.[1] ?? '';
      expect(svg).toMatch(/<svg [^>]*preserveAspectRatio='none'/);
      // The pen keeps its width when the shape is stretched (a 2 px line on a phrase and on a whole card).
      expect(svg).toMatch(/<path [^>]*vector-effect='non-scaling-stroke'/);
      expect(css).toMatch(/mask-size:\s*100% 100%/);
    });
  }
});

describe('the highlighter: the one piece that wraps text (D-077)', () => {
  it('keeps the words, emphasised as <strong>, and is not hidden, because hiding it would hide the words', () => {
    const html = markup(<Highlighter>a sample result</Highlighter>);
    expect(html).toMatch(/^<strong /);
    expect(html).toContain('>a sample result</strong>');
    expect(html).not.toContain('aria-hidden');
  });
});

describe('ScrapLayer', () => {
  const SPECS: readonly ScrapSpec[] = [
    { kind: 'tape' },
    { kind: 'postmark', place: 'Sample City', date: '2025' },
    { kind: 'mark', variant: 'arrow' },
    { kind: 'doodle' },
  ];
  const layer = (desktopLevel: MessLevel, specs: readonly ScrapSpec[] = SPECS) =>
    markup(
      <ScrapLayer
        scraps={specs}
        desktop={place('entry-x', 'home/exhibit', desktopLevel)}
        mobile={place('entry-x', 'home/exhibit', mobileLevel(desktopLevel))}
      />,
    );
  /** The outer elements of the scraps, as their opening tags. */
  const slots = (html: string) =>
    [...html.matchAll(/<div [^>]*data-scrap=""[^>]*>/g)].map((m) => m[0]);

  it('gives each scrap an outer element with data-scrap, --scrap-index and aria-hidden (the shared contract)', () => {
    const found = slots(layer(3));
    expect(found).toHaveLength(3);
    found.forEach((tag, index) => {
      expect(tag).toContain('data-scrap=""');
      expect(tag).toContain(`--scrap-index:${index}`);
      expect(tag).toContain('aria-hidden="true"');
    });
  });

  it('sets only custom properties on the outer element, never translate, rotate or opacity', () => {
    for (const tag of slots(layer(3))) {
      const style = /style="([^"]*)"/.exec(tag)?.[1] ?? '';
      for (const declaration of style.split(';').filter(Boolean)) {
        expect(declaration, declaration).toMatch(/^--scrap-/);
      }
    }
  });

  it('keeps the contract in its stylesheet too: no translate, rotate or opacity property on a scrap', () => {
    const css = sass.compile(
      path.join(repoRoot, 'src/design-system/scrap-layer/scrap-layer.module.scss'),
      {
        loadPaths: [path.join(repoRoot, 'src/design-system')],
      },
    ).css;
    expect(css).not.toMatch(/(^|[;{\s])(translate|rotate|opacity)\s*:/);
    // Its final position is `transform`.
    expect(css).toMatch(/transform:\s*rotate\(var\(--scrap-rotation/);
  });

  it('draws the level’s count: one at level 1, two at level 2, three at level 3, none at level 0', () => {
    expect(slots(layer(1))).toHaveLength(1);
    expect(slots(layer(2))).toHaveLength(2);
    expect(slots(layer(3))).toHaveLength(3);
    expect(layer(0)).toBe('');
  });

  it('draws fewer when it is given fewer scraps, never more than the level allows', () => {
    expect(slots(layer(3, SPECS.slice(0, 2)))).toHaveLength(2);
    expect(slots(layer(1, SPECS))).toHaveLength(1);
    expect(layer(3, [])).toBe('');
  });

  it('hides the scraps past the mobile count on small screens only', () => {
    // Level 3 on desktop is level 2 on mobile: the third scrap is desktop-only.
    const found = slots(layer(3));
    expect(found[0]).not.toContain('desktopOnly');
    expect(found[1]).not.toContain('desktopOnly');
    expect(found[2]).toContain('desktopOnly');
    // Level 1 and 2 on desktop have a mobile count of 1.
    const two = slots(layer(2));
    expect(two[0]).not.toContain('desktopOnly');
    expect(two[1]).toContain('desktopOnly');
    // The numbers for the layout a scrap is not drawn in are absent, not stale.
    expect(found[2]).not.toContain('--scrap-along-m');
    expect(found[0]).toContain('--scrap-along-m');
    expect(found[0]).toContain('--scrap-along-d');
  });

  it('puts a scrap’s numbers from the placement into its style', () => {
    const desktop = place('entry-x', 'home/exhibit', 2);
    const html = markup(
      <ScrapLayer scraps={SPECS} desktop={desktop} mobile={place('entry-x', 'home/exhibit', 1)} />,
    );
    expect(html).toContain(`--scrap-along-d:${desktop.scraps[0]?.along}`);
    expect(html).toContain(`--scrap-turn-d:${desktop.scraps[1]?.turn}`);
  });

  it('is the same markup for the same inputs (pre-render and browser agree)', () => {
    expect(layer(3)).toBe(layer(3));
  });

  it('puts every kind of scrap in the layer, each hidden', () => {
    const everything: readonly ScrapSpec[] = [
      { kind: 'tape' },
      { kind: 'staple' },
      { kind: 'postmark', place: 'A' },
      { kind: 'sticky' },
      { kind: 'mark', variant: 'circle' },
      { kind: 'mark', variant: 'underline' },
      { kind: 'mark', variant: 'strike' },
      { kind: 'frame' },
      { kind: 'film-edge' },
      { kind: 'doodle', variant: 'star' },
    ];
    for (const spec of everything) {
      const html = layer(1, [spec]);
      expect(slots(html), spec.kind).toHaveLength(1);
      expect(html).toContain(`data-scrap-kind="${spec.kind}"`);
      expect(html).toMatch(/aria-hidden="true"[^>]*>(<div|<span)[^>]*aria-hidden="true"/);
    }
  });

  it('writes the desktop placement as -d and the mobile placement as -m, never the other way round', () => {
    // Two unrelated placements, so a swap shows: the numbers of one never equal the other's.
    const desktop = place('entry-desktop', 'home/exhibit', 3);
    const mobile = place('entry-mobile', 'home/exhibit', 2);
    const html = markup(<ScrapLayer scraps={SPECS} desktop={desktop} mobile={mobile} />);
    const tags = slots(html);
    /** The custom properties of one slot's style, by name. */
    const styleOf = (tag: string) =>
      new Map(
        (/style="([^"]*)"/.exec(tag)?.[1] ?? '')
          .split(';')
          .filter(Boolean)
          .map((declaration) => declaration.split(':') as [string, string]),
      );
    tags.slice(0, 2).forEach((tag, index) => {
      const style = styleOf(tag);
      const d = desktop.scraps[index];
      const m = mobile.scraps[index];
      expect(d?.along).not.toBe(m?.along);
      for (const key of ['along', 'across', 'turn'] as const) {
        expect(style.get(`--scrap-${key}-d`)).toBe(String(d?.[key]));
        expect(style.get(`--scrap-${key}-m`)).toBe(String(m?.[key]));
      }
    });
  });

  it('draws as many scrap slots as the DESKTOP placement has, and marks those the mobile one lacks', () => {
    const scrap = { along: 0.5, across: 0.5, turn: 0 };
    const base = { level: 2, rotation: 0, offsetX: 0, offsetY: 0, pullUp: 0 } as const;
    const withScraps = (count: number): Placement => ({
      ...base,
      scraps: Array.from({ length: count }, () => scrap),
    });
    const count = (desktop: Placement, mobile: Placement) => {
      const found = slots(markup(<ScrapLayer scraps={SPECS} desktop={desktop} mobile={mobile} />));
      return {
        all: found.length,
        desktopOnly: found.filter((tag) => tag.includes('desktopOnly')).length,
      };
    };
    // The desktop count decides how many are drawn, whatever the mobile one says.
    expect(count(withScraps(2), withScraps(3))).toEqual({ all: 2, desktopOnly: 0 });
    expect(count(withScraps(3), withScraps(0))).toEqual({ all: 3, desktopOnly: 3 });
    expect(count(withScraps(3), withScraps(1))).toEqual({ all: 3, desktopOnly: 2 });
    expect(count(withScraps(0), withScraps(3))).toEqual({ all: 0, desktopOnly: 0 });
    // And never more than the scraps it was given.
    expect(count(withScraps(4), withScraps(4)).all).toBe(SPECS.length);
  });

  it('reads no source of the content contract', () => {
    const source = readFileSync(
      path.join(repoRoot, 'src/design-system/scrap-layer/ScrapLayer.tsx'),
      'utf8',
    );
    expect(source).not.toMatch(/from ['"][^'"]*contract/);
    expect(source).not.toMatch(/['"]use client['"]/);
  });
  it('writes nothing the publish check would take for a phone number (D-010)', () => {
    // The publish check reads page text for runs of digits. SVG coordinates and viewBoxes look like one, so the
    // pieces carry none; the placement numbers are separated by names, so they are safe too.
    const everything: readonly ScrapSpec[] = [
      { kind: 'tape' },
      { kind: 'mark', variant: 'circle' },
      { kind: 'doodle', variant: 'loop' },
    ];
    for (const [, element] of PIECES) expect(findPhoneLike(markup(element()))).toEqual([]);
    for (const seed of Array.from({ length: 300 }, (_, i) => `entry-${i}`)) {
      const html = markup(
        <ScrapLayer
          scraps={everything}
          desktop={place(seed, 'home/exhibit', 3)}
          mobile={place(seed, 'home/exhibit', 2)}
        />,
      );
      expect(findPhoneLike(html), seed).toEqual([]);
    }
  });
});
