import type { Block, BlockName, BuildLogEntry, ContentRecord, Entry } from '../contract/index.ts';

/**
 * The content of one run, read into one structure: every entry (including build-log entries, which live
 * inside their project's file) and every block, each with the file it came from.
 */

export interface EntryItem {
  readonly entry: Entry;
  readonly file: string;
  /** For a build-log entry: the project it is nested in. */
  readonly projectId?: string;
}

export interface BlockItem {
  readonly block: Block;
  readonly file: string;
}

export interface ContentSet {
  readonly entries: readonly EntryItem[];
  readonly blocks: readonly BlockItem[];
}

export function isEntry(record: ContentRecord): record is Entry {
  return 'type' in record;
}

/** Builds the set from the validated records of each file. Files with errors contribute nothing. */
export function buildContentSet(
  files: readonly { readonly file: string; readonly records: readonly ContentRecord[] }[],
): ContentSet {
  const entries: EntryItem[] = [];
  const blocks: BlockItem[] = [];
  for (const { file, records } of files) {
    for (const record of records) {
      if (isEntry(record)) {
        entries.push({ entry: record, file });
        if (record.type === 'project') {
          for (const log of record.buildLog) {
            entries.push({ entry: log, file, projectId: record.id });
          }
        }
      } else {
        blocks.push({ block: record, file });
      }
    }
  }
  return { entries, blocks };
}

export function blocksNamed<N extends BlockName>(
  set: ContentSet,
  name: N,
): { block: Extract<Block, { block: N }>; file: string }[] {
  return set.blocks
    .filter((item) => item.block.block === name)
    .map((item) => ({ block: item.block as Extract<Block, { block: N }>, file: item.file }));
}

export function entriesOfType<T extends Entry['type']>(
  set: ContentSet,
  type: T,
): { entry: Extract<Entry, { type: T }>; file: string; projectId?: string }[] {
  return set.entries
    .filter((item) => item.entry.type === type)
    .map(
      (item) => item as { entry: Extract<Entry, { type: T }>; file: string; projectId?: string },
    );
}

export type { BuildLogEntry };
