import { endsInNow, type Entry } from '../contract/index.ts';
import { blocksNamed, entriesOfType, type ContentSet, type EntryItem } from './content-set.ts';
import { describeMatch, findPhoneLike, hasPhoneSchemeInText, isPhoneScheme } from './phone.ts';
import { photoAddressesOf, publishedTextOf } from './published-text.ts';
import { plainTextOf } from './prose.ts';
import type { Finding } from './types.ts';

/**
 * The nine cross-entry rules of content-model.md §7 that need every file together (T5 owns them), plus the
 * phone check, which reads published text: ID-DUPLICATE, REF-UNRESOLVED, REF-DRAFT, SITE-FEATURED-PROJECT,
 * SITE-ROLE-NOW, LIST-NOT-IN-LIST, SAFE-PHONE-LIKE, WARN-ROLE-CASE-STUDY-COUNT, WARN-ROLE-DRAFT-CASE-STUDIES.
 *
 * Drafts never ship, so a draft is not checked against the rules about published content (references, lists,
 * the phone check). A draft's ID still counts for ID-DUPLICATE ("anywhere").
 */

type EntryType = Entry['type'];

const isPublished = (item: EntryItem): boolean => item.entry.state === 'published';

/** What a reference may point at: any entry, or one type of entry. */
type Target = EntryType | 'any';

interface Reference {
  readonly from: string;
  readonly file: string;
  readonly path: readonly (string | number)[];
  readonly id: string;
  readonly target: Target;
  /** What the reference is, for messages: "closed-by", "related", "its role". */
  readonly kind: string;
}

const TYPE_LABEL: Record<EntryType, string> = {
  role: 'role',
  'case-study': 'case study',
  education: 'education entry',
  project: 'project',
  'build-log-entry': 'build-log entry',
  trip: 'trip',
  ticket: 'ticket',
  moment: 'moment',
};

function describeTarget(target: Target): string {
  return target === 'any' ? 'entry' : TYPE_LABEL[target];
}

/** The references one published entry makes to other entries. */
function referencesOf(item: EntryItem): Reference[] {
  const { entry, file } = item;
  const refs: Reference[] = [];
  const add = (path: (string | number)[], id: string, target: Target, kind: string) =>
    refs.push({ from: entry.id, file, path, id, target, kind });

  entry.related.forEach((id, index) => add(['related', index], id, 'any', 'related entry'));
  switch (entry.type) {
    case 'role':
      entry.caseStudies.forEach((id, index) =>
        add(['caseStudies', index], id, 'case-study', 'case study'),
      );
      break;
    case 'case-study':
      add(['role'], entry.role, 'role', 'role');
      break;
    case 'education':
      entry.highlights.forEach((highlight, index) => {
        if (highlight.entry !== undefined) {
          add(['highlights', index, 'entry'], highlight.entry, 'any', 'highlight link');
        }
      });
      break;
    case 'ticket':
      if (entry.closedBy !== undefined) add(['closedBy'], entry.closedBy, 'any', 'closed-by entry');
      break;
    default:
      break;
  }
  return refs;
}

function idDuplicates(set: ContentSet): Finding[] {
  const first = new Map<string, EntryItem>();
  const findings: Finding[] = [];
  for (const item of set.entries) {
    const earlier = first.get(item.entry.id);
    if (earlier === undefined) {
      first.set(item.entry.id, item);
    } else {
      findings.push({
        code: 'ID-DUPLICATE',
        severity: 'error',
        message: `The ID "${item.entry.id}" is already used by another entry (in ${earlier.file}). Every ID is unique across all content, including build-log entries.`,
        file: item.file,
        path: ['id'],
      });
    }
  }
  return findings;
}

