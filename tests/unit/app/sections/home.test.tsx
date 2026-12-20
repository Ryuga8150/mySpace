import { describe, expect, it } from 'vitest';
import { Frame } from '@/app/_frame/frame/index.ts';
import { HomeView } from '@/app/_sections/home-view/index.ts';
import { render, sample } from './support.ts';

/** Home: what this section shows. The rules for every page are in ../pages.test.tsx. */

const home = sample.pages.home;

describe('Home', () => {
  const markup = render(<HomeView page={home} site={sample.site} />);

  it('headline, hero, three exhibits, teaser and Now, with the hero photo as the only priority image', () => {
    const h1 = markup.tag('h1');
    expect(h1).toHaveLength(1);
    expect(h1[0]?.children.join('')).toBe(home.headline);
    expect(markup.text).toContain(home.hero.identityLine);
    for (const key of ['work', 'project', 'academic'] as const) {
      expect(markup.text).toContain(home.exhibits[key].headline);
      expect(markup.hrefs()).toContain(home.exhibits[key].entry.href);
    }
    for (const item of home.teaser) expect(markup.hrefs()).toContain(item.href);
    for (const line of home.now) expect(markup.text).toContain(line.text);
    // React also adds a preload link for it; exactly one <img> carries the priority.
    expect(markup.priorityImages()).toHaveLength(1);
    expect(markup.hasAttributeValue(home.hero.photo.url)).toBe(true);
  });

  it('gives the two contact-link lists (Home and the footer) different names', () => {
    const footer = render(
      <Frame frame={{ build: sample.build, site: sample.site }}>
        <p>page</p>
      </Frame>,
    );
    const names = [...markup.all, ...footer.all].flatMap((el) =>
      /contact links$/i.test(el.attrs['aria-label'] ?? '') ? [el.attrs['aria-label']] : [],
    );
    expect(names).toEqual(['Contact links', 'Footer contact links']);
  });
});
