import { z } from 'zod';
import type { DiagnosticCode } from '../rules/catalogue.ts';
import { tag } from '../rules/tag.ts';

/**
 * Add a named contract rule to a schema. The failure message is tagged with the rule ID, and the rule ID
 * is also kept in the check's `params` so the JSON Schema export can list every check it can't express.
 */
export function ruleCheck<T extends z.ZodType>(
  schema: T,
  code: DiagnosticCode,
  text: string,
  test: (value: z.output<T>) => boolean,
  path?: readonly (string | number)[],
): T {
  return schema.refine(test, {
    error: tag(code, text),
    ...(path ? { path: [...path] } : {}),
    params: { rule: code },
  });
}

/**
 * An error for a schema that tags a wrong value with `code` but leaves a *missing* value to the normal
 * "required field is missing" reading (STRUCT-REQUIRED-FIELD).
 */
export function errorUnlessMissing(code: DiagnosticCode, text: string) {
  return (issue: { input?: unknown }): string | undefined =>
    issue.input === undefined ? undefined : tag(code, text);
}

/**
 * Like `ruleCheck`, but for a rule that can fail in several places in one record (for example every
 * photo in a list). `find` returns the paths where the rule is broken; one issue is raised per path.
 */
export function ruleCheckEach<T extends z.ZodType>(
  schema: T,
  code: DiagnosticCode,
  text: string,
  find: (value: z.output<T>) => readonly (readonly (string | number)[])[],
): T {
  const check = z.superRefine<z.output<T>>((value, context) => {
    for (const path of find(value)) {
      context.addIssue({ code: 'custom', message: tag(code, text), path: [...path] });
    }
  });
  // Record the rule ID on the check so the JSON Schema export can list it (D-140).
  (check._zod.def as { params?: unknown }).params = { rule: code };
  return schema.check(check);
}
