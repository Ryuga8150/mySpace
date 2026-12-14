import type { Diagnostic } from '../contract/index.ts';

/**
 * One thing the pipeline found. A contract `Diagnostic` is a finding; the pipeline adds its own codes for
 * problems that are not content-model.md §7 rules (they start with `PIPELINE-`, so they can never be
 * confused with a catalogue rule).
 */
export interface Finding {
  /** A catalogue rule ID, a FORMAT code from the contract, or a `PIPELINE-` code. */
  readonly code: string;
  readonly severity: 'error' | 'warning';
  /** Plain words. One line: no line breaks (the report prints it as it is). */
  readonly message: string;
  /** The content file, or the output file, the finding is about. */
  readonly file?: string;
  /** Where in the file's data (field names and list positions). */
  readonly path?: readonly (string | number)[];
}

export function fromDiagnostic(diagnostic: Diagnostic): Finding {
  return {
    code: diagnostic.code,
    severity: diagnostic.severity,
    message: diagnostic.message,
    file: diagnostic.file,
    path: diagnostic.path,
  };
}

export function errorsOf(findings: readonly Finding[]): Finding[] {
  return findings.filter((finding) => finding.severity === 'error');
}

export function warningsOf(findings: readonly Finding[]): Finding[] {
  return findings.filter((finding) => finding.severity === 'warning');
}

/** Pipeline codes. These are not content-model.md §7 rules; the catalogue stays 22 errors + 6 warnings. */
export const PIPELINE_CODES = [
  'PIPELINE-MISSING-BLOCK',
  'PIPELINE-DUPLICATE-BLOCK',
  'PIPELINE-TEMP-IN-PUBLIC',
  'PIPELINE-OUTPUT-SHAPE',
  'PIPELINE-DROPPED-MARKDOWN',
  'PIPELINE-CONTENT-MISSING',
  'PIPELINE-RELEASE-MODE',
  'PIPELINE-WEIGHT',
  'PIPELINE-OUTPUT-MISSING',
  'PIPELINE-SOURCE',
] as const;
export type PipelineCode = (typeof PIPELINE_CODES)[number];
