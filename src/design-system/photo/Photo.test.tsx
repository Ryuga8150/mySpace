import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Photo, isRenderableUrl } from './Photo.tsx';

const URL = 'https://example.com/sample-media/a.jpg';
const html = (props: Partial<Parameters<typeof Photo>[0]> = {}) =>
  renderToStaticMarkup(<Photo url={URL} alt="A sample photo." {...props} />);

describe('Photo (D-080, D-152)', () => {
  it('renders a plain lazy <img> by default, with the address untouched and no srcset', () => {
    const markup = html();
    expect(markup).toContain(`<img `);
    expect(markup).toContain(`src="${URL}"`);
    expect(markup).toContain('alt="A sample photo."');
    expect(markup).toContain('loading="lazy"');
    expect(markup).toContain('decoding="async"');
    expect(markup).not.toContain('srcSet');
    expect(markup).not.toContain('srcset');
    expect(markup.toLowerCase()).not.toContain('fetchpriority');
    expect(markup).not.toContain('width=');
    expect(markup).not.toContain('height=');
  });

  it('loads a priority photo eagerly with high fetch priority', () => {
    const markup = html({ priority: true });
    expect(markup).toContain('loading="eager"');
    // HTML attribute names are case-insensitive; React writes this one as fetchPriority.
    expect(markup.toLowerCase()).toContain('fetchpriority="high"');
    expect(markup).not.toContain('loading="lazy"');
  });

  it('adds no preload hint for a lazy photo (images stay lazy, never prefetched)', () => {
    expect(html()).not.toContain('<link');
    expect(html({ url: 'http://example.com/a.jpg', priority: true })).not.toContain('<link');
  });

  it('gives a decorative photo an empty alt and nothing that hides it from the page', () => {
    const markup = html({ decorative: true, alt: 'Ignored text.' });
    expect(markup).toContain('alt=""');
    expect(markup).not.toContain('Ignored text.');
    expect(markup).not.toContain('aria-hidden');
  });

  it('reserves a fixed-shape slot from an aspect ratio, 4 / 3 unless told otherwise', () => {
    expect(html()).toContain('--photo-aspect:4 / 3');
    expect(html({ aspectRatio: '1 / 1' })).toContain('--photo-aspect:1 / 1');
  });

  it('keeps the caller className on the outer element', () => {
    expect(html({ className: 'trip-cover' })).toMatch(/^<div class="[^"]*\btrip-cover\b/);
  });

  it('wraps a photo with a caption in <figure> and <figcaption>, and a photo without one in neither', () => {
    const withCaption = html({ caption: 'A sample caption.' });
    expect(withCaption).toMatch(/^<figure /);
    expect(withCaption).toContain('<figcaption');
    expect(withCaption).toContain('A sample caption.');
    const without = html();
    expect(without).not.toContain('<figure');
    expect(without).not.toContain('<figcaption');
  });

  it('renders an empty slot instead of an <img> for anything that is not an https address', () => {
    for (const bad of [
      'http://example.com/a.jpg',
      'javascript:alert(1)',
      'data:image/png;base64,AAAA',
      'file:///a.jpg',
      'blob:https://example.com/0000',
      '//example.com/a.jpg',
      '/a.jpg',
      'a.jpg',
      '',
      'https://user:pass@example.com/a.jpg',
    ]) {
      const markup = html({ url: bad });
      expect(markup, bad).not.toContain('<img');
      expect(markup, bad).not.toContain('src=');
      expect(markup, bad).toContain('class="');
    }
  });

  it('refuses an address with whitespace around it', () => {
    for (const bad of [` ${URL}`, `${URL} `, `${URL}\n`]) {
      expect(html({ url: bad }), JSON.stringify(bad)).not.toContain('<img');
    }
    expect(isRenderableUrl(URL)).toBe(true);
    expect(isRenderableUrl(` ${URL}`)).toBe(false);
  });

  it('marks a non-decorative photo with no alt text, and leaves other photos unmarked', () => {
    for (const props of [{ alt: undefined }, { alt: '' }, { alt: '   ' }]) {
      const markup = html(props);
      expect(markup).toContain('alt=""');
      expect(markup).toContain('data-missing-alt="true"');
    }
    expect(html({ alt: undefined, url: 'http://example.com/a.jpg' })).toContain('data-missing-alt');
    expect(html({ alt: undefined, url: 'http://example.com/a.jpg' })).not.toContain('role=');
    expect(html()).not.toContain('data-missing-alt');
    expect(html({ alt: undefined, decorative: true })).not.toContain('data-missing-alt');
  });

  it('keeps the alt text of a refused photo available to assistive technology', () => {
    const markup = html({ url: 'http://example.com/a.jpg' });
    expect(markup).toContain('role="img"');
    expect(markup).toContain('aria-label="A sample photo."');
    // A refused decorative photo is just an empty slot.
    const decorative = html({ url: 'http://example.com/a.jpg', decorative: true });
    expect(decorative).not.toContain('role=');
    expect(decorative).not.toContain('aria-label');
  });

  it('renders without scripts or network access: static markup only', () => {
    const before = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = (() => {
      calls += 1;
      throw new Error('network access in a Photo test');
    }) as typeof fetch;
    try {
      html({ priority: true, caption: 'C.' });
      html({ url: 'http://example.com/a.jpg' });
    } finally {
      globalThis.fetch = before;
    }
    expect(calls).toBe(0);
    expect(html()).not.toContain('<script');
  });
});

describe('Photo module boundaries (modules.md §3)', () => {
  const folder = import.meta.dirname;
  const sources = readdirSync(folder)
    .filter((name) => /\.(tsx?|scss)$/.test(name) && !name.includes('.test.'))
    .map((name) => [name, readFileSync(join(folder, name), 'utf8')] as const);

  it('imports nothing from the content contract, next/image, or a fetch API', () => {
    expect(sources.length).toBeGreaterThanOrEqual(3);
    for (const [name, text] of sources) {
      expect(text, name).not.toMatch(/from ['"][^'"]*contract/);
      expect(text, name).not.toMatch(/from ['"]next\/image['"]/);
      expect(text, name).not.toMatch(/\bfetch\(/);
      expect(text, name).not.toMatch(/\bwidth=|\bheight=/);
    }
  });
});
