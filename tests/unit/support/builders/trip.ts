import {
  entryHref,
  tripCardSchema,
  tripPageSchema,
  type TripCard,
  type TripPage,
} from '@/contract/published/index.ts';
import { checked, paragraph, samplePhoto, type BuilderOptions } from './shared.ts';

/** A published trip card. Its address follows its id unless overridden. */
export function tripCard(
  overrides: Partial<TripCard> = {},
  options: BuilderOptions = {},
): TripCard {
  const id = overrides.id ?? 'sample-trip';
  return checked(
    'tripCard',
    tripCardSchema,
    {
      type: 'trip',
      id,
      href: entryHref('trip', id),
      title: 'Sample trip',
      summary: 'A synthetic one-line summary of the sample trip.',
      date: { start: '2025-09-03', end: '2025-09-11' },
      cover: samplePhoto(1, { url: 'https://example.com/sample-media/trip-cover.jpg' }),
      places: [{ name: 'Sample City', country: 'Sampleland' }],
      tags: ['sample trip'],
      ...overrides,
    },
    options,
  );
}

/**
 * A published trip page. `trip` takes overrides for the card (the page's address, title and description
 * follow the card's id, title and summary).
 */
export function tripPage(
  overrides: Partial<Omit<TripPage, 'trip'>> & { readonly trip?: Partial<TripCard> } = {},
  options: BuilderOptions = {},
): TripPage {
  const { trip: cardOverrides, ...pageOverrides } = overrides;
  const trip = tripCard(cardOverrides, options);
  return checked(
    'tripPage',
    tripPageSchema,
    {
      meta: { path: entryHref('trip', trip.id), title: trip.title, description: trip.summary },
      story: paragraph('A synthetic short story about the sample trip.'),
      fieldNotes: ['a synthetic field note', 'another synthetic field note'],
      photos: [samplePhoto(1), samplePhoto(2)],
      skills: [],
      links: [],
      related: [],
      ...pageOverrides,
      trip,
    },
    options,
  );
}
