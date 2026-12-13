import { describe, expect, it } from 'vitest';
import { describeMatch, findPhoneLike, hasPhoneSchemeInText, isPhoneScheme } from './phone.ts';

const found = (text: string, exceptions: string[] = []) =>
  findPhoneLike(text, exceptions).map((m) => m.text);

describe('findPhoneLike', () => {
  it('flags the usual shapes', () => {
    expect(found('Call 555-0100 now')).toEqual(['555-0100']);
    expect(found('Call +91 98765 43210.')).toEqual(['+91 98765 43210']);
    expect(found('9876543210')).toEqual(['9876543210']);
    expect(found('Ring (020) 7946 0958')).toEqual(['(020) 7946 0958']);
    expect(found('555.123.4567')).toEqual(['555.123.4567']);
  });

  it('leaves ordinary text alone', () => {
    expect(found('I shipped 3 features in 2024.')).toEqual([]);
    expect(found('Scored 21-19 and 21-17')).toEqual([]);
    expect(found('Version v26.15.0 of Node')).toEqual([]);
    expect(found('1,234,567 visits')).toEqual([]);
    expect(found('A short 123456 number')).toEqual([]);
  });

  it('does not match inside words, IDs or hashes', () => {
    expect(found('see photo-1234567890 and plura-log-2024-04-12')).toEqual([]);
    expect(found('hash e3f1234567890abc')).toEqual([]);
    expect(found('https://example.com/in/john-1234567890')).toEqual([]);
  });

  it('does not treat a full ISO date as a number', () => {
    expect(found('On 2024-04-12 I shipped it')).toEqual([]);
  });

  it('ignores runs of more than 15 digits', () => {
    expect(found('1234567890123456')).toEqual([]);
  });

  it('flags a year range (the owner records it as a reviewed exception)', () => {
    expect(found('Worked there 2021-2024')).toEqual(['2021-2024']);
    expect(found('Worked there 2021-2024', ['2021-2024'])).toEqual([]);
  });

  it('lets an exception cover a longer phrase around the match', () => {
    expect(found('Score 1000-2000 overall', ['Score 1000-2000'])).toEqual([]);
    expect(found('Score 1000-2000 overall, call 555-0100', ['Score 1000-2000'])).toEqual([
      '555-0100',
    ]);
  });

  it('describes a match without repeating the number', () => {
    const [match] = findPhoneLike('call 555-0100');
    expect(describeMatch(match!)).toBe('"55…" (7 digits)');
  });
});

describe('phone schemes', () => {
  it('flags links that start a call or a text', () => {
    for (const url of ['tel:+15550100', 'TEL:123', 'sms:555', 'callto:x', 'facetime:x']) {
      expect(isPhoneScheme(url), url).toBe(true);
    }
    expect(isPhoneScheme('https://example.com/tel:')).toBe(false);
    expect(isPhoneScheme('mailto:a@b.c')).toBe(false);
  });

  it('finds a phone scheme inside prose', () => {
    expect(hasPhoneSchemeInText('[call me](tel:+15550100)')).toBe(true);
    expect(hasPhoneSchemeInText('a hotel: nice')).toBe(false);
  });
});
