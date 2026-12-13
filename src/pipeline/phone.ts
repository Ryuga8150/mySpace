/**
 * The phone-number check (SAFE-PHONE-LIKE, D-055, D-010). The owner's number is never published, so
 * anything that looks like a phone number in published text or in a link destination blocks publishing,
 * unless the owner has reviewed that exact text and recorded it in the site settings (a score, a year
 * range, a statistic).
 *
 * The text is normalised first, so a number cannot be hidden by how it is typed: HTML entities and
 * `\uXXXX` / backslash escapes are decoded, the text is put through NFKC (fullwidth and compatibility
 * characters become plain ones), invisible format characters (zero-width space and joiners, word joiner,
 * bidi marks, soft hyphen) are removed, and every Unicode decimal digit (Arabic-Indic, Devanagari, ...)
 * becomes an ASCII digit.
 *
 * "Looks like a phone number": a run of digits holding 7 to 15 digits, with up to three separators between
 * digits (whitespace of any kind, `. : / _ ( )`, a comma with no space after it, and every dash-like character), an optional leading `+`
 * and `(`. It may be glued to letters or underscores (`Phone-9876543210`, `ph9876543210`,
 * `987-654-3210x123`), because a number does not stop being a number next to a letter. Two things are not
 * numbers: a full ISO date (2024-04-12), and a few digits inside a long hexadecimal hash or a `sample-`
 * fixture ID.
 *
 * A reviewed exception matches a WHOLE candidate (same digits and groups, whatever the separators), never
 * a part of one: an exception `3210` does not hide `98765 43210`.
 *
 * Links with a phone scheme (tel:, sms:, callto:, facetime:, whatsapp:) always match, with no exception.
 */

export const MIN_PHONE_DIGITS = 7;
export const MAX_PHONE_DIGITS = 15;

// A comma separates digits only when no space follows it: "98765,43210" is a number, "2021, 2022" is a list.
const SEPARATOR = String.raw`(?:[\s().:/_\p{Pd}\u2212]|,(?!\s))`;
const CANDIDATE = new RegExp(String.raw`(?<!\d)\+?\(?\d(?:${SEPARATOR}{0,3}\d)*`, 'gu');
const ISO_DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const PHONE_SCHEMES = /^\s*(tel|sms|callto|facetime|facetime-audio|whatsapp):/i;
const PHONE_SCHEME_IN_TEXT = /(?<![\w-])(tel|sms|callto|facetime|facetime-audio|whatsapp):/i;

/** Invisible characters outside the Cf category (U+034F, U+FE00-FE0F, U+180B-180D, U+115F, U+1160, U+3164, U+FFA0, U+2800). */
const INVISIBLE = /[\u034F\uFE00-\uFE0F\u180B-\u180D\u115F\u1160\u3164\uFFA0\u2800]/g;

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  hairsp: ' ',
  numsp: ' ',
  puncsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  hyphen: '-',
  dash: '-',
  ndash: '–',
  mdash: '—',
  minus: '−',
  shy: '',
  zwj: '',
  zwnj: '',
  lpar: '(',
  rpar: ')',
  period: '.',
  comma: ',',
  colon: ':',
  sol: '/',
  lowbar: '_',
  plus: '+',
  Tab: ' ',
  NewLine: ' ',
};

function fromCodePoint(code: number): string {
  return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
    ? String.fromCodePoint(code)
    : '';
}

/** The ASCII digit for any Unicode decimal digit: its position in its own run of ten. */
function asciiDigit(char: string): string {
  const isDigit = (code: number): boolean => /^\p{Nd}$/u.test(String.fromCodePoint(code));
  const code = char.codePointAt(0) ?? 0;
  let start = code;
  while (start > 0 && isDigit(start - 1)) start -= 1;
  return String((code - start) % 10);
}

/**
 * The text as a reader would see its characters: entities and escapes decoded, NFKC, invisible characters
 * removed, every digit ASCII. Used by every phone check and by the message redaction.
 */
