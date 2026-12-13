/**
 * The shape of an entry file's body (D-139, content-model.md §3 and §9): which level-2 headings it has and
 * which field each heading fills. Structured fields live in the YAML front matter; long prose lives under
 * these headings; the only `:::` section is a build-log entry inside a project's "Build log" section.
 */
export interface SectionSpec {
  /** The heading as authors write it. Matching ignores case and curly quotes. */
  readonly heading: string;
  /** The field the section's prose fills. */
  readonly key: string;
}

export interface BodyGrammar {
  readonly sections: readonly SectionSpec[];
  /** Whether the file may have a "Build log" section holding `:::build-log` entries. */
  readonly buildLog: boolean;
}

/** Entry types that get their own file. Tickets and moments live in collection files (D-049). */
export const ENTRY_FILE_GRAMMARS = {
  role: { sections: [], buildLog: false },
  education: { sections: [], buildLog: false },
  'case-study': {
    sections: [
      { heading: 'Problem', key: 'problem' },
      { heading: 'My part', key: 'myPart' },
      { heading: 'Constraints and trade-offs', key: 'constraints' },
      { heading: 'Outcome detail', key: 'outcomeDetail' },
      { heading: "What I'd do differently", key: 'whatIdDoDifferently' },
    ],
    buildLog: false,
  },
  project: {
    sections: [
      { heading: 'Why I built it', key: 'whyIBuiltIt' },
      { heading: 'Lessons', key: 'lessons' },
    ],
    buildLog: true,
  },
  trip: { sections: [{ heading: 'Story', key: 'story' }], buildLog: false },
} as const satisfies Record<string, BodyGrammar>;

export type EntryFileType = keyof typeof ENTRY_FILE_GRAMMARS;
export const ENTRY_FILE_TYPES = Object.keys(ENTRY_FILE_GRAMMARS) as EntryFileType[];

/** Collection files and the entry type of their items. */
export const COLLECTION_ITEM_TYPES = { tickets: 'ticket', moments: 'moment' } as const;
export type CollectionName = keyof typeof COLLECTION_ITEM_TYPES;

export const BUILD_LOG_HEADING = 'Build log';
export const BUILD_LOG_DIRECTIVE = 'build-log';
export const BUILD_LOG_SECTIONS: readonly SectionSpec[] = [
  { heading: 'What changed', key: 'changed' },
  { heading: "What's next", key: 'next' },
];

/** Compare headings ignoring case, spacing and curly apostrophes. */
export function normaliseHeading(text: string): string {
  return text.replaceAll('’', "'").replaceAll('‘', "'").trim().toLowerCase();
}
