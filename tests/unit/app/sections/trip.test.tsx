import { describe, expect, it } from 'vitest';
import { TripView } from '@/app/_sections/trip-view/index.ts';
import { render, sample } from './support.ts';

/** The trip pages: what they show. The rules for every page are in ../pages.test.tsx. */

describe('Trip page', () => {
  it.each(sample.trips.map((page) => ({ id: page.trip.id, page })))(
    '$id: loads no photo with priority (criterion 7)',
    ({ page }) => {
      expect(render(<TripView page={page} />).withFetchPriority()).toHaveLength(0);
    },
  );

  it('shows its photos with their alt text', () => {
    for (const page of sample.trips) {
      const markup = render(<TripView page={page} />);
      const images = markup.tag('img');
      for (const photo of page.photos) {
        expect(markup.hasAttributeValue(photo.url)).toBe(true);
        if (photo.alt !== undefined && !photo.decorative) {
          expect(images.map((img) => img.attrs['alt'])).toContain(photo.alt);
        }
      }
    }
  });
});
