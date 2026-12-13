import {
  dateEndKey,
  dateSortKey,
  parseDate,
  published,
  PROJECT_STATUSES,
  endsInNow,
  type DateOrRange,
  type Entry,
  type Photo,
} from '../contract/index.ts';
import { blocksNamed, entriesOfType, type ContentSet, type EntryItem } from './content-set.ts';
import type { Phase } from './config.ts';
import { convertProse } from './prose.ts';
import type { Finding } from './types.ts';

/**
 * Stage 2, Resolve (D-053, D-054, D-060). Turns the checked content into ONE published document
 * (`published/`): drops drafts, links entries to each other, works out the derived content (Timeline,
 * toolbox, map places, hero sub-line, exhibits, teaser) and converts prose to rich text. The result is
 * validated against the published schema before it is returned, so the build never sees a document the app
 * could not read.
 *
 * PUBLIC mode holds published content only. PREVIEW mode (local only) also holds drafts and temp values and
 * lists them in `preview`, and tolerates a draft whose reference doesn't resolve.
 */

export interface ResolveOptions {
  readonly mode: 'public' | 'preview';
  /** The site's origin, from config/site.json. */
  readonly origin: string;
  /** True when the data is fixtures (the SAMPLE DATA banner). */
  readonly sampleData: boolean;
  readonly phase: Phase;
}

export type ResolvedDocument = published.PublishedSite | published.PreviewSite;

export interface ResolveResult {
  readonly document: ResolvedDocument | undefined;
  /** Errors stop the build. Warnings (dropped Markdown) are reported. */
  readonly findings: readonly Finding[];
}

type EntryRef = published.EntryRef;
type PublishedPhoto = published.PublishedPhoto;

/** What each block name needs. One of each; one section page for every section. */
const SINGLE_BLOCKS = [
  'site-settings',
  'hero',
  'now-receipt',
  'exhibits',
  'pad-thai-ledger',
  'badminton-score-sheet',
  'contact-links',
  'toolbox-order',
  'skills-list',
  'tags-list',
] as const;
const SECTIONS_NEEDED = [
  'home',
  'workbench',
  'timeline',
  'beyond-work',
  'whats-next',
  'not-found',
] as const;

// --- small helpers ------------------------------------------------------------------------------

/** A copy of an object without its undefined values (an absent optional value is left out, never null). */
function compact<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

function photo(source: Photo): PublishedPhoto {
  return compact({
    url: source.url,
    alt: source.alt,
    decorative: source.decorative === true,
    caption: source.caption,
  });
}

interface SortKey {
  readonly end: number;
  readonly start: number;
}

function sortKey(date: DateOrRange): SortKey {
  const toKey = (text: string, end: boolean): number => {
    const parsed = parseDate(text);
    return parsed === undefined ? 0 : end ? dateEndKey(parsed) : dateSortKey(parsed);
  };
  if (typeof date === 'string') return { end: toKey(date, true), start: toKey(date, false) };
  return {
    end: date.end === 'now' ? Number.POSITIVE_INFINITY : toKey(date.end, true),
    start: toKey(date.start, false),
  };
}

/** Newest first, "now" first; then the later start; then the ID, so the order never depends on file order. */
function newestFirst<T extends { id: string; date: DateOrRange }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    const ka = sortKey(a.date);
    const kb = sortKey(b.date);
    if (ka.end !== kb.end) return ka.end > kb.end ? -1 : 1;
    if (ka.start !== kb.start) return ka.start > kb.start ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

// --- the resolver ---------------------------------------------------------------------------------

