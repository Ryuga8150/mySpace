import type { z } from 'zod';
import { BLOCK_SCHEMAS, type Block, type BlockName } from '../blocks/index.ts';
import {
  ENTRY_SCHEMAS,
  momentsFileSchema,
  ticketsFileSchema,
  type Entry,
} from '../entries/index.ts';
import { parseContentFile, type FileKind } from '../parse/index.ts';
import type { Diagnostic } from '../rules/diagnostics.ts';
import { issuesToDiagnostics } from './issues.ts';
import { entryWarnings } from './warnings.ts';

export type ContentRecord = Entry | Block;

export interface ContentFileResult {
  readonly file: string;
  readonly kind: FileKind;
  /** What the file declares: an entry type, a collection name or a block name. */
  readonly name: string | undefined;
  /** The validated entries or blocks in the file. Empty when the file has errors. */
  readonly records: readonly ContentRecord[];
  /** Everything found, errors and warnings, in file order. */
  readonly diagnostics: readonly Diagnostic[];
  /** True when there are no errors (warnings don't count, D-055). */
  readonly ok: boolean;
}

function check(schema: z.ZodType, data: unknown, file: string) {
  const result = schema.safeParse(data, { reportInput: true });
  return result.success
    ? { ok: true as const, data: result.data as unknown }
    : { ok: false as const, diagnostics: issuesToDiagnostics(result.error.issues, file) };
}

/**
 * Read and validate one content file: parse it into data, check the data against the schema for what the
 * file declares, then add the schema-stage warnings. Cross-entry rules need every file together and belong
 * to the pipeline (T5); they aren't checked here.
 */
export function validateContentFile(source: string, file = '(input)'): ContentFileResult {
  const parsed = parseContentFile(source, file);
  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  let records: ContentRecord[] = [];

  if (parsed.kind !== 'unknown' && parsed.data !== undefined && parsed.name !== undefined) {
    if (parsed.kind === 'entry') {
      const schema = ENTRY_SCHEMAS[parsed.name as keyof typeof ENTRY_SCHEMAS];
      const outcome = check(schema, parsed.data, file);
      if (outcome.ok) records = [outcome.data as Entry];
      else diagnostics.push(...outcome.diagnostics);
    } else if (parsed.kind === 'collection') {
      const schema = parsed.name === 'tickets' ? ticketsFileSchema : momentsFileSchema;
      const outcome = check(schema, parsed.data, file);
      if (outcome.ok) records = [...(outcome.data as { items: Entry[] }).items];
      else diagnostics.push(...outcome.diagnostics);
    } else {
      const schema = BLOCK_SCHEMAS[parsed.name as BlockName];
      const outcome = check(schema, parsed.data, file);
      if (outcome.ok) records = [outcome.data as Block];
      else diagnostics.push(...outcome.diagnostics);
    }
  }

  const hasErrors = diagnostics.some((d) => d.severity === 'error');
  if (!hasErrors) {
    for (const record of records) {
      if ('type' in record) {
        diagnostics.push(...entryWarnings(record, file));
        if (record.type === 'project') {
          for (const log of record.buildLog) diagnostics.push(...entryWarnings(log, file));
        }
      }
    }
  }

  return {
    file,
    kind: parsed.kind,
    name: parsed.name,
    records: hasErrors ? [] : records,
    diagnostics,
    ok: !hasErrors,
  };
}
