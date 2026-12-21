import {
  entryHref,
  projectCardSchema,
  projectPageSchema,
  type BuildLogItem,
  type ProjectCard,
  type ProjectPage,
} from '@/contract/published/index.ts';
import { buildLogItem } from './build-log-entry.ts';
import { checked, paragraph, samplePhoto, type BuilderOptions } from './shared.ts';

/** A published project card: a final cut by default. Its address follows its id unless overridden. */
export function projectCard(
  overrides: Partial<ProjectCard> = {},
  options: BuilderOptions = {},
): ProjectCard {
  const id = overrides.id ?? 'sample-project';
  return checked(
    'projectCard',
    projectCardSchema,
    {
      type: 'project',
      id,
      href: entryHref('project', id),
      title: 'Sample project',
      summary: 'A synthetic pitch for a sample project.',
      status: 'final-cut',
      date: { start: '2024-03', end: '2024-08' },
      cover: samplePhoto(1, { url: 'https://example.com/sample-media/project-cover.jpg' }),
      featured: false,
      builtWhileLearning: false,
      skills: ['Sample Skill A'],
      tags: ['sample tag'],
      links: [{ label: 'Sample repository', url: 'https://example.com/sample-repo' }],
      ...overrides,
    },
    options,
  );
}

/**
 * A published project page. `project` takes overrides for the card (the page's address and title follow the
 * card's id and title); the build log defaults to one entry on this project, newest first as the contract
 * requires.
 */
export function projectPage(
  overrides: Partial<Omit<ProjectPage, 'project'>> & {
    readonly project?: Partial<ProjectCard>;
  } = {},
  options: BuilderOptions = {},
): ProjectPage {
  const { project: cardOverrides, ...pageOverrides } = overrides;
  const project = projectCard(cardOverrides, options);
  const buildLog: BuildLogItem[] = pageOverrides.buildLog ?? [
    buildLogItem({}, { ...options, projectId: project.id }),
  ];
  return checked(
    'projectPage',
    projectPageSchema,
    {
      meta: {
        path: entryHref('project', project.id),
        title: project.title,
        description: project.summary,
      },
      whyIBuiltIt: paragraph('A synthetic reason for building the sample project.'),
      lessons: paragraph('A synthetic lesson from the sample project.'),
      photos: [samplePhoto(1), samplePhoto(2)],
      related: [],
      ...pageOverrides,
      project,
      buildLog,
    },
    options,
  );
}
