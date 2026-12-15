import type { WorkbenchPage } from '@/contract/published/index.ts';
import { BuildLog } from '../../_shared/build-log/index.ts';
import { ProjectFacts } from '../../_shared/project-facts/index.ts';
import { SiteLink } from '../../_shared/site-link/index.ts';
import { STATUS_LABELS } from '../../_shared/format.ts';

/** Workbench: project shelves by status, then the featured project with its build log (FR-WB-01 to FR-WB-05). */
export function WorkbenchView({ page }: Readonly<{ page: WorkbenchPage }>) {
  const { featured } = page;
  return (
    <>
      <h1>{page.headline}</h1>
      <p>{page.intro}</p>

      {page.shelves.map((shelf) => (
        <section key={shelf.status} aria-labelledby={`shelf_${shelf.status}`}>
          <h2 id={`shelf_${shelf.status}`}>{STATUS_LABELS[shelf.status]}</h2>
          {shelf.projects.map((project) => (
            <article key={project.id}>
              <h3>
                <SiteLink href={project.href}>{project.title}</SiteLink>
              </h3>
              <ProjectFacts project={project} />
            </article>
          ))}
        </section>
      ))}

      <section aria-labelledby="featured_project">
        <h2 id="featured_project">Featured project</h2>
        <article>
          <h3>
            <SiteLink href={featured.project.href}>{featured.project.title}</SiteLink>
          </h3>
          <ProjectFacts project={featured.project} />
          <h4>Build log</h4>
          <BuildLog entries={featured.buildLog} level={5} anchored={false} />
        </article>
      </section>
    </>
  );
}
