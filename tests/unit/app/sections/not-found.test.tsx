import { describe, expect, it } from 'vitest';
import { NotFoundView } from '@/app/_sections/not-found-view/index.ts';
import { render, sample } from './support.ts';

/** The 404 view (FR-GLB-09). The rules for every page are in ../pages.test.tsx. */

const markup = render(<NotFoundView page={sample.notFound} sections={sample.sections} />);

describe('the 404 view (FR-GLB-09)', () => {
  it('loads no photo with priority (criterion 7)', () => {
    expect(markup.withFetchPriority()).toHaveLength(0);
  });

  it('links to Home and every section', () => {
    for (const path of ['/', '/workbench', '/timeline', '/beyond-work', '/whats-next']) {
      expect(markup.hrefs()).toContain(path);
    }
  });
});
