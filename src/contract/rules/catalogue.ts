/**
 * The rule catalogue: every check in content-model.md section 7 (D-055, D-152), one entry per bullet
 * (the four "type rule" examples in the Structure bullet are four rules).
 *
 * - `stage` says where the rule can be checked: `schema` (one record is enough), `cross-entry` (needs
 *   other files) or `output` (needs the built output or the network).
 * - `owner` says which task implements it: T2 (this contract), T3 (media URL rules) or T5 (the pipeline).
 *
 * Rules with stage `schema` and owner `T2` are enforced by the Zod schemas now.
 */

export type Severity = 'error' | 'warning';
export type Stage = 'schema' | 'cross-entry' | 'output';
export type OwnerTask = 'T2' | 'T3' | 'T5';

export interface RuleDefinition {
  readonly id: string;
  readonly severity: Severity;
  readonly stage: Stage;
  readonly owner: OwnerTask;
  /** The rule in plain words, following content-model.md section 7. */
  readonly summary: string;
  /** Which part of content-model.md section 7 the rule comes from. */
  readonly source: string;
}

function defineRules<const T extends readonly RuleDefinition[]>(rules: T): T {
  return rules;
}

export const RULES = defineRules([
  // --- Errors: structure ---
  {
    id: 'STRUCT-REQUIRED-FIELD',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: 'A required field is missing for its type.',
    source: '§7 Errors · Structure',
  },
  {
    id: 'STRUCT-NOT-USED-FIELD',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: 'A "not used" field has a value.',
    source: '§7 Errors · Structure',
  },
  {
    id: 'STRUCT-DATE-INVALID',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: "A date is invalid or doesn't match the type's rules.",
    source: '§7 Errors · Structure',
  },
  {
    id: 'STRUCT-TICKET-CLOSED-FIELDS',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: 'A closed ticket has no closed-by entry or no closed date.',
    source: '§7 Errors · Structure (type rule)',
  },
  {
    id: 'STRUCT-PROJECT-LEARNING-NOTE',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: 'A project flagged "built while learning" has no "added" note.',
    source: '§7 Errors · Structure (type rule)',
  },
  {
    id: 'STRUCT-PROJECT-PROGRESS-STATUS',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: "A project that isn't a rough cut has a progress percentage.",
    source: '§7 Errors · Structure (type rule)',
  },
  {
    id: 'STRUCT-DIAGRAM-DESCRIPTION',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: 'A diagram has no text description.',
    source: '§7 Errors · Structure (type rule)',
  },
  // --- Errors: identity, references, links, whole-site, lists ---
  {
    id: 'ID-DUPLICATE',
    severity: 'error',
    stage: 'cross-entry',
    owner: 'T5',
    summary: 'An ID appears twice anywhere, including nested build-log entries.',
    source: '§7 Errors · Identity',
  },
  {
    id: 'REF-UNRESOLVED',
    severity: 'error',
    stage: 'cross-entry',
    owner: 'T5',
    summary:
      "A reference to another entry doesn't resolve (closed-by, exhibit, related, highlight, case study → role, build-log entry → project).",
    source: '§7 Errors · Internal references',
  },
  {
    id: 'REF-DRAFT',
    severity: 'error',
    stage: 'cross-entry',
    owner: 'T5',
    summary: 'Published content references a draft entry.',
    source: '§7 Errors · Internal references',
  },
  {
    id: 'LINK-URL-SYNTAX',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: "An external link address isn't valid URL syntax.",
    source: '§7 Errors · External links',
  },
  {
    id: 'SITE-FEATURED-PROJECT',
    severity: 'error',
    stage: 'cross-entry',
    owner: 'T5',
    summary: "There isn't exactly one featured published project.",
    source: '§7 Errors · Whole-site rules',
  },
  {
    id: 'SITE-ROLE-NOW',
    severity: 'error',
    stage: 'cross-entry',
    owner: 'T5',
    summary: 'More than one published role ends in "now".',
    source: '§7 Errors · Whole-site rules',
  },
  {
    id: 'LIST-NOT-IN-LIST',
    severity: 'error',
    stage: 'cross-entry',
    owner: 'T5',
    summary: "A skill or tag isn't in its shared list (this includes the toolbox order groups).",
    source: '§7 Errors · Shared lists',
  },
  // --- Errors: content safety ---
  {
    id: 'SAFE-TEMP-MARKER',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: 'A temp marker appears anywhere in a published entry or in any block.',
    source: '§7 Errors · Content safety',
  },
  {
    id: 'SAFE-PHONE-LIKE',
    severity: 'error',
    stage: 'cross-entry',
    owner: 'T5',
    summary:
      'Something looks like a phone number in published text or a link destination, and it is not a reviewed exception in the site settings.',
    source: '§7 Errors · Content safety',
  },
  {
    id: 'SAFE-ALT-TEXT',
    severity: 'error',
    stage: 'schema',
    owner: 'T2',
    summary: 'A non-decorative image has no alt text.',
    source: '§7 Errors · Content safety',
  },
  // --- Errors: media (D-152) ---
  {
    id: 'MEDIA-URL-SYNTAX',
    severity: 'error',
    stage: 'schema',
    owner: 'T3',
    summary: "A published photo URL isn't valid URL syntax.",
    source: '§7 Errors · Media',
  },
  {
    id: 'MEDIA-URL-HTTPS',
    severity: 'error',
    stage: 'schema',
    owner: 'T3',
    summary: 'A published photo URL uses a scheme other than HTTPS (including unsafe schemes).',
    source: '§7 Errors · Media',
  },
  {
    id: 'MEDIA-SHARING-PAGE',
    severity: 'error',
    stage: 'schema',
    owner: 'T3',
    summary:
      'A published photo URL is a known sharing-page link rather than a direct image address.',
    source: '§7 Errors · Media',
  },
  {
    id: 'MEDIA-OUTPUT-COPY',
    severity: 'error',
    stage: 'output',
    owner: 'T5',
    summary: 'Public output contains a copy of a content media file.',
    source: '§7 Errors · Media',
  },
  // --- Errors: drafts ---
  {
    id: 'DRAFT-IN-OUTPUT',
    severity: 'error',
    stage: 'output',
    owner: 'T5',
    summary:
      'Draft or temp content appears in public output (pages, lists, derived content, published data, sitemap).',
    source: '§7 Errors · Drafts',
  },
  // --- Warnings ---
  {
    id: 'WARN-LINK-UNREACHABLE',
    severity: 'warning',
    stage: 'output',
    owner: 'T5',
    summary: "An external link can't be reached right now (never blocks publishing).",
    source: '§7 Warnings',
  },
  {
    id: 'WARN-ROLE-CASE-STUDY-COUNT',
    severity: 'warning',
    stage: 'cross-entry',
    owner: 'T5',
    summary: 'A published role is outside the 2–4 case-study guideline.',
    source: '§7 Warnings',
  },
  {
    id: 'WARN-ROLE-DRAFT-CASE-STUDIES',
    severity: 'warning',
    stage: 'cross-entry',
    owner: 'T5',
    summary: 'A published role lists draft case studies (they stay hidden).',
    source: '§7 Warnings',
  },
  {
    id: 'WARN-PROJECT-NO-COVER',
    severity: 'warning',
    stage: 'schema',
    owner: 'T2',
    summary: 'A project has no cover.',
    source: '§7 Warnings',
  },
  {
    id: 'WARN-TRIP-NO-FIELD-NOTES',
    severity: 'warning',
    stage: 'schema',
    owner: 'T2',
    summary: 'A trip has no field notes.',
    source: '§7 Warnings',
  },
  {
    id: 'WARN-SUMMARY-LONG',
    severity: 'warning',
    stage: 'schema',
    owner: 'T2',
    summary: 'A summary is very long.',
    source: '§7 Warnings',
  },
] as const);

