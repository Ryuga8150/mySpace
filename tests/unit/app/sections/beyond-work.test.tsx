import { describe, expect, it } from 'vitest';
import { BeyondWorkView } from '@/app/_sections/beyond-work-view/index.ts';
import { render, sample } from './support.ts';

/** Beyond Work: what this section shows. The rules for every page are in ../pages.test.tsx. */

const page = sample.pages['beyond-work'];
const markup = render(<BeyondWorkView page={page} />);

describe('Beyond Work', () => {
  it('loads no photo with priority (criterion 7)', () => {
    expect(markup.withFetchPriority()).toHaveLength(0);
  });

  it('shows the trips as links, and the places', () => {
    for (const trip of page.trips) expect(markup.hrefs()).toContain(trip.href);
    for (const place of page.places) expect(markup.text).toContain(place.name);
  });
});
