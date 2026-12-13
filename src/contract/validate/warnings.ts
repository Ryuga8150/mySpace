import type { Diagnostic } from '../rules/diagnostics.ts';
import type { Entry } from '../entries/index.ts';

/**
 * The longest summary before a warning. content-model.md §7 says only "a very long summary", so this
 * number is the contract's own choice (a summary is one line). It's a warning, so changing it is safe.
 */
export const SUMMARY_WARNING_LENGTH = 160;

/**
 * The warnings that need only one entry (stage `schema` in the catalogue). They apply to published
 * entries, because warnings are about publishing (§7). Warnings never block.
 */
export function entryWarnings(entry: Entry, file: string): Diagnostic[] {
  if (entry.state !== 'published') return [];
  const warnings: Diagnostic[] = [];
  const warn = (
    code: Diagnostic['code'],
    message: string,
    path: readonly (string | number)[],
  ): void => {
    warnings.push({ code, severity: 'warning', message, file, path });
  };

  if (entry.type === 'project' && entry.cover === undefined) {
    warn('WARN-PROJECT-NO-COVER', `Project "${entry.id}" has no cover photo.`, ['cover']);
  }
  if (entry.type === 'trip' && entry.fieldNotes.length === 0) {
    warn('WARN-TRIP-NO-FIELD-NOTES', `Trip "${entry.id}" has no field notes.`, ['fieldNotes']);
  }
  if ('summary' in entry && entry.summary && entry.summary.length > SUMMARY_WARNING_LENGTH) {
    warn(
      'WARN-SUMMARY-LONG',
      `The summary of "${entry.id}" is ${entry.summary.length} characters. A summary is one short line (over ${SUMMARY_WARNING_LENGTH} is flagged).`,
      ['summary'],
    );
  }
  return warnings;
}
