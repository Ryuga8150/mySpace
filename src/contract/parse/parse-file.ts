import type { Diagnostic } from '../rules/diagnostics.ts';
import type { FormatCode } from '../rules/catalogue.ts';
import { BLOCK_NAMES } from '../blocks/index.ts';
import {
  BUILD_LOG_DIRECTIVE,
  BUILD_LOG_HEADING,
  BUILD_LOG_SECTIONS,
  COLLECTION_ITEM_TYPES,
  ENTRY_FILE_GRAMMARS,
  ENTRY_FILE_TYPES,
  normaliseHeading,
  type CollectionName,
  type SectionSpec,
} from './grammar.ts';
import { parseMarkdown, sourceOf, textOf, type MdNode } from './markdown.ts';
import { parseYamlMapping } from './yaml.ts';

export type FileKind = 'entry' | 'collection' | 'block' | 'unknown';

/** A file read into plain data, ready for the schemas. Nothing here has been validated yet. */
export interface ParsedFile {
  readonly file: string;
  readonly kind: FileKind;
  /** The entry type, collection name or block name the file declares. */
  readonly name: string | undefined;
  /** The data to validate: one entry or block, or `{ collection, items }`. */
  readonly data: Record<string, unknown> | undefined;
  /** Problems with reading the file itself (FORMAT codes). */
  readonly diagnostics: readonly Diagnostic[];
}

type Path = readonly (string | number)[];

const BUILD_LOG_HEADING_DEPTH = 3;

class Reader {
  readonly diagnostics: Diagnostic[] = [];
  readonly file: string;
  readonly source: string;

  constructor(file: string, source: string) {
    this.file = file;
    this.source = source;
  }

  report(code: FormatCode, message: string, path: Path = []): void {
    this.diagnostics.push({ code, severity: 'error', message, file: this.file, path });
  }
}

/** Prose with no HTML comments in it: a comment is a note to the author, not content. */
function isComment(node: MdNode): boolean {
  return node.type === 'html' && (node.value ?? '').trimStart().startsWith('<!--');
}

interface SectionBlock {
  readonly heading: string;
  readonly nodes: MdNode[];
}

/** Split nodes into the content before the first heading and the sections that follow. */
function splitSections(
  nodes: readonly MdNode[],
  isSectionHeading: (node: MdNode) => boolean,
): { preamble: MdNode[]; sections: SectionBlock[] } {
  const preamble: MdNode[] = [];
  const sections: SectionBlock[] = [];
  for (const node of nodes) {
    if (isComment(node)) continue;
    if (isSectionHeading(node)) {
      sections.push({ heading: textOf(node).trim(), nodes: [] });
    } else {
      const current = sections[sections.length - 1];
      if (current) current.nodes.push(node);
      else preamble.push(node);
    }
  }
  return { preamble, sections };
}

function isDirective(node: MdNode): boolean {
  return node.type === 'containerDirective' || node.type === 'leafDirective';
}

/** The prose of a section: its Markdown source, with any stray `:::` sections reported and left out. */
function proseOf(reader: Reader, nodes: readonly MdNode[], path: Path): string {
  const parts: string[] = [];
  for (const node of nodes) {
    if (isDirective(node)) {
      reader.report(
        'FORMAT-UNKNOWN-DIRECTIVE',
        `":::${node.name ?? ''}" isn't allowed here. The only ":::" section is a build-log entry (":::${BUILD_LOG_DIRECTIVE}"), inside a project's "${BUILD_LOG_HEADING}" section.`,
        path,
      );
    } else {
      parts.push(sourceOf(reader.source, node));
    }
  }
  return parts.join('\n\n').trim();
}

/**
 * Read headed sections into fields. Unknown or repeated headings are reported; a missing section is left
 * for the schema to report as a missing required field.
 */
function readSections(
  reader: Reader,
  sections: readonly SectionBlock[],
  specs: readonly SectionSpec[],
  extra: (section: SectionBlock) => boolean,
  path: Path,
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  const seen = new Set<string>();
  for (const section of sections) {
    const wanted = normaliseHeading(section.heading);
    if (extra(section)) continue;
    const spec = specs.find((candidate) => normaliseHeading(candidate.heading) === wanted);
    if (!spec) {
      const known = specs.map((s) => `"${s.heading}"`).join(', ') || 'none';
      reader.report(
        'FORMAT-UNKNOWN-SECTION',
        `"${section.heading}" is not a section of this file. Sections: ${known}.`,
        path,
      );
      continue;
    }
    if (seen.has(spec.key)) {
      reader.report('FORMAT-DUPLICATE-SECTION', `"${spec.heading}" appears twice.`, [
        ...path,
        spec.key,
      ]);
      continue;
    }
    seen.add(spec.key);
    values[spec.key] = proseOf(reader, section.nodes, [...path, spec.key]);
  }
  return values;
}

