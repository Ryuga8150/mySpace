import type { DiagnosticCode } from './catalogue.ts';

/**
 * Zod issues carry a plain message. To know which rule an issue belongs to, every schema check in the
 * contract writes its message as `[RULE-ID] text`. The tag is split off again by `splitTag`.
 * (No regular expressions: the tag is found with string methods.)
 */
export function tag(code: DiagnosticCode, text: string): string {
  return `[${code}] ${text}`;
}

export interface SplitTag {
  readonly code: string;
  readonly text: string;
}

export function splitTag(message: string): SplitTag | undefined {
  if (!message.startsWith('[')) return undefined;
  const close = message.indexOf(']');
  if (close < 2) return undefined;
  return { code: message.slice(1, close), text: message.slice(close + 1).trim() };
}
