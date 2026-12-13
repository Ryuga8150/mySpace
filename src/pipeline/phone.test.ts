import { describe, expect, it } from 'vitest';
import {
  describeMatch,
  findPhoneLike,
  hasPhoneSchemeInText,
  isPhoneScheme,
  normalise,
  redactPhoneLike,
  REDACTED,
} from './phone.ts';

const found = (text: string, exceptions: string[] = []) =>
  findPhoneLike(text, exceptions).map((m) => m.text);
const flagged = (text: string, exceptions: string[] = []) =>
  findPhoneLike(text, exceptions).length > 0;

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
    expect(found('A short 123456 number')).toEqual([]);
    expect(found('Roles in 2021 and 2022, then 2023')).toEqual([]);
    // a comma followed by a space is not a separator: a list of years in a sentence passes
    expect(found('in 2021, 2022 and 2023')).toEqual([]);
    expect(found('Active 2019, 2020, 2021 and 2022, 2023')).toEqual([]);
    expect(found('2019, 2020, 2021')).toEqual([]);
    expect(found('Scores 100, 200, 300, 400')).toEqual([]);
  });

  it('leaves the numbers in style and script function calls alone', () => {
    expect(found('a{color:rgba(255,255,255,.3)}')).toEqual([]);
    expect(found('rgba(255, 255, 255, 0.3) and cubic-bezier(.25,.46,.45,.94)')).toEqual([]);
    expect(found('translate3d(100,200,300)')).toEqual([]);
    // a written number with a bracket after a word is still a number
    expect(found('Call(987) 654-3210')).toEqual(['(987) 654-3210']);
    expect(found('Call (987,654,3210)')).toEqual(['(987,654,3210']);
  });

  it('a comma with no space after it still counts as a separator', () => {
    expect(found('98765,43210')).toEqual(['98765,43210']);
    expect(found('call 987,654,3210 now')).toEqual(['987,654,3210']);
    expect(found('Active 2019,2020,2021')).toEqual(['2019,2020,2021']);
    expect(found('98765 ,43210')).toEqual(['98765 ,43210']);
    // a comma then a space ends the run, so each side is judged alone
    expect(found('98765, 43210')).toEqual([]);
    expect(found('9876543, 21')).toEqual(['9876543']);
  });

  it('treats a complete ISO date, with or without a time, as a hard boundary', () => {
    expect(found('2024-05-20 2024-05-20')).toEqual([]);
    expect(found('2024-05-20|2024-05-20')).toEqual([]);
    expect(found('Dates 2024-05-20, 2024-05-21 and 2024-05-22')).toEqual([]);
    expect(found('2024-05-20T10:30 2024-05-21T11:45:10Z')).toEqual([]);
    expect(found('2024-05-20 10:30 2024-05-21 11:45:10')).toEqual([]);
    expect(found('2024-05-20T10:30:00.123+05:30')).toEqual([]);
    // a number next to a date is still a number
    expect(found('2024-05-20 call 98765 43210')).toEqual(['98765 43210']);
    expect(found('98765 43210 2024-05-20')).toEqual(['98765 43210']);
    expect(found('2024-05-20 98765 43210')).toEqual(['98765 43210']);
    expect(found('on 2024-05-20T10:30 call 9876543210')).toEqual(['9876543210']);
    // not a complete date: still read as digits
    expect(flagged('2024-13-45 2024-99-99')).toBe(true);
    expect(redactPhoneLike('built 2024-05-20 for 98765 43210')).toBe(
      `built 2024-05-20 for ${REDACTED}`,
    );
  });

  it('flags a grouped number (the owner records it as a reviewed exception)', () => {
    expect(found('1,234,567 visits')).toEqual(['1,234,567']);
    expect(found('1,234,567 visits', ['1,234,567'])).toEqual([]);
  });

  it('does not match a few digits inside a long hash or a fixture ID', () => {
    expect(found('hash e3f1234567890abc')).toEqual([]);
    expect(found('chunk page-3f2a1b9c8d7e6f50.js')).toEqual([]);
    expect(found('see sample-project-1234567 and sample-moment-12345678')).toEqual([]);
    expect(found('plura-log-2024-04-12')).toEqual([]);
  });

  it('does not treat a full ISO date as a number', () => {
    expect(found('On 2024-04-12 I shipped it')).toEqual([]);
  });

  it('ignores one run of more than 15 digits, but finds a number inside a longer run of groups', () => {
    expect(found('1234567890123456')).toEqual([]);
    expect(flagged('call 98765 43210 12345 67890 12345')).toBe(true);
  });

  it('flags years joined by a comma with no space (the owner records it as a reviewed exception)', () => {
    expect(found('Roles in 2021,2022')).toEqual(['2021,2022']);
  });

  it('flags a year range (the owner records it as a reviewed exception)', () => {
    expect(found('Worked there 2021-2024')).toEqual(['2021-2024']);
    expect(found('Worked there 2021-2024', ['2021-2024'])).toEqual([]);
  });

  it('describes a match without repeating the number', () => {
    const [match] = findPhoneLike('call 555-0100');
    expect(describeMatch(match!)).toBe('"55…" (7 digits)');
  });
});

