import type { z } from 'zod';
import { getRule, isFormatCode, isRuleId, type DiagnosticCode } from '../rules/catalogue.ts';
import type { Diagnostic } from '../rules/diagnostics.ts';
import { splitTag } from '../rules/tag.ts';
import { BLOCK_SCHEMAS } from '../blocks/index.ts';
import { ENTRY_SCHEMAS, momentsFileSchema, ticketsFileSchema } from '../entries/index.ts';

type Issue = z.core.$ZodIssue;
type Path = readonly (string | number)[];

/** Every field name any entry, block or collection file uses. Used to tell "not used here" from "unknown". */
function allFieldNames(): ReadonlySet<string> {
  const names = new Set<string>(['items', 'collection']);
  for (const schema of [...Object.values(ENTRY_SCHEMAS), ...Object.values(BLOCK_SCHEMAS)]) {
    for (const key of Object.keys(schema.shape)) names.add(key);
  }
  for (const schema of [ticketsFileSchema, momentsFileSchema]) {
    for (const key of Object.keys(schema.shape)) names.add(key);
  }
  return names;
}

const FIELD_NAMES = allFieldNames();

function wasMissing(issue: Issue): boolean {
  return 'input' in issue && issue.input === undefined;
}

function pathOf(issue: Issue): (string | number)[] {
  return issue.path.filter((part): part is string | number => typeof part !== 'symbol');
}

/** A diagnostic code carried in an issue's message tag, if it names a known rule or format code. */
function taggedCode(issue: Issue): DiagnosticCode | undefined {
  const code = splitTag(issue.message)?.code;
  return code !== undefined && (isRuleId(code) || isFormatCode(code)) ? code : undefined;
}

/**
 * A union (for example "a date or a date range") reports one issue holding what every branch said. Pick
 * the branch that got furthest into the value (the longest path), the first one on a tie, and report
 * its issues in place of the union's own vague "Invalid input".
 */
function expandUnion(issue: Issue, base: Path): { issue: Issue; path: Path }[] {
  if (issue.code !== 'invalid_union') return [{ issue, path: base }];
  let best: Issue[] = [];
  let bestDepth = -1;
  for (const branch of issue.errors) {
    const depth = Math.max(-1, ...branch.map((nested) => pathOf(nested).length));
    if (branch.length > 0 && depth > bestDepth) {
      best = branch;
      bestDepth = depth;
    }
  }
  if (best.length === 0) return [{ issue, path: base }];
  return best.flatMap((nested) => expandUnion(nested, [...base, ...pathOf(nested)]));
}

function codeFor(issue: Issue): DiagnosticCode {
  const tagged = taggedCode(issue);
  if (tagged) return tagged;
  if (wasMissing(issue)) return 'STRUCT-REQUIRED-FIELD';
  if (
    issue.code === 'too_small' &&
    issue.minimum === 1 &&
    (issue.origin === 'string' || issue.origin === 'array')
  ) {
    return 'STRUCT-REQUIRED-FIELD';
  }
  return 'FORMAT-INVALID-VALUE';
}

function severityOf(code: DiagnosticCode): 'error' | 'warning' {
  return getRule(code)?.severity ?? 'error';
}

/**
 * Turn Zod's issues into diagnostics. How an issue becomes a rule:
 * 1. Every contract check writes its message as `[RULE-ID] text`, so a tagged issue is that rule.
 * 2. A missing value, or an empty string or list where one is required, is STRUCT-REQUIRED-FIELD.
 * 3. A field that no entry type or block has is FORMAT-UNKNOWN-FIELD. A field some other type uses,
 *    given here, is STRUCT-NOT-USED-FIELD ("not used" in the matrix, content-model.md §4.2).
 * 4. Anything else (a wrong kind of value, a value outside a list of choices) is FORMAT-INVALID-VALUE.
 */
export function issuesToDiagnostics(issues: readonly Issue[], file: string): Diagnostic[] {
  const result: Diagnostic[] = [];
  for (const top of issues) {
    for (const { issue, path } of expandUnion(top, pathOf(top))) {
      if (issue.code === 'unrecognized_keys') {
        for (const key of issue.keys) {
          const code: DiagnosticCode = FIELD_NAMES.has(key)
            ? 'STRUCT-NOT-USED-FIELD'
            : 'FORMAT-UNKNOWN-FIELD';
          result.push({
            code,
            severity: 'error',
            message:
              code === 'STRUCT-NOT-USED-FIELD'
                ? `"${key}" is not used by this type, so it must stay empty.`
                : `"${key}" is not a field of this type.`,
            file,
            path: [...path, key],
          });
        }
        continue;
      }
      const code = codeFor(issue);
      const tagged = splitTag(issue.message);
      const field = String(path[path.length - 1] ?? 'This value');
      const message =
        code === 'STRUCT-REQUIRED-FIELD' && tagged === undefined
          ? `"${field}" is required for this type and is missing or empty.`
          : (tagged?.text ?? issue.message);
      result.push({ code, severity: severityOf(code), message, file, path });
    }
  }
  return result;
}
