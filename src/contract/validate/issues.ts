import type { z } from 'zod';
import { getRule, isFormatCode, isRuleId, type DiagnosticCode } from '../rules/catalogue';
import type { Diagnostic } from '../rules/diagnostics';
import { splitTag } from '../rules/tag';
import { BLOCK_SCHEMAS } from '../blocks';
import { ENTRY_SCHEMAS, momentsFileSchema, ticketsFileSchema } from '../entries';

type Issue = z.core.$ZodIssue;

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

/** The rule tag a nested union branch carries, if any. */
function taggedCode(issue: Issue): string | undefined {
  return splitTag(issue.message)?.code;
}

function findTaggedInUnion(issue: Issue): DiagnosticCode | undefined {
  if (issue.code !== 'invalid_union') return undefined;
  for (const branch of issue.errors) {
    for (const nested of branch) {
      const code = taggedCode(nested);
      if (code && (isRuleId(code) || isFormatCode(code))) return code;
      const deeper = findTaggedInUnion(nested);
      if (deeper) return deeper;
    }
  }
  return undefined;
}

/** Map one Zod issue to a contract diagnostic code, following the order in the module comment below. */
function codeFor(issue: Issue): DiagnosticCode {
  const tagged = splitTag(issue.message)?.code;
  if (tagged && (isRuleId(tagged) || isFormatCode(tagged))) return tagged;
  if (wasMissing(issue)) return 'STRUCT-REQUIRED-FIELD';
  if (
    issue.code === 'too_small' &&
    issue.minimum === 1 &&
    (issue.origin === 'string' || issue.origin === 'array')
  ) {
    return 'STRUCT-REQUIRED-FIELD';
  }
  const fromUnion = findTaggedInUnion(issue);
  if (fromUnion) return fromUnion;
  return 'FORMAT-INVALID-VALUE';
}

function plainMessage(issue: Issue): string {
  return splitTag(issue.message)?.text ?? issue.message;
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
  for (const issue of issues) {
    const path = issue.path.filter((part): part is string | number => typeof part !== 'symbol');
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
    const field = String(path[path.length - 1] ?? 'This value');
    const message =
      code === 'STRUCT-REQUIRED-FIELD' && splitTag(issue.message) === undefined
        ? `"${field}" is required for this type and is missing or empty.`
        : plainMessage(issue);
    result.push({ code, severity: severityOf(code), message, file, path });
  }
  return result;
}
