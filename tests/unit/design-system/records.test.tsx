import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Chip } from '@/design-system/chip/index.ts';
import { Photo } from '@/design-system/photo/index.ts';
import { PlaceList } from '@/design-system/place-list/index.ts';
import { RedPenAside } from '@/design-system/red-pen-aside/index.ts';
import { StatusLabel } from '@/design-system/status-label/index.ts';

/**
 * The record primitives (design-system.md §7.1 and §7.3, D-076): content, so always read by screen readers and
 * understandable with every scrap removed. Nothing here renders a scrap, so the check is that the words are
 * in the markup and nothing is hidden. (What tidy mode does to their styles is in tidy-mode.test.ts.)
 */

const markup = (node: React.ReactElement) => renderToStaticMarkup(node);

describe('record primitives keep their text with all scraps removed (D-076)', () => {
  const cases: readonly (readonly [string, () => React.ReactElement, string])[] = [
    ['status label (rough cut)', () => <StatusLabel status="rough-cut" />, 'Rough cut'],
    ['status label (final cut)', () => <StatusLabel status="final-cut" />, 'Final cut'],
    ['status label (in progress)', () => <StatusLabel status="in-progress" />, 'In progress'],
    ['status label (favourite)', () => <StatusLabel status="favourite" />, 'Favourite'],
    ['chip', () => <Chip>sample tag</Chip>, 'sample tag'],
    ['chip link', () => <Chip href="https://example.com/a">sample link</Chip>, 'sample link'],
    [
      'red-pen aside',
      () => <RedPenAside>A sample margin note.</RedPenAside>,
      'A sample margin note.',
    ],
    ['place list', () => <PlaceList places={['Sample City', 'Other Town']} />, 'Sample City'],
    [
      'photo with caption',
      () => (
        <Photo
          url="https://example.com/sample-media/a.jpg"
          alt="A sample."
          caption="A sample caption."
        />
      ),
      'A sample caption.',
    ],
  ];

  for (const [name, element, text] of cases) {
    it(`${name}: its words are in the markup, and nothing is hidden or decorative`, () => {
      const html = markup(element());
      expect(html).toContain(text);
      expect(html).not.toContain('aria-hidden');
      expect(html).not.toContain('data-scrap');
    });
  }
});

describe('StatusLabel (design-system.md §8)', () => {
  it('writes "Rough cut" and "Final cut" as text, in sentence case (capitals are styling)', () => {
    expect(markup(<StatusLabel status="rough-cut" />)).toMatch(/>Rough cut<\/span>$/);
    expect(markup(<StatusLabel status="final-cut" />)).toMatch(/>Final cut<\/span>$/);
  });

  it('lets a page use other words for the same status', () => {
    expect(markup(<StatusLabel status="final-cut">Closed</StatusLabel>)).toContain('>Closed<');
  });
});

describe('Chip', () => {
  it('is plain text without an address and a link with one', () => {
    expect(markup(<Chip>tag</Chip>)).toMatch(/^<span /);
    expect(markup(<Chip href="https://example.com/a">tag</Chip>)).toMatch(
      /^<a [^>]*href="https:\/\/example\.com\/a"/,
    );
  });

  it('adds a safe rel only for an address on another site', () => {
    expect(
      markup(
        <Chip href="https://example.com/a" external>
          tag
        </Chip>,
      ),
    ).toContain('rel="noopener noreferrer"');
    expect(markup(<Chip href="/projects/sample">tag</Chip>)).not.toContain('rel=');
  });

  it('keeps the caller’s class name', () => {
    expect(markup(<Chip className="mine">tag</Chip>)).toMatch(/class="[^"]*\bmine\b/);
  });
});

describe('RedPenAside (D-076)', () => {
  it('is a paragraph by default, or inline text when asked', () => {
    expect(markup(<RedPenAside>x</RedPenAside>)).toMatch(/^<p /);
    expect(markup(<RedPenAside as="span">x</RedPenAside>)).toMatch(/^<span /);
  });

  it('is read by screen readers: no aria-hidden, no role that removes it', () => {
    const html = markup(<RedPenAside>x</RedPenAside>);
    expect(html).not.toMatch(/aria-hidden|role=|hidden/);
  });
});

describe('PlaceList', () => {
  it('is a list with one item per place, in order', () => {
    const html = markup(<PlaceList places={['One', 'Two', 'Three']} label="Places visited" />);
    expect(html).toMatch(/^<ul /);
    // Explicit, because WebKit drops list semantics from a list with list-style none.
    expect(html).toContain('role="list"');
    expect(html).toContain('aria-label="Places visited"');
    expect([...html.matchAll(/<li [^>]*>([^<]*)<\/li>/g)].map((m) => m[1])).toEqual([
      'One',
      'Two',
      'Three',
    ]);
  });

  it('renders nothing for no places, never an empty list', () => {
    expect(markup(<PlaceList places={[]} />)).toBe('');
  });

  it('allows the same place twice', () => {
    expect(markup(<PlaceList places={['Same', 'Same']} />).match(/<li /g)).toHaveLength(2);
  });
});
