import type { ProjectCard } from '@/contract/published/index.ts';
import { Photo } from '@/design-system/photo/index.ts';
import { Collections } from '../collections/index.ts';
import { PHOTO_RATIOS, STATUS_LABELS, formatDate } from '../format.ts';

/**
 * A project's shared facts (status, date, cover, "added" note, progress, cause of death, stack, links). Used on
 * the Workbench (a shelf card, and the featured project) and at the top of the project page, under whichever
 * heading the page puts above it.
 */
export function ProjectFacts({ project }: Readonly<{ project: ProjectCard }>) {
  return (
    <>
      {project.cover !== undefined && (
        <Photo
          url={project.cover.url}
          alt={project.cover.alt}
          decorative={project.cover.decorative}
          caption={project.cover.caption}
          aspectRatio={PHOTO_RATIOS.projectCover}
        />
      )}
      <p>{project.summary}</p>
      <p>
        {STATUS_LABELS[project.status]} · {formatDate(project.date)}
        {project.progress !== undefined && ` · ${project.progress}% done`}
      </p>
      {project.builtWhileLearning && project.addedNote !== undefined && (
        <p>Built while learning. What I added: {project.addedNote}</p>
      )}
      {project.causeOfDeath !== undefined && (
        <p>Why it&apos;s in the drawer: {project.causeOfDeath}</p>
      )}
      <Collections skills={project.skills} tags={project.tags} links={project.links} />
    </>
  );
}
