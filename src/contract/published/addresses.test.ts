import { describe, expect, it } from 'vitest';
import { ENTRY_TYPES } from '../entries/index.ts';
import { SECTIONS } from '../blocks/blocks.ts';
import {
  ENTRY_TYPE_NAMES,
  SECTION_IDS,
  SECTION_PATHS,
  entryHref,
  hrefMatchesType,
  projectPath,
  splitHref,
  tripPath,
} from './addresses.ts';
import { hrefSchema, pathSchema } from './primitives.ts';

describe('addresses (overview.md §6)', () => {
  it('lists the same entry types and sections as the contract', () => {
    expect([...ENTRY_TYPE_NAMES].sort()).toEqual([...ENTRY_TYPES].sort());
    expect([...SECTION_IDS, 'not-found'].sort()).toEqual([...SECTIONS].sort());
  });

  it('gives the section addresses of the address table', () => {
    expect(SECTION_PATHS).toEqual({
      home: '/',
      workbench: '/workbench',
      timeline: '/timeline',
      'beyond-work': '/beyond-work',
      'whats-next': '/whats-next',
    });
  });

  it('builds the example addresses of overview §6', () => {
    expect(projectPath('plura')).toBe('/projects/plura');
    expect(tripPath('thailand-2026')).toBe('/trips/thailand-2026');
    expect(entryHref('case-study', 'ion-data-heavy-screens')).toBe(
      '/timeline#ion-data-heavy-screens',
    );
    expect(entryHref('build-log-entry', 'plura-log-2024-04-12', 'plura')).toBe(
      '/projects/plura#plura-log-2024-04-12',
    );
    expect(entryHref('ticket', 'ticket-01')).toBe('/whats-next#ticket-01');
    for (const type of ['role', 'education', 'moment'] as const) {
      expect(entryHref(type, 'x-1')).toBe('/timeline#x-1');
    }
    expect(() => entryHref('build-log-entry', 'x')).toThrow();
  });

  it('matches an address to its type and ID', () => {
    expect(hrefMatchesType('project', 'plura', '/projects/plura')).toBe(true);
    expect(hrefMatchesType('project', 'plura', '/projects/natours')).toBe(false);
    expect(hrefMatchesType('role', 'ion', '/projects/ion')).toBe(false);
    expect(hrefMatchesType('build-log-entry', 'log-1', '/projects/plura#log-1')).toBe(true);
    expect(hrefMatchesType('build-log-entry', 'log-1', '/timeline#log-1')).toBe(false);
  });

  it('splits an address into page and fragment', () => {
    expect(splitHref('/timeline#a-b')).toEqual({ path: '/timeline', fragment: 'a-b' });
    expect(splitHref('/')).toEqual({ path: '/', fragment: undefined });
  });

  it('accepts only lowercase, hyphenated paths', () => {
    for (const ok of ['/', '/workbench', '/projects/plura', '/timeline#a-1']) {
      expect(hrefSchema.safeParse(ok).success, ok).toBe(true);
    }
    for (const bad of [
      '',
      'timeline',
      '/Timeline',
      '/a_b',
      '/a//b',
      'https://x.com/',
      '/a/',
      '/a#',
    ]) {
      expect(hrefSchema.safeParse(bad).success, bad).toBe(false);
    }
    expect(pathSchema.safeParse('/timeline#a').success).toBe(false);
  });
});