describe('findPhoneLike: evasions are caught (D-010)', () => {
  const PHONE = '9876543210';

  it('invisible and format characters between digits', () => {
    const invisibles: Record<string, string> = {
      'zero-width space': '​',
      'zero-width joiner': '‍',
      'zero-width non-joiner': '‌',
      'word joiner': '⁠',
      'left-to-right mark': '‎',
      'right-to-left mark': '‏',
      'soft hyphen': '­',
      BOM: '﻿',
      'bidi isolate': '⁦',
    };
    for (const [name, char] of Object.entries(invisibles)) {
      expect(found(`98765${char}43210`), name).toEqual([`9876543210`]);
      expect(found([...PHONE].join(char)), name).toEqual([PHONE]);
    }
  });

  it('digits in other scripts', () => {
    const scripts: Record<string, string> = {
      fullwidth: '９８７６５４３２１０',
      'Arabic-Indic': '٩٨٧٦٥٤٣٢١٠',
      'Extended Arabic-Indic': '۹۸۷۶۵۴۳۲۱۰',
      Devanagari: '९८७६५४३२१०',
      Bengali: '৯৮৭৬৫৪৩২১০',
      Thai: '๙๘๗๖๕๔๓๒๑๐',
      'mathematical bold': '𝟗𝟖𝟕𝟔𝟓𝟒𝟑𝟐𝟏𝟎',
      'mixed scripts': '98٧٦5४३2१0',
    };
    for (const [name, digits] of Object.entries(scripts)) {
      expect(found(`call ${digits}`), name).toEqual([PHONE]);
    }
    expect(normalise('९८७ ٦٥')).toBe('987 65');
  });

  it('invisible characters outside the format category', () => {
    const invisibles: Record<string, string> = {
      'combining grapheme joiner U+034F': '\u034F',
      'variation selector U+FE00': '\uFE00',
      'variation selector U+FE0F': '\uFE0F',
      'Mongolian selector U+180B': '\u180B',
      'Mongolian selector U+180C': '\u180C',
      'Mongolian selector U+180D': '\u180D',
      'Hangul choseong filler U+115F': '\u115F',
      'Hangul jungseong filler U+1160': '\u1160',
      'Hangul filler U+3164': '\u3164',
      'halfwidth Hangul filler U+FFA0': '\uFFA0',
      'braille blank U+2800': '\u2800',
    };
    for (const [name, char] of Object.entries(invisibles)) {
      expect(found(`98765${char}43210`), name).toEqual([PHONE]);
      expect(found([...PHONE].join(char)), name).toEqual([PHONE]);
    }
  });

  it('every kind of separator', () => {
    const separators = [
      ' ',
      ' ',
      ' ',
      '　',
      '\t',
      '.',
      ',',
      ':',
      '/',
      '_',
      '-',
      '‐', // hyphen
      '‑', // non-breaking hyphen
      '‒', // figure dash
      '–', // en dash
      '—', // em dash
      '―', // horizontal bar
      '−', // minus sign
      '﹣', // small hyphen-minus
      '－', // fullwidth hyphen-minus
      '. ',
      ' - ',
    ];
    for (const separator of separators) {
      expect(flagged(`98765${separator}43210`), JSON.stringify(separator)).toBe(true);
    }
    expect(flagged('(987) 654/3210')).toBe(true);
    expect(flagged('987:654:3210')).toBe(true);
  });

  it('a number glued to letters, underscores and extensions', () => {
    expect(found('Phone-9876543210')).toEqual([PHONE]);
    expect(found('ph9876543210')).toEqual([PHONE]);
    expect(found('_9876543210_')).toEqual([PHONE]);
    expect(found('tel9876543210')).toEqual([PHONE]);
    expect(found('987-654-3210x123')).toEqual(['987-654-3210']);
    expect(found('call:9876543210!')).toEqual([PHONE]);
    expect(found('photo-1234567890')).toEqual(['1234567890']);
  });

  it('HTML entities', () => {
    expect(flagged('98765&nbsp;43210')).toBe(true);
    expect(flagged('98765&ensp;43210')).toBe(true);
    expect(flagged('&#57;876543210')).toBe(true);
    expect(flagged('&#x39;876543210')).toBe(true);
    expect(flagged('98765&#32;43210')).toBe(true);
    expect(flagged('98765&#45;43210')).toBe(true);
    expect(flagged('98765&ndash;43210')).toBe(true);
    expect(flagged('98765&shy;43210')).toBe(true);
    expect(flagged('98765&zwj;43210')).toBe(true);
    expect(flagged('&#1641;&#1640;&#1639;&#1638;&#1637;&#1636;&#1635;&#1634;&#1633;&#1632;')).toBe(
      true,
    );
    // an escaped ampersand is shown as text, and decoded only once
    expect(normalise('&amp;#57;')).toBe('&#57;');
  });

  it('backslash escapes', () => {
    expect(flagged(String.raw`987\-654\-3210`)).toBe(true);
    expect(flagged(String.raw`98765\ 43210`)).toBe(true);
    expect(flagged(String.raw`98765\.43210`)).toBe(true);
    expect(flagged(String.raw`9876543210`)).toBe(true);
    expect(flagged(String.raw`9876543210`)).toBe(true);
    expect(flagged(String.raw`\x39876543210`)).toBe(true);
    expect(flagged(String.raw`98765\n43210`)).toBe(true);
  });
});

