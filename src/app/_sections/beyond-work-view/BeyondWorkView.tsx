import type { BeyondWorkPage } from '@/contract/published/index.ts';
import { SettleSection } from '../../_behaviours/settle-section/index.ts';
import { SectionHeader } from '../../_frame/section-header/index.ts';
import { TripFacts } from '../../_shared/trip-facts/index.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';

/** Beyond Work: trip cards, the map's places as a text list, the pad thai ledger and the badminton score sheet (FR-BW-01 to FR-BW-03). */
export function BeyondWorkView({ page }: Readonly<{ page: BeyondWorkPage }>) {
  return (
    <SettleSection sectionKey="beyond-work">
      <SectionHeader headline={page.headline} intro={page.intro} />

      <section aria-labelledby="s_trips">
        <h2 id="s_trips">Trips</h2>
        {page.trips.map((trip) => (
          <article key={trip.id}>
            <h3>
              <SiteLink href={trip.href}>{trip.title}</SiteLink>
            </h3>
            <TripFacts trip={trip} />
          </article>
        ))}
      </section>

      <section aria-labelledby="s_places">
        <h2 id="s_places">Places</h2>
        <ul>
          {page.places.map((place) => (
            <li key={`${place.name}|${place.country ?? ''}`}>
              {place.name}
              {place.country !== undefined && `, ${place.country}`}
              {place.home && ' (home)'}
              {place.trips.length > 0 && (
                <>
                  {' · '}
                  {place.trips.map((trip, index) => (
                    <span key={trip.id}>
                      {index > 0 && ', '}
                      <SiteLink href={trip.href}>{trip.title}</SiteLink>
                    </span>
                  ))}
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pad_thai">
        <h2 id="pad_thai">Pad thai ledger</h2>
        <dl>
          {page.padThaiLedger.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="s_badminton">
        <h2 id="s_badminton">Badminton score sheet</h2>
        <dl>
          {page.badmintonScoreSheet.map((row) => (
            <div key={row.label}>
              <dt>{row.label}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </SettleSection>
  );
}