export function normalise(text: string): string {
  let result = text
    // entities, once (`&amp;#57;` stays `&#57;`, as a browser shows it)
    .replace(/&#x([0-9a-f]{1,6});?/gi, (_, hex: string) => fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d{1,7});?/g, (_, decimal: string) => fromCodePoint(Number.parseInt(decimal, 10)))
    .replace(/&([A-Za-z]+);/g, (whole, name: string) => NAMED_ENTITIES[name] ?? whole)
    // JSON and JavaScript escapes
    .replace(/\\u([0-9a-f]{4})/gi, (_, hex: string) => fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/\\x([0-9a-f]{2})/gi, (_, hex: string) => fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/\\[nrt]/g, ' ')
    // a Markdown backslash escape: `987\-654\-3210`
    .replace(/\\([\s!-/:-@[-`{-~])/g, '$1');
  result = result.normalize('NFKC');
  result = result.replace(/\p{Cf}/gu, '').replace(/[^\P{Cc}\s]/gu, '');
  // Characters that show nothing but are not format characters: combining grapheme joiner, variation
  // selectors, Mongolian free variation selectors, Hangul fillers, braille blank.
  result = result.replace(INVISIBLE, '');
  return result.replace(/\p{Nd}/gu, (char) => (/^[0-9]$/.test(char) ? char : asciiDigit(char)));
}

export interface PhoneMatch {
  readonly text: string;
  readonly digits: number;
}

interface Span extends PhoneMatch {
  readonly start: number;
  readonly end: number;
}

/** Splits an over-long run (more than 15 digits, in several groups) into windows of 7 to 15 digits. */
function windowsOf(text: string, offset: number): Span[] {
  const groups = [...text.matchAll(/\d+/g)].map((group) => ({
    start: offset + (group.index ?? 0),
    end: offset + (group.index ?? 0) + group[0].length,
    digits: group[0].length,
  }));
  const spans: Span[] = [];
  let first = 0;
  while (first < groups.length) {
    let total = 0;
    let last = first - 1;
    while (last + 1 < groups.length && total + groups[last + 1]!.digits <= MAX_PHONE_DIGITS) {
      last += 1;
      total += groups[last]!.digits;
    }
    if (last >= first && total >= MIN_PHONE_DIGITS) {
      spans.push({ start: groups[first]!.start, end: groups[last]!.end, text: '', digits: total });
      first = last + 1;
    } else {
      first += 1;
    }
  }
  return spans;
}

/** True when the digits are only part of a long hexadecimal hash (a build hash, a commit ID). */
function insideHash(text: string, start: number, end: number): boolean {
  const isHex = (char: string | undefined): boolean => char !== undefined && /[0-9a-f]/i.test(char);
  let from = start;
  while (from > 0 && isHex(text[from - 1])) from -= 1;
  let to = end;
  while (to < text.length && isHex(text[to])) to += 1;
  return (from < start || to > end) && to - from >= 16;
}

/** True when the digits end a fixture ID such as `sample-project-1234567`. */
function endsFixtureId(text: string, start: number): boolean {
  return /(?<![a-z0-9-])sample(?:-[a-z0-9]+)*-$/.test(text.slice(0, start));
}

/**
 * True for the arguments of a CSS or script function call, `rgba(255,255,255,.3)` or
 * `cubic-bezier(.25,.46,.45,.94)`: a bracket straight after a name, only numbers and commas, no closing
 * bracket. The page's styles also travel inside its data, so these appear in every build. A written phone
 * number does not look like this (it has a closing bracket, or a space and a country code).
 */
function isFunctionArguments(text: string, start: number, raw: string): boolean {
  if (!/^\(?\.?\d+(?:\.\d+)?(?:,\s?\.?\d+(?:\.\d+)?)*$/.test(raw)) return false;
  const before = text.slice(0, start);
  return raw.startsWith('(')
    ? /[A-Za-z0-9_-]$/.test(before)
    : /[A-Za-z0-9_-]\([\d.,\s]*$/.test(before);
}

/**
 * A complete ISO date, with an optional time (`2024-05-20`, `2024-05-20T10:30`, `2024-05-20 10:30:15`). It is
 * a hard boundary: two dates side by side are two dates, and a number next to a date is still found.
 */
const ISO_DATE_TIME =
  /(?<!\d)\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?(?!\d)/g;

/** The text with every complete ISO date replaced by `|` of the same length (so positions stay the same). */
function maskDates(text: string): string {
  return text.replace(ISO_DATE_TIME, (date) => '|'.repeat(date.length));
}

/** Every phone-like candidate in already-normalised text, before exceptions. */
function scan(unmasked: string): Span[] {
  const normalised = maskDates(unmasked);
  const spans: Span[] = [];
  for (const found of normalised.matchAll(CANDIDATE)) {
    const raw = found[0];
    const index = found.index ?? 0;
    const digits = raw.replace(/\D/g, '').length;
    if (digits < MIN_PHONE_DIGITS) continue;
    if (isFunctionArguments(normalised, index, raw)) continue;
    if (digits > MAX_PHONE_DIGITS) {
      if (/^[+(]*\d+$/.test(raw)) continue; // one long number: not a phone number
      for (const part of windowsOf(raw, index)) {
        spans.push({ ...part, text: normalised.slice(part.start, part.end) });
      }
      continue;
    }
    if (ISO_DAY.test(raw)) continue;
    const firstDigit = index + raw.search(/\d/);
    if (insideHash(normalised, firstDigit, index + raw.length)) continue;
    if (endsFixtureId(normalised, index)) continue;
    spans.push({ start: index, end: index + raw.length, text: raw, digits });
  }
  return spans.filter((span) => !ISO_DAY.test(span.text));
}

/** What identifies a candidate for the exception check: its digits, whatever the separators between them. */
function keyOf(text: string): string {
  return text.replace(/\D/g, '');
}

function exceptionKeys(exceptions: readonly string[]): Set<string> {
  const keys = new Set<string>();
  for (const exception of exceptions) {
    for (const span of scan(normalise(exception))) keys.add(keyOf(span.text));
  }
  return keys;
}

/** Every phone-like run in a piece of text that is not a reviewed exception (a whole candidate match). */
export function findPhoneLike(text: string, exceptions: readonly string[] = []): PhoneMatch[] {
  const allowed = exceptionKeys(exceptions);
  return scan(normalise(text))
    .filter((span) => !allowed.has(keyOf(span.text)))
    .map(({ text: found, digits }) => ({ text: found, digits }));
}

/** True for a link that starts a call or a text message. Exceptions never apply to these. */
export function isPhoneScheme(url: string): boolean {
  return PHONE_SCHEMES.test(normalise(url));
}

/** True when text holds a link with a phone scheme (the destination is inside the text). */
export function hasPhoneSchemeInText(text: string): boolean {
  return PHONE_SCHEME_IN_TEXT.test(normalise(text));
}

/**
 * How a match is named in a message. The report goes to CI logs, so it never repeats the number: only the
 * first two characters and the digit count (the file and field say where to look).
 */
export function describeMatch(match: PhoneMatch): string {
  const shown = match.text.replace(/^\D*/, '').slice(0, 2);
  return `"${shown}…" (${match.digits} digits)`;
}

export const REDACTED = '[number removed]';

/**
 * The one redaction every message and log line passes through: phone-like text is replaced, whatever rule
 * echoed it (a link address, a tag or skill name, a file name). No exceptions apply: a log never needs the
 * number. Text without a phone-like run is returned untouched.
 */
export function redactPhoneLike(text: string): string {
  const normalised = normalise(text);
  const spans = scan(normalised);
  if (spans.length === 0) return text;
  let result = normalised;
  for (const span of [...spans].sort((a, b) => b.start - a.start)) {
    result = result.slice(0, span.start) + REDACTED + result.slice(span.end);
  }
  return result;
}
