import { parseDocument } from 'yaml';

export type YamlResult =
  | { readonly ok: true; readonly value: Record<string, unknown> }
  | { readonly ok: false; readonly message: string };

/**
 * A field written with no value (`company:` or `company: null`) is treated as not written at all. A
 * required field is then reported as missing, and a "not used" field with no value is no problem
 * (content-model.md §7 flags a "not used" field that *has a value*).
 */
function dropBlankValues(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(dropBlankValues);
  if (value !== null && typeof value === 'object') {
    const kept: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) {
      if (inner !== null && inner !== undefined) kept[key] = dropBlankValues(inner);
    }
    return kept;
  }
  return value;
}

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
  return { ok: true, value: dropBlankValues(value) as Record<string, unknown> };
}
