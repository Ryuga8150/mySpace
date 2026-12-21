import { buildLogItemSchema, entryHref, type BuildLogItem } from '@/contract/published/index.ts';
import { checked, paragraph, type BuilderOptions } from './shared.ts';

/**
 * A published build-log entry (`BuildLogItem`): dated to the day, anchored on its project's page. Its anchor
 * and address follow its id and its project unless overridden.
 */
export function buildLogItem(
  overrides: Partial<BuildLogItem> = {},
  options: BuilderOptions & { readonly projectId?: string } = {},
): BuildLogItem {
  const id = overrides.id ?? 'sample-build-log-entry';
  const projectId = options.projectId ?? 'sample-project';
  return checked(
    'buildLogItem',
    buildLogItemSchema,
    {
      type: 'build-log-entry',
      id,
      anchor: id,
      href: entryHref('build-log-entry', id, projectId),
      date: '2024-05-20',
      changed: paragraph('A synthetic note on what changed.'),
      photos: [],
      skills: [],
      tags: [],
      links: [],
      related: [],
      ...overrides,
    },
    options,
  );
}
