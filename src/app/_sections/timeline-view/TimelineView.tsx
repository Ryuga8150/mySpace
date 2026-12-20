import type { CaseStudy, TimelinePage, TimelineRow } from '@/contract/published/index.ts';
import { Photo } from '@/design-system/photo/index.ts';
import { SettleSection } from '../../_behaviours/settle-section/index.ts';
import { SectionHeader } from '../../_frame/section-header/index.ts';
import { RichText } from '../../_prose/rich-text/index.ts';
import { Collections } from '../../_shared/collections/index.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';
import { PHOTO_RATIOS, formatDate } from '../../_shared/format.ts';

/** A case study, shown in full inside its role (the open-in-place behaviour is M2). h3 title, h4 sections, prose headings from h5. */
function CaseStudyView({ study }: Readonly<{ study: CaseStudy }>) {
  const sections = [
    ['Problem', study.problem],
    ['My part', study.myPart],
    ['Constraints', study.constraints],
    ['Outcome', study.outcomeDetail],
    ["What I'd do differently", study.whatIdDoDifferently],
  ] as const;
  return (
    <article id={study.anchor}>
      <h3>{study.title}</h3>
      {study.date !== undefined && <p>{formatDate(study.date)}</p>}
      <p>Outcome: {study.outcome}</p>
      <p>{study.summary}</p>
      {study.cover !== undefined && (
        <Photo
          url={study.cover.url}
          alt={study.cover.alt}
          decorative={study.cover.decorative}
          caption={study.cover.caption}
          aspectRatio={PHOTO_RATIOS.caseStudyCover}
        />
      )}
      {sections.map(([label, nodes]) => (
        <section key={label}>
          <h4>{label}</h4>
          <RichText nodes={nodes} headingBase={5} />
        </section>
      ))}
      {study.diagram !== undefined && (
        <section>
          <h4>Diagram</h4>
          {/* The diagram is a redrawn image; its description is its text alternative. */}
          <Photo
            url={study.diagram.url}
            alt={study.diagram.description}
            aspectRatio={PHOTO_RATIOS.diagram}
          />
        </section>
      )}
      <Collections
        skills={study.skills}
        tags={study.tags}
        links={study.links}
        related={study.related}
      />
    </article>
  );
}

function Row({ row }: Readonly<{ row: TimelineRow }>) {
  switch (row.type) {
    case 'role':
      return (
        <article id={row.anchor}>
          <h2>
            {row.title}, {row.company}
          </h2>
          <p>
            Work · {formatDate(row.date)} · {row.place}
          </p>
          <p>{row.summary}</p>
          <Collections
            skills={row.skills}
            tags={row.tags}
            links={row.links}
            related={row.related}
          />
          {row.caseStudies.map((study) => (
            <CaseStudyView key={study.id} study={study} />
          ))}
        </article>
      );
    case 'education':
      return (
        <article id={row.anchor}>
          <h2>
            {row.title}, {row.institution}
          </h2>
          <p>
            School · {formatDate(row.date)}
            {row.place !== undefined && ` · ${row.place}`}
            {row.cgpa !== undefined && ` · CGPA ${row.cgpa}`}
          </p>
          {row.summary !== undefined && <p>{row.summary}</p>}
          <ul aria-label="Highlights">
            {row.highlights.map((highlight) => (
              <li key={highlight.text}>
                {highlight.text}
                {highlight.entry !== undefined && (
                  <>
                    {' '}
                    (<SiteLink href={highlight.entry.href}>{highlight.entry.title}</SiteLink>)
                  </>
                )}
              </li>
            ))}
          </ul>
          <Collections
            skills={row.skills}
            tags={row.tags}
            links={row.links}
            related={row.related}
          />
        </article>
      );
    case 'project':
      return (
        <article>
          <h2>
            <SiteLink href={row.href}>{row.title}</SiteLink>
          </h2>
          <p>Build · {formatDate(row.date)}</p>
          <p>{row.summary}</p>
          <Collections skills={row.skills} tags={row.tags} links={row.links} />
        </article>
      );
    case 'trip':
      return (
        <article>
          <h2>
            <SiteLink href={row.href}>{row.title}</SiteLink>
          </h2>
          <p>
            Travel · {formatDate(row.date)} ·{' '}
            {row.places.map((place) => `${place.name}, ${place.country}`).join('; ')}
          </p>
          <p>{row.summary}</p>
          <Collections tags={row.tags} />
        </article>
      );
    case 'moment':
      return (
        <article id={row.anchor}>
          <h2>{row.title}</h2>
          <p>
            Moment · {formatDate(row.date)}
            {row.place !== undefined && ` · ${row.place}`}
          </p>
          <p>{row.summary}</p>
          <Collections
            skills={row.skills}
            tags={row.tags}
            links={row.links}
            related={row.related}
          />
        </article>
      );
  }
}

/** Timeline: one list of rows in display order, then the toolbox receipt (FR-TL-01 to FR-TL-05). */
export function TimelineView({ page }: Readonly<{ page: TimelinePage }>) {
  return (
    <SettleSection sectionKey="timeline">
      <SectionHeader headline={page.headline} intro={page.intro} />
      {page.rows.map((row) => (
        <Row key={row.id} row={row} />
      ))}
      <section aria-labelledby="s_toolbox">
        <h2 id="s_toolbox">Toolbox</h2>
        <dl>
          {page.toolbox.map((group) => (
            <div key={group.name}>
              <dt>{group.name}</dt>
              <dd>{group.skills.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>
    </SettleSection>
  );
}