export function resolveContent(set: ContentSet, options: ResolveOptions): ResolveResult {
  const findings: Finding[] = [];
  const error = (code: string, message: string, file?: string, path?: (string | number)[]) =>
    findings.push({
      code,
      severity: 'error',
      message,
      ...(file ? { file } : {}),
      ...(path ? { path } : {}),
    });
  const preview = options.mode === 'preview';

  // 1. Every block the site needs is there exactly once.
  for (const name of SINGLE_BLOCKS) {
    const found = blocksNamed(set, name);
    if (found.length === 0) {
      error(
        'PIPELINE-MISSING-BLOCK',
        `The "${name}" block is missing. The site needs exactly one.`,
      );
    } else if (found.length > 1) {
      error(
        'PIPELINE-DUPLICATE-BLOCK',
        `The "${name}" block is written ${found.length} times (${found.map((f) => f.file).join(', ')}). The site needs exactly one.`,
        found[1]?.file,
      );
    }
  }
  const sectionBlocks = blocksNamed(set, 'section-page');
  for (const section of SECTIONS_NEEDED) {
    const found = sectionBlocks.filter((item) => item.block.section === section);
    if (found.length === 0) {
      error('PIPELINE-MISSING-BLOCK', `The section-page block for "${section}" is missing.`);
    } else if (found.length > 1) {
      error(
        'PIPELINE-DUPLICATE-BLOCK',
        `The section-page block for "${section}" is written ${found.length} times.`,
        found[1]?.file,
      );
    }
  }
  if (findings.length > 0) return { document: undefined, findings };

  // 2. What is included. Published entries; in a preview also drafts.
  const included = set.entries.filter((item) => preview || item.entry.state === 'published');
  const byId = new Map<string, EntryItem>();
  for (const item of included) if (!byId.has(item.entry.id)) byId.set(item.entry.id, item);

  // Temp markers: never in public data (the check already blocks them; this is the guard that says so).
  const tempFlags: { target: string; fields: string[] }[] = [];
  for (const item of included) {
    if (item.entry.temp.length > 0) {
      if (preview) tempFlags.push({ target: item.entry.id, fields: [...item.entry.temp] });
      else {
        error(
          'PIPELINE-TEMP-IN-PUBLIC',
          `"${item.entry.id}" has temp markers and cannot be published.`,
          item.file,
          ['temp'],
        );
      }
    }
  }
  for (const { block, file } of set.blocks) {
    if (block.temp.length > 0) {
      const target = block.block === 'section-page' ? `section-page:${block.section}` : block.block;
      if (preview) tempFlags.push({ target, fields: [...block.temp] });
      else
        error(
          'PIPELINE-TEMP-IN-PUBLIC',
          `The ${target} block has temp markers and cannot be published.`,
          file,
          ['temp'],
        );
    }
  }

  // 3. References.
  const titleOf = (item: EntryItem): string => {
    const { entry } = item;
    if (entry.type === 'build-log-entry') return entry.title ?? `Build log entry, ${entry.date}`;
    return entry.title;
  };
  const hrefOf = (item: EntryItem): string =>
    published.entryHref(item.entry.type, item.entry.id, item.projectId);
  const refFor = (id: string, from: EntryItem, path: (string | number)[]): EntryRef | undefined => {
    const item = byId.get(id);
    if (item === undefined) {
      // A draft in a preview may point at something that doesn't exist yet. In public data it is an error
      // (the check blocks it first; this is the guard).
      const fromDraft = from.entry.state !== 'published';
      if (!(preview && fromDraft)) {
        error(
          'REF-UNRESOLVED',
          `"${from.entry.id}" refers to "${id}", which is not in the data.`,
          from.file,
          path,
        );
      }
      return undefined;
    }
    return { id, type: item.entry.type, title: titleOf(item), href: hrefOf(item) };
  };
  const refs = (ids: readonly string[], from: EntryItem, field: string): EntryRef[] =>
    ids.flatMap((id, index) => {
      const ref = refFor(id, from, [field, index]);
      return ref ? [ref] : [];
    });

  // 4. Prose.
  const proseOf = (
    item: EntryItem,
    field: string,
    required: boolean,
  ): published.RichText | undefined => {
    const text = (item.entry as unknown as Record<string, unknown>)[field];
    if (typeof text !== 'string' || text.length === 0) return undefined;
    const result = convertProse(text);
    for (const finding of result.findings) {
      if (finding.severity === 'warning')
        findings.push({ ...finding, file: item.file, path: [field] });
    }
    if (result.blocks.length === 0) {
      if (required) {
        error(
          'STRUCT-REQUIRED-FIELD',
          `The "${field}" text of "${item.entry.id}" has nothing left after comments and unsupported parts are removed.`,
          item.file,
          [field],
        );
      }
      return undefined;
    }
    return result.blocks;
  };
  const requiredProse = (item: EntryItem, field: string): published.RichText =>
    proseOf(item, field, true) ?? [];

  // 5. Shared pieces of an entry.
  const light = (entry: Entry) => ({
    skills: [...entry.skills],
    tags: [...entry.tags],
    links: entry.links.map((link) => ({ label: link.label, url: link.url })),
  });
  const full = (item: EntryItem) => ({
    ...light(item.entry),
    related: refs(item.entry.related, item, 'related'),
  });
  const identity = (item: EntryItem) => ({
    type: item.entry.type,
    id: item.entry.id,
    href: hrefOf(item),
  });
  const anchored = (item: EntryItem) => ({ ...identity(item), anchor: item.entry.id });

  // 6. Entries.
  const visible = <T extends Entry['type']>(type: T) =>
    entriesOfType({ entries: included, blocks: [] }, type);

  const caseStudyOf = (
    item: EntryItem & { entry: Extract<Entry, { type: 'case-study' }> },
  ): published.CaseStudy => {
    const { entry } = item;
    return compact({
      ...anchored(item),
      type: 'case-study' as const,
      title: entry.title,
      summary: entry.summary,
      outcome: entry.outcome,
      date: entry.date,
      cover: entry.cover ? photo(entry.cover) : undefined,
      problem: requiredProse(item, 'problem'),
      myPart: requiredProse(item, 'myPart'),
      constraints: requiredProse(item, 'constraints'),
      outcomeDetail: requiredProse(item, 'outcomeDetail'),
      whatIdDoDifferently: requiredProse(item, 'whatIdDoDifferently'),
      diagram: entry.diagram
        ? { url: entry.diagram.url, description: entry.diagram.description }
        : undefined,
      ...full(item),
    });
  };

  const roleRow = (
    item: EntryItem & { entry: Extract<Entry, { type: 'role' }> },
  ): published.RoleRow => {
    const { entry } = item;
    const caseStudies = visible('case-study').filter((cs) => cs.entry.role === entry.id);
    const listed = entry.caseStudies.flatMap((id) =>
      caseStudies.filter((cs) => cs.entry.id === id),
    );
    const listedIds = new Set(listed.map((cs) => cs.entry.id));
    // A case study that belongs to the role but isn't in its list still shows, after the listed ones.
    const unlisted = caseStudies
      .filter((cs) => !listedIds.has(cs.entry.id))
      .sort((a, b) => (a.entry.id < b.entry.id ? -1 : 1));
    return {
      ...anchored(item),
      type: 'role',
      track: 'work',
      title: entry.title,
      company: entry.company,
      summary: entry.summary,
      place: entry.place,
      date: entry.date,
      caseStudies: [...listed, ...unlisted].map(caseStudyOf),
      ...full(item),
    };
  };

  const educationRow = (
    item: EntryItem & { entry: Extract<Entry, { type: 'education' }> },
  ): published.EducationRow => {
    const { entry } = item;
    return compact({
      ...anchored(item),
      type: 'education' as const,
      track: 'school' as const,
      title: entry.title,
      institution: entry.institution,
      summary: entry.summary,
      place: entry.place,
      date: entry.date,
      cgpa: entry.cgpa,
      highlights: entry.highlights.map((highlight, index) =>
        compact({
          text: highlight.text,
          entry: highlight.entry
            ? refFor(highlight.entry, item, ['highlights', index, 'entry'])
            : undefined,
        }),
      ),
      ...full(item),
    });
  };

  const momentRow = (
    item: EntryItem & { entry: Extract<Entry, { type: 'moment' }> },
  ): published.MomentRow => {
    const { entry } = item;
    return compact({
      ...anchored(item),
      type: 'moment' as const,
      track: entry.track,
      title: entry.title,
      summary: entry.summary,
      date: entry.date,
      place: entry.place,
      ...full(item),
    });
  };

  const projectCard = (
    item: EntryItem & { entry: Extract<Entry, { type: 'project' }> },
  ): published.ProjectCard => {
    const { entry } = item;
    return compact({
      ...identity(item),
      type: 'project' as const,
      title: entry.title,
      summary: entry.summary,
      status: entry.status,
      date: entry.date,
      cover: entry.cover ? photo(entry.cover) : undefined,
      featured: entry.featured,
      builtWhileLearning: entry.builtWhileLearning,
      addedNote: entry.addedNote,
      progress: entry.progress,
      causeOfDeath: entry.causeOfDeath,
      ...light(entry),
    });
  };

  const projectRow = (
    item: EntryItem & { entry: Extract<Entry, { type: 'project' }> },
  ): published.ProjectRow => {
    const { entry } = item;
    return {
      ...identity(item),
      type: 'project',
      track: 'builds',
      title: entry.title,
      summary: entry.summary,
      status: entry.status,
      date: entry.date,
      ...light(entry),
    };
  };

  const buildLogOf = (projectId: string): published.BuildLogItem[] => {
    const logs = visible('build-log-entry').filter((log) => log.projectId === projectId);
    return newestFirst(logs.map((log) => ({ id: log.entry.id, date: log.entry.date, log }))).map(
      ({ log }) => {
        const { entry } = log;
        return compact({
          ...anchored(log),
          type: 'build-log-entry' as const,
          title: entry.title,
          date: entry.date,
          changed: requiredProse(log, 'changed'),
          next: proseOf(log, 'next', false),
          photos: entry.photos.map(photo),
          ...full(log),
        });
      },
    );
  };

  const tripCard = (
    item: EntryItem & { entry: Extract<Entry, { type: 'trip' }> },
  ): published.TripCard => {
    const { entry } = item;
    return {
      ...identity(item),
      type: 'trip',
      title: entry.title,
      summary: entry.summary,
      date: entry.date,
      cover: photo(entry.cover),
      places: entry.places.map((place) => ({ name: place.name, country: place.country })),
      tags: [...entry.tags],
    };
  };

  const tripRow = (
    item: EntryItem & { entry: Extract<Entry, { type: 'trip' }> },
  ): published.TripRow => {
    const { entry } = item;
    return {
      ...identity(item),
      type: 'trip',
      track: 'travel',
      title: entry.title,
      summary: entry.summary,
      date: entry.date,
      places: entry.places.map((place) => ({ name: place.name, country: place.country })),
      tags: [...entry.tags],
    };
  };

  const ticketItem = (
    item: EntryItem & { entry: Extract<Entry, { type: 'ticket' }> },
  ): published.TicketItem => {
    const { entry } = item;
    return compact({
      ...anchored(item),
      type: 'ticket' as const,
      number: entry.number,
      title: entry.title,
      summary: entry.summary,
      date: entry.date,
      quest: entry.quest,
      status: entry.status,
      priority: entry.priority,
      closedBy: entry.closedBy ? refFor(entry.closedBy, item, ['closedBy']) : undefined,
      closedDate: entry.closedDate,
      ...full(item),
    });
  };

  // 7. Blocks.
  const one = <N extends (typeof SINGLE_BLOCKS)[number]>(name: N) =>
    blocksNamed(set, name)[0]!.block;
  const settings = one('site-settings');
  const hero = one('hero');
  const nowReceipt = one('now-receipt');
  const exhibits = one('exhibits');
  const ledger = one('pad-thai-ledger');
  const scoreSheet = one('badminton-score-sheet');
  const contact = one('contact-links');
  const toolboxOrder = one('toolbox-order');
  const skillsList = one('skills-list');
  const section = (name: (typeof SECTIONS_NEEDED)[number]) =>
    sectionBlocks.find((item) => item.block.section === name)!.block;

  const meta = (name: published.SectionId) => {
    const block = section(name);
    return {
      path: published.SECTION_PATHS[name],
      title: block.headline,
      description: block.searchDescription,
    };
  };
  const copy = (name: (typeof SECTIONS_NEEDED)[number]) => ({
    headline: section(name).headline,
    intro: section(name).intro,
  });

  // 8. Timeline rows and the derived values.
  const roles = visible('role');
  const timelineRows: published.TimelineRow[] = newestFirst<{
    id: string;
    date: DateOrRange;
    row: published.TimelineRow;
  }>([
    ...roles.map((item) => ({
      id: item.entry.id,
      date: item.entry.date as DateOrRange,
      row: roleRow(item),
    })),
    ...visible('education').map((item) => ({
      id: item.entry.id,
      date: item.entry.date as DateOrRange,
      row: educationRow(item),
    })),
    ...visible('project').map((item) => ({
      id: item.entry.id,
      date: item.entry.date as DateOrRange,
      row: projectRow(item),
    })),
    ...visible('trip').map((item) => ({
      id: item.entry.id,
      date: item.entry.date as DateOrRange,
      row: tripRow(item),
    })),
    ...visible('moment').map((item) => ({
      id: item.entry.id,
      date: item.entry.date as DateOrRange,
      row: momentRow(item),
    })),
  ]).map((item) => item.row);

  // Toolbox (FR-TL-05): the skills on the included entries, in the order and grouping the block sets.
  const usedSkills = new Set(included.flatMap((item) => item.entry.skills));
  const grouped = new Set<string>();
  const toolbox: published.ToolboxGroup[] = [];
  for (const group of toolboxOrder.groups) {
    const skills = group.skills.filter((name) => usedSkills.has(name));
    skills.forEach((name) => grouped.add(name));
    if (skills.length > 0) toolbox.push({ name: group.name, skills });
  }
  const ungrouped = skillsList.skills.filter((name) => usedSkills.has(name) && !grouped.has(name));
  if (ungrouped.length > 0) toolbox.push({ name: 'Other', skills: ungrouped });

  // Hero sub-line (FR-HOME-01): the role that ends in "now".
  const nowRole = newestFirst(
    roles
      .filter((item) => endsInNow(item.entry.date))
      .map((item) => ({ id: item.entry.id, date: item.entry.date as DateOrRange, item })),
  )[0]?.item;
  const subLine = compact({
    name: settings.ownerName,
    role: nowRole?.entry.title,
    company: nowRole?.entry.company,
    place: nowRole?.entry.place,
  });

  // Exhibits (FR-HOME-02).
  const exhibit = (slot: 'work' | 'project' | 'academic'): published.Exhibit | undefined => {
    const wanted = exhibits.slots[slot];
    const item = byId.get(wanted.entry);
    if (item === undefined) {
      error(
        'REF-UNRESOLVED',
        `The ${slot} exhibit links to "${wanted.entry}", which is not in the data.`,
      );
      return undefined;
    }
    const date = (item.entry as { date?: DateOrRange }).date;
    return {
      headline: wanted.headline,
      keyResult: wanted.keyResult,
      entry: compact({
        id: item.entry.id,
        type: item.entry.type,
        title: titleOf(item),
        date,
        href: hrefOf(item),
      }),
    };
  };

  // Teaser (FR-HOME-04): the first of the Timeline rows.
  const teaser = timelineRows.slice(0, 3).map((row) =>
    compact({
      type: row.type as published.TeaserItem['type'],
      id: row.id,
      track: row.track,
      title: row.title,
      summary: row.summary,
      date: row.date,
      href: row.href,
    }),
  );

  // Workbench (FR-WB-01).
  const projects = visible('project');
  const shelfItems = PROJECT_STATUSES.map((status) => ({
    status,
    items: newestFirst(
      projects
        .filter((p) => p.entry.status === status)
        .map((p) => ({ id: p.entry.id, date: p.entry.date as DateOrRange, p })),
    ).map(({ p }) => p),
  }));
  const shelves: published.Shelf[] = shelfItems
    .filter((shelf) => shelf.items.length > 0)
    .map((shelf) => ({ status: shelf.status, projects: shelf.items.map(projectCard) }));
  /** Project pages follow the shelves, so the sitemap order is the Workbench's order. */
  const projectsInOrder = shelfItems.flatMap((shelf) => shelf.items);
  const featuredItem =
    projects.find((p) => p.entry.featured && p.entry.state === 'published') ??
    projects.find((p) => p.entry.featured);
  if (featuredItem === undefined) {
    error(
      'SITE-FEATURED-PROJECT',
      'No project is featured, so the Workbench has nothing to put first.',
    );
  }

  // Beyond Work (FR-BW-01 to FR-BW-03).
  const trips = newestFirst(
    visible('trip').map((t) => ({ id: t.entry.id, date: t.entry.date as DateOrRange, t })),
  ).map(({ t }) => t);
  const places: published.MapPlace[] = [{ name: settings.homeLocation, home: true, trips: [] }];
  const seenPlaces = new Map<string, published.MapPlace>();
  for (const trip of trips) {
    for (const place of trip.entry.places) {
      const key = `${place.name.toLowerCase()}|${place.country.toLowerCase()}`;
      let mapPlace = seenPlaces.get(key);
      if (mapPlace === undefined) {
        mapPlace = { name: place.name, country: place.country, home: false, trips: [] };
        seenPlaces.set(key, mapPlace);
        places.push(mapPlace);
      }
      if (!mapPlace.trips.some((ref) => ref.id === trip.entry.id)) {
        mapPlace.trips.push({
          id: trip.entry.id,
          type: 'trip',
          title: trip.entry.title,
          href: hrefOf(trip),
        });
      }
    }
  }

  const tickets = [...visible('ticket')].sort((a, b) => a.entry.number - b.entry.number);

  if (findings.some((finding) => finding.severity === 'error') || featuredItem === undefined) {
    return { document: undefined, findings };
  }

  const exhibitWork = exhibit('work');
  const exhibitProject = exhibit('project');
  const exhibitAcademic = exhibit('academic');
  if (!exhibitWork || !exhibitProject || !exhibitAcademic) return { document: undefined, findings };

  // 9. Assemble.
  const sections = {
    home: meta('home'),
    workbench: meta('workbench'),
    timeline: meta('timeline'),
    'beyond-work': meta('beyond-work'),
    'whats-next': meta('whats-next'),
  };
  const featuredCard = projectCard(
    featuredItem as EntryItem & { entry: Extract<Entry, { type: 'project' }> },
  );

  const body = {
    schemaVersion: published.PUBLISHED_SCHEMA_VERSION,
    site: {
      ownerName: settings.ownerName,
      siteTitle: settings.siteTitle,
      siteDescription: settings.siteDescription,
      resumeUrl: settings.resumeUrl,
      previewImage: photo(settings.previewImage),
      homeLocation: settings.homeLocation,
      contact: {
        email: contact.email,
        linkedin: contact.linkedin,
        github: contact.github,
        leetcode: contact.leetcode,
      },
    },
    sections,
    pages: {
      home: {
        meta: sections.home,
        ...copy('home'),
        hero: { identityLine: hero.identityLine, photo: photo(hero.photo), subLine },
        exhibits: { work: exhibitWork, project: exhibitProject, academic: exhibitAcademic },
        teaser,
        now: nowReceipt.lines.map((line) => ({ label: line.label, text: line.text })),
      },
      workbench: {
        meta: sections.workbench,
        ...copy('workbench'),
        shelves,
        featured: { project: featuredCard, buildLog: buildLogOf(featuredItem.entry.id) },
      },
      timeline: { meta: sections.timeline, ...copy('timeline'), rows: timelineRows, toolbox },
      'beyond-work': {
        meta: sections['beyond-work'],
        ...copy('beyond-work'),
        trips: trips.map(tripCard),
        places,
        padThaiLedger: ledger.rows.map((row) => ({ label: row.label, value: row.value })),
        badmintonScoreSheet: scoreSheet.rows.map((row) => ({ label: row.label, value: row.value })),
      },
      'whats-next': {
        meta: sections['whats-next'],
        ...copy('whats-next'),
        tickets: tickets.map(ticketItem),
      },
    },
    notFound: {
      headline: section('not-found').headline,
      intro: section('not-found').intro,
      searchDescription: section('not-found').searchDescription,
    },
    projects: projectsInOrder.map((item): published.ProjectPage => ({
      meta: {
        path: published.projectPath(item.entry.id),
        title: item.entry.title,
        description: item.entry.summary,
      },
      project: projectCard(item),
      whyIBuiltIt: requiredProse(item, 'whyIBuiltIt'),
      lessons: requiredProse(item, 'lessons'),
      photos: item.entry.photos.map(photo),
      buildLog: buildLogOf(item.entry.id),
      related: refs(item.entry.related, item, 'related'),
    })),
    trips: trips.map((item): published.TripPage => ({
      meta: {
        path: published.tripPath(item.entry.id),
        title: item.entry.title,
        description: item.entry.summary,
      },
      trip: tripCard(item),
      story: requiredProse(item, 'story'),
      fieldNotes: [...item.entry.fieldNotes],
      photos: item.entry.photos.map(photo),
      skills: [...item.entry.skills],
      links: item.entry.links.map((link) => ({ label: link.label, url: link.url })),
      related: refs(item.entry.related, item, 'related'),
    })),
  };

  if (findings.some((finding) => finding.severity === 'error'))
    return { document: undefined, findings };

  const build = {
    mode: options.mode,
    origin: options.origin,
    sampleData: options.sampleData,
    phase: options.phase,
  };
  const candidate = preview
    ? {
        build,
        ...body,
        preview: {
          drafts: included
            .filter((item) => item.entry.state !== 'published')
            .map((item) => item.entry.id),
          temp: tempFlags,
        },
      }
    : { build, ...body };

  // 10. The document must be exactly the shape the app reads.
  const parsed = preview
    ? published.previewSiteSchema.safeParse(candidate)
    : published.publishedSiteSchema.safeParse(candidate);
  if (!parsed.success) {
    for (const issue of parsed.error.issues.slice(0, 20)) {
      error(
        'PIPELINE-OUTPUT-SHAPE',
        `The resolved data does not fit the published shape: ${issue.message}`,
        undefined,
        issue.path.filter((part): part is string | number => typeof part !== 'symbol'),
      );
    }
    if (parsed.error.issues.length > 20) {
      error(
        'PIPELINE-OUTPUT-SHAPE',
        `…and ${parsed.error.issues.length - 20} more problems with the published shape.`,
      );
    }
    return { document: undefined, findings };
  }
  return { document: parsed.data, findings };
}