function references(set: ContentSet): Finding[] {
  const byId = new Map<string, EntryItem>();
  for (const item of set.entries) if (!byId.has(item.entry.id)) byId.set(item.entry.id, item);
  const findings: Finding[] = [];

  const check = (ref: Reference) => {
    const target = byId.get(ref.id);
    if (target === undefined || (ref.target !== 'any' && target.entry.type !== ref.target)) {
      findings.push({
        code: 'REF-UNRESOLVED',
        severity: 'error',
        message:
          target === undefined
            ? `"${ref.from}" has a ${ref.kind} "${ref.id}", but no ${describeTarget(ref.target)} has that ID.`
            : `"${ref.from}" has a ${ref.kind} "${ref.id}", which is a ${describeTarget(target.entry.type)}, not a ${describeTarget(ref.target)}.`,
        file: ref.file,
        path: ref.path,
      });
      return;
    }
    if (target.entry.state !== 'published') {
      findings.push({
        code: 'REF-DRAFT',
        severity: 'error',
        message: `Published "${ref.from}" has a ${ref.kind} "${ref.id}", which is a draft. Publish it, or remove the reference.`,
        file: ref.file,
        path: ref.path,
      });
    }
  };

  for (const item of set.entries) {
    if (!isPublished(item)) continue;
    for (const ref of referencesOf(item)) {
      // A role listing a draft case study is a warning (they stay hidden), not a REF-DRAFT error.
      if (item.entry.type === 'role' && ref.target === 'case-study') {
        const target = byId.get(ref.id);
        if (target !== undefined && target.entry.type === 'case-study') {
          if (target.entry.state === 'published' && target.entry.role !== item.entry.id) {
            findings.push({
              code: 'REF-UNRESOLVED',
              severity: 'error',
              message: `Role "${item.entry.id}" lists case study "${ref.id}", but that case study belongs to "${target.entry.role}".`,
              file: ref.file,
              path: ref.path,
            });
          }
          continue;
        }
      }
      check(ref);
    }
    // A published build-log entry needs a published project (§4.3).
    if (item.entry.type === 'build-log-entry' && item.projectId !== undefined) {
      const project = byId.get(item.projectId);
      if (project !== undefined && project.entry.state !== 'published') {
        findings.push({
          code: 'REF-DRAFT',
          severity: 'error',
          message: `Published build-log entry "${item.entry.id}" is inside the draft project "${item.projectId}". Publish the project, or make the build-log entry a draft.`,
          file: item.file,
          path: ['state'],
        });
      }
    }
  }

  // The exhibit slots (a block: always published).
  for (const { block, file } of blocksNamed(set, 'exhibits')) {
    for (const slot of ['work', 'project', 'academic'] as const) {
      check({
        from: `exhibit ${slot}`,
        file,
        path: ['slots', slot, 'entry'],
        id: block.slots[slot].entry,
        target: 'any',
        kind: 'linked entry',
      });
    }
  }
  return findings;
}

function wholeSite(set: ContentSet): Finding[] {
  const findings: Finding[] = [];
  const featured = entriesOfType(set, 'project').filter(
    ({ entry }) => entry.state === 'published' && entry.featured,
  );
  if (featured.length !== 1) {
    findings.push({
      code: 'SITE-FEATURED-PROJECT',
      severity: 'error',
      message:
        featured.length === 0
          ? 'No published project is featured. Exactly one published project must be.'
          : `${featured.length} published projects are featured (${featured.map((p) => `"${p.entry.id}"`).join(', ')}). Exactly one must be.`,
      ...(featured[0] ? { file: featured[0].file, path: ['featured'] } : {}),
    });
  }
  const now = entriesOfType(set, 'role').filter(
    ({ entry }) => entry.state === 'published' && endsInNow(entry.date),
  );
  if (now.length > 1) {
    findings.push({
      code: 'SITE-ROLE-NOW',
      severity: 'error',
      message: `${now.length} published roles end in "now" (${now.map((r) => `"${r.entry.id}"`).join(', ')}). At most one may.`,
      file: now[1]?.file,
      path: ['date', 'end'],
    });
  }
  return findings;
}

function lists(set: ContentSet): Finding[] {
  const skills = new Set(blocksNamed(set, 'skills-list').flatMap(({ block }) => block.skills));
  const tags = new Set(blocksNamed(set, 'tags-list').flatMap(({ block }) => block.tags));
  const findings: Finding[] = [];
  const notListed = (
    kind: string,
    name: string,
    owner: string,
    file: string,
    path: (string | number)[],
  ) =>
    findings.push({
      code: 'LIST-NOT-IN-LIST',
      severity: 'error',
      message: `${owner} uses the ${kind} "${name}", which is not in the shared ${kind}s list.`,
      file,
      path,
    });
  for (const item of set.entries) {
    if (!isPublished(item)) continue;
    item.entry.skills.forEach((name, index) => {
      if (!skills.has(name))
        notListed('skill', name, `"${item.entry.id}"`, item.file, ['skills', index]);
    });
    item.entry.tags.forEach((name, index) => {
      if (!tags.has(name)) notListed('tag', name, `"${item.entry.id}"`, item.file, ['tags', index]);
    });
  }
  for (const { block, file } of blocksNamed(set, 'toolbox-order')) {
    block.groups.forEach((group, groupIndex) =>
      group.skills.forEach((name, index) => {
        if (!skills.has(name)) {
          notListed('skill', name, `The toolbox group "${group.name}"`, file, [
            'groups',
            groupIndex,
            'skills',
            index,
          ]);
        }
      }),
    );
  }
  return findings;
}

