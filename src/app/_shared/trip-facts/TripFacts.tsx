import type { TripCard } from '@/contract/published/index.ts';
import { Photo } from '@/design-system/photo/index.ts';
import { Collections } from '../collections/index.ts';
import { PHOTO_RATIOS, formatDate } from '../format.ts';

/** A trip's shared facts (cover, summary, dates, places, tags), on a Beyond Work card and at the top of the trip page. */
export function TripFacts({ trip }: Readonly<{ trip: TripCard }>) {
  return (
    <>
      <Photo
        url={trip.cover.url}
        alt={trip.cover.alt}
        decorative={trip.cover.decorative}
        caption={trip.cover.caption}
        aspectRatio={PHOTO_RATIOS.tripCover}
      />
      <p>{trip.summary}</p>
      <p>{formatDate(trip.date)}</p>
      <p>Places: {trip.places.map((place) => `${place.name}, ${place.country}`).join('; ')}</p>
      <Collections tags={trip.tags} />
    </>
  );
}