describe('reviewed exceptions match a whole candidate', () => {
  it('a short exception does not hide part of a number', () => {
    expect(found('call 98765 43210', ['3210'])).toEqual(['98765 43210']);
    expect(found('call 98765 43210', ['43210'])).toEqual(['98765 43210']);
    expect(found('call 98765 43210', ['98765'])).toEqual(['98765 43210']);
  });

  it('an exception that is exactly the candidate hides it, whatever the separators', () => {
    expect(found('call 98765 43210', ['98765 43210'])).toEqual([]);
    expect(found('call 98765-43210', ['98765 43210'])).toEqual([]);
    expect(found('call 98765 43210', ['98765​43210'])).toEqual([]);
    expect(found('call ९८७६५ ४३२१०', ['98765 43210'])).toEqual([]);
  });

  it('hides only the candidates it names', () => {
    expect(found('21-19 on 1000-2000 and 555-0100', ['1000-2000'])).toEqual(['555-0100']);
  });

  it('does not let an exception mask a longer number it sits inside', () => {
    expect(found('9876543210', ['98765'])).toEqual(['9876543210']);
    expect(found('2021-2024 and 98765 43210', ['2021-2024'])).toEqual(['98765 43210']);
  });

  it('an exception written as a phrase covers the number in it', () => {
    expect(found('Score 1000-2000 overall', ['Score 1000-2000'])).toEqual([]);
  });
});

describe('phone schemes', () => {
  it('flags links that start a call or a text', () => {
    for (const url of [
      'tel:+15550100',
      'TEL:123',
      'sms:555',
      'callto:x',
      'facetime:x',
      'whatsapp://send?x=1',
      '​tel:123',
      'ｔｅｌ:123',
    ]) {
      expect(isPhoneScheme(url), url).toBe(true);
    }
    expect(isPhoneScheme('https://example.com/tel:')).toBe(false);
    expect(isPhoneScheme('mailto:a@b.c')).toBe(false);
  });

  it('finds a phone scheme inside prose', () => {
    expect(hasPhoneSchemeInText('[call me](tel:+15550100)')).toBe(true);
    expect(hasPhoneSchemeInText('<sms:+15550100>')).toBe(true);
    expect(hasPhoneSchemeInText('a hotel: nice')).toBe(false);
  });
});

describe('redactPhoneLike', () => {
  it('replaces a phone-like run, in any form, and leaves the rest', () => {
    expect(redactPhoneLike('The link address "tel:+91 98765 43210" is not allowed.')).toBe(
      `The link address "tel:${REDACTED}" is not allowed.`,
    );
    expect(redactPhoneLike('tag "９８７６５４３２１０" is not listed')).toBe(
      `tag "${REDACTED}" is not listed`,
    );
    expect(redactPhoneLike('skill "Phone-9876543210"')).toBe(`skill "Phone-${REDACTED}"`);
    expect(redactPhoneLike('a 98765 43210 and a 555-0100')).toBe(`a ${REDACTED} and a ${REDACTED}`);
  });

  it('returns text without a number as it was', () => {
    const text = 'Unterminated café “quote” – 12 of 2024-04-12, sample-project-1234567';
    expect(redactPhoneLike(text)).toBe(text);
  });
});
