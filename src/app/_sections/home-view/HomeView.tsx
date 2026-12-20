import type { HomePage, SiteInfo } from '@/contract/published/index.ts';
import { Photo } from '@/design-system/photo/index.ts';
import { SettleSection } from '../../_behaviours/settle-section/index.ts';
import { SectionHeader } from '../../_frame/section-header/index.ts';
import { ContactLinks } from '../../_frame/contact-links/index.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';
import { PHOTO_RATIOS, formatDate } from '../../_shared/format.ts';

const EXHIBIT_LABELS = [
  ['work', 'Exhibit A'],
  ['project', 'Exhibit B'],
  ['academic', 'Exhibit C'],
] as const;

/** Home: hero, three exhibits, the timeline teaser, the Now receipt and the contact links. The one h1 is the section headline. */
export function HomeView({ page, site }: Readonly<{ page: HomePage; site: SiteInfo }>) {
  const { hero } = page;
  const subLine = [hero.subLine.name, hero.subLine.role, hero.subLine.company, hero.subLine.place]
    .filter((part) => part !== undefined)
    .join(' · ');
  return (
    <SettleSection sectionKey="home">
      <SectionHeader headline={page.headline} intro={page.intro} />

      <section aria-label="Introduction">
        <p>{hero.identityLine}</p>
        <p>{subLine}</p>
        {/* The single hero photo: the only photo on the site that loads with priority. */}
        <Photo
          url={hero.photo.url}
          alt={hero.photo.alt}
          decorative={hero.photo.decorative}
          caption={hero.photo.caption}
          aspectRatio={PHOTO_RATIOS.hero}
          priority
        />
      </section>

      <section aria-labelledby="home_exhibits">
        <h2 id="home_exhibits">Exhibits</h2>
        {EXHIBIT_LABELS.map(([key, label]) => {
          const exhibit = page.exhibits[key];
          return (
            <article key={key}>
              <h3>
                {label}: {exhibit.headline}
              </h3>
              <p>Key result: {exhibit.keyResult}</p>
              <p>
                <SiteLink href={exhibit.entry.href}>{exhibit.entry.title}</SiteLink>
                {exhibit.entry.date !== undefined && ` · ${formatDate(exhibit.entry.date)}`}
              </p>
            </article>
          );
        })}
      </section>

      <section aria-labelledby="home_teaser">
        <h2 id="home_teaser">Latest on the timeline</h2>
        <ul>
          {page.teaser.map((item) => (
            <li key={item.id}>
              <SiteLink href={item.href}>{item.title}</SiteLink> · {formatDate(item.date)}
              {item.summary !== undefined && <> · {item.summary}</>}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home_now">
        <h2 id="home_now">Now</h2>
        <dl>
          {page.now.map((line) => (
            <div key={line.label}>
              <dt>{line.label}</dt>
              <dd>{line.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="home_contact">
        <h2 id="home_contact">Contact</h2>
        <ContactLinks contact={site.contact} />
      </section>
    </SettleSection>
  );
}
