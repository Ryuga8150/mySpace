import { redactPhoneLike } from './phone.ts';
import type { Finding } from './types.ts';

/**
 * A finding with phone-like text removed from its message, file and path. Every rule that echoes a value (a
 * link address, a tag or skill name, a file name) goes through this one function, so no log or report can
 * print a phone number (D-010).
 */
export function redactFinding(finding: Finding): Finding {
  return {
    ...finding,
    message: redactPhoneLike(finding.message),
    ...(finding.file === undefined ? {} : { file: redactPhoneLike(finding.file) }),
    ...(finding.path === undefined
      ? {}
      : {
          path: finding.path.map((part) =>
            typeof part === 'string' ? redactPhoneLike(part) : part,
          ),
        }),
  };
}

/** One line of text for a finding. Messages never carry a line break, so a log line is one finding. */
export function formatFinding(finding: Finding): string {
  return formatRedacted(redactFinding(finding));
}

function formatRedacted(finding: Finding): string {
  const label = finding.severity === 'error' ? 'error  ' : 'warning';
  const where =
    finding.file === undefined
      ? ''
      : ` ${finding.file}${finding.path && finding.path.length > 0 ? ` › ${finding.path.join('.')}` : ''}`;
  const message = finding.message.replace(/\s*[\r\n]+\s*/g, ' ');
  return `  ${label} ${finding.code}${where}: ${message}`;
}

/** Findings in a stable order: errors first, then by file, then by code. */
export function sortFindings(findings: readonly Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'error' ? -1 : 1;
    const fileA = a.file ?? '';
    const fileB = b.file ?? '';
    if (fileA !== fileB) return fileA < fileB ? -1 : 1;
    return a.code < b.code ? -1 : a.code > b.code ? 1 : 0;
  });
}

/** Removes findings that say the same thing about the same place (check and resolve can both report a drop). */
export function dedupe(findings: readonly Finding[]): Finding[] {
  const seen = new Set<string>();
  return findings.filter((finding) => {
    const key = JSON.stringify([
      finding.code,
      finding.severity,
      finding.file,
      finding.path,
      finding.message,
    ]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function summary(findings: readonly Finding[]): string {
  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.length - errors;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return `${plural(errors, 'error')}, ${plural(warnings, 'warning')}`;
}

export function printFindings(
  write: (line: string) => void,
  findings: readonly Finding[],
  indent = '',
): void {
  for (const finding of sortFindings(findings)) write(indent + formatFinding(finding));
}