function mergeFields(
  reader: Reader,
  base: Record<string, unknown>,
  prose: Record<string, unknown>,
  path: Path,
): void {
  for (const [key, value] of Object.entries(prose)) {
    if (key in base) {
      reader.report(
        'FORMAT-DUPLICATE-FIELD',
        `"${key}" is written both in the front matter and as a section.`,
        [...path, key],
      );
    } else {
      base[key] = value;
    }
  }
}

/**
 * One `:::build-log` entry: a YAML code block of fields, then "### What changed" and "### What's next".
 * Only those level-3 headings split it into sections; deeper headings (####) are part of the prose.
 */
function readBuildLogBlock(reader: Reader, block: MdNode, index: number): Record<string, unknown> {
  const path: Path = ['buildLog', index];
  const children = (block.children ?? []).filter((node) => !isComment(node));
  const first = children[0];
  let entry: Record<string, unknown> = {};
  let rest = children;
  if (first && first.type === 'code' && first.lang === 'yaml') {
    const result = parseYamlMapping(first.value ?? '');
    if (result.ok) entry = result.value;
    else
      reader.report(
        'FORMAT-BUILD-LOG',
        `The build-log fields are not valid YAML: ${result.message}`,
        path,
      );
    rest = children.slice(1);
  } else {
    reader.report(
      'FORMAT-BUILD-LOG',
      'A build-log entry starts with a fenced ```yaml code block holding its fields (id, date, state ...).',
      path,
    );
  }
  const misplaced = rest.filter(
    (node) => node.type === 'heading' && (node.depth ?? 0) < BUILD_LOG_HEADING_DEPTH,
  );
  for (const node of misplaced) {
    reader.report(
      'FORMAT-BUILD-LOG',
      `Headings inside a build-log entry start at "###" ("${textOf(node).trim()}" uses ${'#'.repeat(node.depth ?? 1)}).`,
      path,
    );
  }
  const { preamble, sections } = splitSections(
    rest.filter((node) => !misplaced.includes(node)),
    (node) => node.type === 'heading' && node.depth === BUILD_LOG_HEADING_DEPTH,
  );
  if (preamble.length > 0) {
    reader.report(
      'FORMAT-UNEXPECTED-CONTENT',
      'Text in a build-log entry must sit under a "### What changed" or "### What\'s next" heading.',
      path,
    );
  }
  const prose = readSections(reader, sections, BUILD_LOG_SECTIONS, () => false, path);
  const result: Record<string, unknown> = { type: 'build-log-entry', ...entry };
  mergeFields(reader, result, prose, path);
  return result;
}

function readEntryBody(
  reader: Reader,
  body: readonly MdNode[],
  fileType: keyof typeof ENTRY_FILE_GRAMMARS,
  data: Record<string, unknown>,
): void {
  const grammar: { sections: readonly SectionSpec[]; buildLog: boolean } =
    ENTRY_FILE_GRAMMARS[fileType];
  const { preamble, sections } = splitSections(
    body,
    (node) => node.type === 'heading' && node.depth === 2,
  );
  // Level-1 headings are never used (the title is in the front matter); level-3 and deeper headings are
  // only prose inside a section, so they can't come before the first "##".
  const headingProblems = new Set<MdNode>();
  const checkHeadings = (nodes: readonly MdNode[], beforeFirstSection: boolean): void => {
    for (const node of nodes) {
      if (node.type !== 'heading') continue;
      const depth = node.depth ?? 0;
      const title = textOf(node).trim();
      if (depth === 1) {
        headingProblems.add(node);
        reader.report(
          'FORMAT-UNEXPECTED-CONTENT',
          `The "# ${title}" heading isn't used. The title goes in the front matter, and sections start at "##".`,
        );
      } else if (depth >= 3 && beforeFirstSection) {
        headingProblems.add(node);
        reader.report(
          'FORMAT-UNEXPECTED-CONTENT',
          `The "${'#'.repeat(depth)} ${title}" heading is outside a section. Put it under one of the "##" sections.`,
        );
      }
    }
  };
  checkHeadings(preamble, true);
  for (const section of sections) checkHeadings(section.nodes, false);
  if (preamble.some((node) => !headingProblems.has(node))) {
    reader.report(
      'FORMAT-UNEXPECTED-CONTENT',
      'Text must sit under a "##" heading. Nothing goes before the first heading.',
    );
  }
  let buildLogSeen = false;
  const prose = readSections(
    reader,
    sections,
    grammar.sections,
    (section) => {
      if (
        !grammar.buildLog ||
        normaliseHeading(section.heading) !== normaliseHeading(BUILD_LOG_HEADING)
      ) {
        return false;
      }
      if (buildLogSeen) {
        reader.report('FORMAT-DUPLICATE-SECTION', `"${BUILD_LOG_HEADING}" appears twice.`);
        return true;
      }
      buildLogSeen = true;
      const entries: Record<string, unknown>[] = [];
      for (const node of section.nodes) {
        if (node.type === 'containerDirective' && node.name === BUILD_LOG_DIRECTIVE) {
          entries.push(readBuildLogBlock(reader, node, entries.length));
        } else {
          reader.report(
            'FORMAT-BUILD-LOG',
            `The "${BUILD_LOG_HEADING}" section holds only build-log entries (":::${BUILD_LOG_DIRECTIVE}").`,
            ['buildLog'],
          );
        }
      }
      if ('buildLog' in data) {
        reader.report(
          'FORMAT-DUPLICATE-FIELD',
          '"buildLog" is written both in the front matter and as a section.',
          ['buildLog'],
        );
      } else {
        data['buildLog'] = entries;
      }
      return true;
    },
    [],
  );
  mergeFields(reader, data, prose, []);
}

