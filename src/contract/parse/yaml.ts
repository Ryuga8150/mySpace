import { parseDocument } from 'yaml';

export type YamlResult =
  | { readonly ok: true; readonly value: Record<string, unknown> }
  | { readonly ok: false; readonly message: string };

/**
 * Read a YAML mapping. Duplicate keys, syntax errors and anything that isn't a mapping are reported.
 * Dates are kept as the text the author wrote (YAML's core schema doesn't turn them into Date objects).
 */
export function parseYamlMapping(text: string): YamlResult {
  const document = parseDocument(text);
  const first = document.errors[0];
  if (first) return { ok: false, message: first.message };
  const value: unknown = document.toJS();
  if (value === null || value === undefined) return { ok: true, value: {} };
  if (typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, message: 'The front matter must be a list of "name: value" fields.' };
  }
  return { ok: true, value: value as Record<string, unknown> };
}