/** Roles: the 2 to 4 case-study guideline, and draft case studies a role lists. */
function roleWarnings(set: ContentSet): Finding[] {
  const byId = new Map<string, EntryItem>();
  for (const item of set.entries) if (!byId.has(item.entry.id)) byId.set(item.entry.id, item);
  const findings: Finding[] = [];
  for (const { entry: role, file } of entriesOfType(set, 'role')) {
    if (role.state !== 'published') continue;
    const listed = role.caseStudies
      .map((id) => byId.get(id))
      .filter((item): item is EntryItem => item?.entry.type === 'case-study');
    const published = listed.filter(isPublished);
    const drafts = listed.filter((item) => !isPublished(item));
    if (published.length < 2 || published.length > 4) {
      findings.push({
        code: 'WARN-ROLE-CASE-STUDY-COUNT',
        severity: 'warning',
        message: `Role "${role.id}" shows ${published.length} published case ${published.length === 1 ? 'study' : 'studies'}. The guideline is 2 to 4.`,
        file,
        path: ['caseStudies'],
      });
    }
    for (const draft of drafts) {
      findings.push({
        code: 'WARN-ROLE-DRAFT-CASE-STUDIES',
        severity: 'warning',
        message: `Role "${role.id}" lists the draft case study "${draft.entry.id}". It stays hidden until it is published.`,
        file,
        path: ['caseStudies', role.caseStudies.indexOf(draft.entry.id)],
      });
    }
  }
  return findings;
}

/** SAFE-PHONE-LIKE over everything that is published: published entries and every block. */
function phones(set: ContentSet): Finding[] {
  const exceptions = blocksNamed(set, 'site-settings').flatMap(({ block }) =>
    block.reviewedNumberExceptions.map((exception) => exception.text),
  );
  const findings: Finding[] = [];
  const scan = (record: unknown, file: string, owner: string) => {
    for (const piece of publishedTextOf(record)) {
      const flag = (what: string) =>
        findings.push({
          code: 'SAFE-PHONE-LIKE',
          severity: 'error',
          message: `${owner}: ${what}. A phone number is never published. If this is not a phone number, record it in the site settings' reviewed number exceptions.`,
          file,
          path: piece.path,
        });
      if (piece.link && isPhoneScheme(piece.text)) {
        flag('this link starts a phone call or a text message');
        continue;
      }
      if (piece.prose && hasPhoneSchemeInText(piece.text)) {
        flag('a link in this text starts a phone call or a text message');
        continue;
      }
      // The raw text, and (for prose) what a visitor reads once the Markdown markup is gone.
      // The source is read a line at a time (a list item is one line); the plain text joins what the
      // Markdown joins (a paragraph's soft line breaks) and keeps blocks apart.
      const readings = piece.prose
        ? [...piece.text.split(/\r?\n/), plainTextOf(piece.text)]
        : [piece.text];
      const reported = new Set<string>();
      for (const reading of readings) {
        for (const match of findPhoneLike(reading, exceptions)) {
          const digits = match.text.replace(/\D/g, '');
          if (reported.has(digits)) continue;
          reported.add(digits);
          flag(`${describeMatch(match)} looks like a phone number`);
        }
      }
    }
    // A photo or diagram address is published as it is, so a number in it is published too.
    for (const piece of photoAddressesOf(record)) {
      for (const match of findPhoneLike(piece.text, exceptions)) {
        findings.push({
          code: 'SAFE-PHONE-LIKE',
          severity: 'error',
          message: `${owner}: ${describeMatch(match)} in a photo address looks like a phone number. A phone number is never published. If this is not a phone number, record it in the site settings' reviewed number exceptions.`,
          file,
          path: piece.path,
        });
      }
    }
  };
  for (const item of set.entries) {
    if (isPublished(item)) scan(item.entry, item.file, `"${item.entry.id}"`);
  }
  for (const { block, file } of set.blocks) scan(block, file, `The ${block.block} block`);
  return findings;
}

/** Every cross-entry finding for a set of valid records. */
export function crossEntryFindings(set: ContentSet): Finding[] {
  return [
    ...idDuplicates(set),
    ...references(set),
    ...wholeSite(set),
    ...lists(set),
    ...phones(set),
    ...roleWarnings(set),
  ];
}
