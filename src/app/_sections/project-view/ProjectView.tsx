import type { ProjectPage } from '@/contract/published/index.ts';
import { Photo } from '@/design-system/photo/index.ts';
import { SettleSection } from '../../_behaviours/settle-section/index.ts';
import { SectionHeader } from '../../_frame/section-header/index.ts';
import { RichText } from '../../_prose/rich-text/index.ts';
import { BuildLog } from '../../_shared/build-log/index.ts';
import { Collections } from '../../_shared/collections/index.ts';
import { ProjectFacts } from '../../_shared/project-facts/index.ts';
import { PHOTO_RATIOS } from '../../_shared/format.ts';

/** A project's page: facts, why it was built, lessons, photos and the build log with an anchor per entry (FR-WB-03). */
export function ProjectView({ page }: Readonly<{ page: ProjectPage }>) {
  return (
    <SettleSection sectionKey="project">
      <SectionHeader headline={page.project.title} />
      <ProjectFacts project={page.project} />

      <section aria-labelledby="s_why">
        <h2 id="s_why">Why I built it</h2>
        <RichText nodes={page.whyIBuiltIt} headingBase={3} />
      </section>

      <section aria-labelledby="s_lessons">
        <h2 id="s_lessons">Lessons</h2>
        <RichText nodes={page.lessons} headingBase={3} />
      </section>

      {page.photos.length > 0 && (
        <section aria-labelledby="project_photos">
          <h2 id="project_photos">Photos</h2>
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
      )}

      <section aria-labelledby="build_log">
        <h2 id="build_log">Build log</h2>
        <BuildLog entries={page.buildLog} level={3} anchored />
      </section>

      {page.related.length > 0 && (
        <section aria-labelledby="project_related">
          <h2 id="project_related">Related</h2>
          <Collections related={page.related} />
        </section>
      )}
    </SettleSection>
  );
}