function requireEmptyBody(reader: Reader, body: readonly MdNode[], what: string): void {
  if (body.some((node) => !isComment(node))) {
    reader.report('FORMAT-UNEXPECTED-CONTENT', `${what} have no text below the front matter.`);
  }
}

/**
 * Read a content file into data. Front matter is YAML (read with `yaml`); the body is read from the syntax
 * tree (headings and `:::build-log` entries), never with regular expressions (D-139).
 */
export function parseContentFile(source: string, file = '(input)'): ParsedFile {
  const reader = new Reader(file, source);
  const unknown = (): ParsedFile => ({
    file,
    kind: 'unknown',
    name: undefined,
    data: undefined,
    diagnostics: reader.diagnostics,
  });

  const tree = parseMarkdown(source);
  const nodes = tree.children ?? [];
  const front = nodes[0];
  if (!front || front.type !== 'yaml') {
    reader.report(
      'FORMAT-FRONT-MATTER',
      'The file must start with YAML front matter between "---" lines.',
    );
    return unknown();
  }
  const yaml = parseYamlMapping(front.value ?? '');
  if (!yaml.ok) {
    reader.report('FORMAT-FRONT-MATTER', `The front matter is not valid YAML: ${yaml.message}`);
    return unknown();
  }
  const data = yaml.value;
  const body = nodes.slice(1);

  const declared = ['type', 'collection', 'block'].filter((key) => key in data);
  if (declared.length !== 1) {
    reader.report(
      'FORMAT-UNKNOWN-TYPE',
      'The front matter must name what the file is with exactly one of "type" (an entry), "collection" (tickets or moments) or "block".',
    );
    return unknown();
  }

  const key = declared[0];
  const name = data[key as string];
  if (typeof name !== 'string') {
    reader.report('FORMAT-UNKNOWN-TYPE', `"${key}" must be a name such as "case-study".`);
    return unknown();
  }

  if (key === 'type') {
    if (!(ENTRY_FILE_TYPES as readonly string[]).includes(name)) {
      reader.report(
        'FORMAT-UNKNOWN-TYPE',
        `"${name}" is not an entry type with its own file. Use ${ENTRY_FILE_TYPES.join(', ')}. Tickets and moments go in a collection file; build-log entries go inside their project.`,
      );
      return unknown();
    }
    readEntryBody(reader, body, name as keyof typeof ENTRY_FILE_GRAMMARS, data);
    return { file, kind: 'entry', name, data, diagnostics: reader.diagnostics };
  }

  if (key === 'collection') {
    if (!(name in COLLECTION_ITEM_TYPES)) {
      reader.report(
        'FORMAT-UNKNOWN-TYPE',
        `"${name}" is not a collection. Use tickets or moments.`,
      );
      return unknown();
    }
    requireEmptyBody(reader, body, 'Collection files');
    const itemType = COLLECTION_ITEM_TYPES[name as CollectionName];
    const items = data['items'];
    const withType = Array.isArray(items)
      ? items.map((item: unknown) =>
          item !== null && typeof item === 'object' && !Array.isArray(item)
            ? { type: itemType, ...(item as Record<string, unknown>) }
            : item,
        )
      : items;
    return {
      file,
      kind: 'collection',
      name,
      data: { ...data, items: withType },
      diagnostics: reader.diagnostics,
    };
  }

  if (!(BLOCK_NAMES as readonly string[]).includes(name)) {
    reader.report(
      'FORMAT-UNKNOWN-TYPE',
      `"${name}" is not a block. Use ${BLOCK_NAMES.join(', ')}.`,
    );
    return unknown();
  }
  requireEmptyBody(reader, body, 'Block files');
  return { file, kind: 'block', name, data, diagnostics: reader.diagnostics };
}