export type RuleId = (typeof RULES)[number]['id'];

/**
 * Format diagnostics are not publishing rules. They say a file could not be understood (bad YAML,
 * an unknown section heading, a value of the wrong shape). They always block, like errors, and
 * exist only so a misread file never passes silently. They are not part of content-model.md §7.
 */
export const FORMAT_CODES = [
  'FORMAT-FRONT-MATTER',
  'FORMAT-UNKNOWN-TYPE',
  'FORMAT-UNKNOWN-FIELD',
  'FORMAT-INVALID-VALUE',
  'FORMAT-DUPLICATE-FIELD',
  'FORMAT-UNKNOWN-SECTION',
  'FORMAT-DUPLICATE-SECTION',
  'FORMAT-UNEXPECTED-CONTENT',
  'FORMAT-UNKNOWN-DIRECTIVE',
  'FORMAT-BUILD-LOG',
  'FORMAT-TICKET-ID',
] as const;

export type FormatCode = (typeof FORMAT_CODES)[number];

/** Anything a diagnostic can be labelled with. */
export type DiagnosticCode = RuleId | FormatCode;

const BY_ID: ReadonlyMap<string, RuleDefinition> = new Map(RULES.map((rule) => [rule.id, rule]));

export function getRule(id: string): RuleDefinition | undefined {
  return BY_ID.get(id);
}

export function isRuleId(value: string): value is RuleId {
  return BY_ID.has(value);
}

export function isFormatCode(value: string): value is FormatCode {
  return (FORMAT_CODES as readonly string[]).includes(value);
}

/** Rules the Zod schemas and schema-stage checks enforce today: the T2 contract rules and the T3 media URL rules. */
export function enforcedNowRules(): readonly RuleDefinition[] {
  return RULES.filter(
    (rule) => rule.stage === 'schema' && (rule.owner === 'T2' || rule.owner === 'T3'),
  );
}
