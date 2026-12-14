import { describe, expect, it } from 'vitest';
import {
  dateOrRangeSchema,
  dateRangeSchema,
  dateSortKey,
  dateValueSchema,
  dayDateSchema,
  endsInNow,
  parseDate,
} from './dates.ts';

describe('dates (D-051)', () => {
  it('records precision as year, month or day', () => {
    expect(parseDate('2021')?.precision).toBe('year');
    expect(parseDate('2024-03')?.precision).toBe('month');
    expect(parseDate('2024-04-12')?.precision).toBe('day');
  });

  it('rejects things that are not real calendar dates', () => {
    for (const bad of [
      '2024-13',
      '2024-00',
      '2025-02-29',
      '2024-02-30',
      '24-01',
      '2024-1',
      'now',
      '',
    ]) {
      expect(parseDate(bad), bad).toBeUndefined();
      expect(dateValueSchema.safeParse(bad).success, bad).toBe(false);
    }
    expect(parseDate('2024-02-29')).toBeDefined(); // leap day
  });

  it('only accepts text, so an unquoted YAML year is an error', () => {
    expect(dateValueSchema.safeParse(2024).success).toBe(false);
  });

  it('requires day precision where asked', () => {
    expect(dayDateSchema.safeParse('2024-04-12').success).toBe(true);
    expect(dayDateSchema.safeParse('2024-04').success).toBe(false);
  });

  it('accepts a range whose end is a date or "now", and rejects an end before the start', () => {
    expect(dateRangeSchema.safeParse({ start: '2021', end: 'now' }).success).toBe(true);
    expect(dateRangeSchema.safeParse({ start: '2021', end: '2021-06' }).success).toBe(true);
    expect(dateRangeSchema.safeParse({ start: '2021-06', end: '2021' }).success).toBe(true); // same year
    expect(dateRangeSchema.safeParse({ start: '2022', end: '2021-12' }).success).toBe(false);
    expect(dateRangeSchema.safeParse({ start: 'now', end: '2021' }).success).toBe(false);
    expect(dateRangeSchema.safeParse({ start: '2021' }).success).toBe(false);
  });

  it('lets a project date be a start date or a range', () => {
    expect(dateOrRangeSchema.safeParse('2024-03').success).toBe(true);
    expect(dateOrRangeSchema.safeParse({ start: '2024-03', end: 'now' }).success).toBe(true);
    expect(dateOrRangeSchema.safeParse('soon').success).toBe(false);
  });

  it('orders dates by the start of the period they cover', () => {
    const key = (value: string) => dateSortKey(parseDate(value)!);
    expect(key('2024')).toBeLessThan(key('2024-03'));
    expect(key('2024-03')).toBeLessThan(key('2024-03-02'));
    expect(key('2023-12-31')).toBeLessThan(key('2024'));
  });

  it('knows when a range ends in now', () => {
    expect(endsInNow({ start: '2024', end: 'now' })).toBe(true);
    expect(endsInNow({ start: '2024', end: '2025' })).toBe(false);
    expect(endsInNow('2024')).toBe(false);
    expect(endsInNow(undefined)).toBe(false);
  });
});
