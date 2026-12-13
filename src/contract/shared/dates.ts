import { z } from 'zod';
import { errorUnlessMissing, ruleCheck } from './check.ts';
import { tag } from '../rules/tag.ts';

/**
 * Dates (D-051). A stored date is text whose shape records its precision:
 * `2021` (year), `2024-03` (month) or `2024-04-12` (day). A range has a start and an end, and the end can
 * be `now`. Display is always worked out from the stored value, never stored.
 */
export type DatePrecision = 'year' | 'month' | 'day';

export interface ParsedDate {
  readonly precision: DatePrecision;
  readonly year: number;
  readonly month: number | undefined;
  readonly day: number | undefined;
}

const DATE_TEXT = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const DATE_HELP = 'Write a date as 2021, 2024-03 or 2024-04-12, in quotes.';

/** Read a stored date. Returns undefined when it isn't a real calendar date. */
export function parseDate(value: string): ParsedDate | undefined {
  if (!DATE_TEXT.test(value)) return undefined;
  const parts = value.split('-');
  const year = Number(parts[0]);
  const month = parts[1] === undefined ? undefined : Number(parts[1]);
  const day = parts[2] === undefined ? undefined : Number(parts[2]);
  if (month !== undefined && (month < 1 || month > 12)) return undefined;
  if (day !== undefined && month !== undefined) {
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day < 1 || day > daysInMonth) return undefined;
  }
  const precision: DatePrecision =
    day !== undefined ? 'day' : month !== undefined ? 'month' : 'year';
  return { precision, year, month, day };
}

/** The first moment a date covers, as a sortable number (year 2024, month 03 → 2024-03-01). */
export function dateSortKey(value: ParsedDate): number {
  return value.year * 10000 + (value.month ?? 1) * 100 + (value.day ?? 1);
}

/** The last moment a date covers, as a sortable number (2024 → 2024-12-31, 2024-03 → 2024-03-31). */
export function dateEndKey(value: ParsedDate): number {
  return value.year * 10000 + (value.month ?? 12) * 100 + (value.day ?? 31);
}

export const NOW = 'now';

const dateText = z
  .string({ error: errorUnlessMissing('STRUCT-DATE-INVALID', DATE_HELP) })
  .regex(DATE_TEXT, { error: tag('STRUCT-DATE-INVALID', DATE_HELP) });

/** One date at year, month or day precision. */
export const dateValueSchema = ruleCheck(
  dateText,
  'STRUCT-DATE-INVALID',
  'That is not a real calendar date.',
  // Only judged once the text has the right shape, so a badly written date is reported once.
  (value) => !DATE_TEXT.test(value) || parseDate(value) !== undefined,
);

/** A date that must be given to the day (build-log entries). */
export const dayDateSchema = ruleCheck(
  dateValueSchema,
  'STRUCT-DATE-INVALID',
  'This date needs day precision, for example 2024-04-12.',
  (value) => parseDate(value) === undefined || parseDate(value)?.precision === 'day',
);

const dateEndSchema = z.union([z.literal(NOW), dateValueSchema]);

/** A range: a start date and an end that is a date or `now`. */
export const dateRangeSchema = ruleCheck(
  z.strictObject({ start: dateValueSchema, end: dateEndSchema }),
  'STRUCT-DATE-INVALID',
  'A range cannot end before it starts.',
  (range) => {
    if (range.end === NOW) return true;
    const start = parseDate(range.start);
    const end = parseDate(range.end);
    if (!start || !end) return true; // already reported as an invalid date
    return dateEndKey(end) >= dateSortKey(start);
  },
  ['end'],
);

/** A project's date: a start date, or a range (content-model.md §4.2). */
export const dateOrRangeSchema = z.union([dateValueSchema, dateRangeSchema]);

export type DateRange = z.output<typeof dateRangeSchema>;
export type DateOrRange = z.output<typeof dateOrRangeSchema>;

/** True when a range ends in "now" (used by the whole-site role rule and the hero sub-line). */
export function endsInNow(value: DateOrRange | undefined): boolean {
  return typeof value === 'object' && value.end === NOW;
}
