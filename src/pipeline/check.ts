import { validateContentFile, type ContentFileResult } from '../contract/index.ts';
import { buildContentSet, type ContentSet } from './content-set.ts';
import { crossEntryFindings } from './cross-entry.ts';
import { linkFindings } from './links.ts';
import type { SourceFile } from './load.ts';
import { errorsOf, fromDiagnostic, warningsOf, type Finding } from './types.ts';

/**
 * Stage 1, Check (D-055). Reads every file with the contract (validateContentFile), then runs the rules that
 * need all the files together. Errors block publishing; warnings are reported and publishing goes ahead.
 *
 * The cross-entry rules read the whole content, so they run only when every file is understood: with a file
 * in error, a reference to what it holds would look unresolved and bury the real problem. Fix the file
 * errors, and the cross-entry rules run.
 */

export interface CheckOptions {
  /** Set to false to check each file on its own (the schema-stage rules only). Default true. */
  readonly crossEntry?: boolean;
}

export interface CheckOutcome {
  readonly findings: readonly Finding[];
  readonly errors: readonly Finding[];
  readonly warnings: readonly Finding[];
  /** The valid records of every file that passed. Empty files contribute nothing. */
  readonly set: ContentSet;
  readonly fileCount: number;
  /** True when the cross-entry rules were not run because a file has errors. */
  readonly crossEntrySkipped: boolean;
  /** No errors: publishing may go ahead. */
  readonly ok: boolean;
}

export function checkFiles(files: readonly SourceFile[], options: CheckOptions = {}): CheckOutcome {
  const results: ContentFileResult[] = files.map((file) =>
    validateContentFile(file.text, file.path),
  );
  const findings: Finding[] = results.flatMap((result) => result.diagnostics.map(fromDiagnostic));
  const set = buildContentSet(results);
  const fileErrors = results.some((result) => !result.ok);

  const wantCross = options.crossEntry ?? true;
  const crossEntrySkipped = wantCross && fileErrors;
  if (wantCross && !fileErrors) {
    findings.push(...crossEntryFindings(set), ...linkFindings(set));
  }
  const errors = errorsOf(findings);
  return {
    findings,
    errors,
    warnings: warningsOf(findings),
    set,
    fileCount: files.length,
    crossEntrySkipped,
    ok: errors.length === 0,
  };
}
