/**
 * The phone-number check (SAFE-PHONE-LIKE, D-055, D-010). The owner's number is never published, so
 * anything that looks like a phone number in published text or in a link destination blocks publishing,
 * unless the owner has reviewed that exact text and recorded it in the site settings (a score, a year
 * range, a statistic).
 *
 * "Looks like a phone number": a run of digits (with spaces, dots, dashes or brackets between them, and an
 * optional leading +) holding 7 to 15 digits, not touching a letter, digit, underscore or hyphen on either
 * side (so a hash or an ID such as `plura-1234567` is not a match). A full ISO date (2024-04-12) is not a
 * phone number. Links with a phone scheme (tel:, sms:, callto:, facetime:) always match, with no exception.
 */

const CANDIDATE = /(?<![\w-])\+?\(?\d[\d\s().\-–]*\d(?![\w-])/g;
const ISO_DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const PHONE_SCHEMES = /^\s*(tel|sms|callto|facetime|facetime-audio):/i;
const PHONE_SCHEME_IN_TEXT = /(?<![\w-])(tel|sms|callto|facetime|facetime-audio):/i;

export const MIN_PHONE_DIGITS = 7;
export const MAX_PHONE_DIGITS = 15;

export interface PhoneMatch {
  readonly text: string;
  readonly digits: number;
}

/** Replaces every reviewed exception in `text` with a character no match can span. */
function withoutExceptions(text: string, exceptions: readonly string[]): string {
  let result = text;
  for (const exception of exceptions) {
    const wanted = exception.trim();
    if (wanted.length > 0) result = result.replaceAll(wanted, '\u0001');
  }
  return result;
}

/** Every phone-like run in a piece of published text that is not a reviewed exception. */
export function findPhoneLike(text: string, exceptions: readonly string[] = []): PhoneMatch[] {
  const matches: PhoneMatch[] = [];
  for (const found of withoutExceptions(text, exceptions).matchAll(CANDIDATE)) {
    const candidate = found[0].trim();
    const digits = candidate.replace(/\D/g, '').length;
    if (digits < MIN_PHONE_DIGITS || digits > MAX_PHONE_DIGITS) continue;
    if (ISO_DAY.test(candidate)) continue;
    matches.push({ text: candidate, digits });
  }
  return matches;
}

/** True for a link that starts a call or a text message. Exceptions never apply to these. */
export function isPhoneScheme(url: string): boolean {
  return PHONE_SCHEMES.test(url);
}

/** True when Markdown source holds a link with a phone scheme (the destination is inside the text). */
export function hasPhoneSchemeInText(text: string): boolean {
  return PHONE_SCHEME_IN_TEXT.test(text);
}

/**
 * How a match is named in a message. The report goes to CI logs, so it never repeats the number: only the
 * first two characters and the digit count (the file and field say where to look).
 */
export function describeMatch(match: PhoneMatch): string {
  const shown = match.text.slice(0, 2);
  return `"${shown}…" (${match.digits} digits)`;
}
