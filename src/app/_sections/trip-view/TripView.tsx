import type { TripPage } from '@/contract/published/index.ts';
import { Photo } from '@/design-system/photo/index.ts';
import { SettleSection } from '../../_behaviours/settle-section/index.ts';
import { SectionHeader } from '../../_frame/section-header/index.ts';
import { RichText } from '../../_prose/rich-text/index.ts';
import { Collections } from '../../_shared/collections/index.ts';
import { TripFacts } from '../../_shared/trip-facts/index.ts';
import { PHOTO_RATIOS } from '../../_shared/format.ts';

/** A trip's page: places, dates, the short story, field notes and photos with alt text (FR-BW-01). */
export function TripView({ page }: Readonly<{ page: TripPage }>) {
  return (
    <SettleSection sectionKey="trip">
      <SectionHeader headline={page.trip.title} />
      <TripFacts trip={page.trip} />

      <section aria-labelledby="s_story">
        <h2 id="s_story">The story</h2>
        <RichText nodes={page.story} headingBase={3} />
      </section>

      {page.fieldNotes.length > 0 && (
        <section aria-labelledby="field_notes">
          <h2 id="field_notes">Field notes</h2>
          <ul>
            {page.fieldNotes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="trip_photos">
        <h2 id="trip_photos">Photos</h2>
        {page.photos.map((photo, index) => (
          <Photo
            key={index}
            url={photo.url}
            alt={photo.alt}
            decorative={photo.decorative}
            caption={photo.caption}
            aspectRatio={PHOTO_RATIOS.gallery}
          />
        ))}
      </section>

      <Collections skills={page.skills} links={page.links} related={page.related} />
    </SettleSection>
  );
}
