import type { DiagnosticCode, Severity } from './catalogue.ts';

/** One thing the contract found wrong (or worth a warning) in a content file. */
export interface Diagnostic {
  /** The rule ID from the catalogue, or a FORMAT code for a file that couldn't be understood. */
  readonly code: DiagnosticCode;
  readonly severity: Severity;
  /** Plain words, with the rule's tag removed. */
  readonly message: string;
  /** The file, as given to the validator. */
  readonly file: string;
  /** Where in the file's data the problem is (field names and list positions). */
  readonly path: readonly (string | number)[];
}
