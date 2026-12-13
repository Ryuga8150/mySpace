import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCanonicalPages,
  getFrame,
  getNotFoundPage,
  getProjectIds,
  getProjectPage,
  getSectionPage,
  getTripIds,
  getTripPage,
  resetDataCache,
} from '@/app/_data/index.ts';
import {
  DATA_FILE_ENV,
  DataFileError,
  loadSiteDocument,
  resolveDataFile,
} from '@/app/_data/load.ts';
import { PUBLIC_DATA_FILE } from '@/contract/published/index.ts';

const SAMPLE = 'fixtures/published/sample-site.json';
const sampleText = readFileSync(SAMPLE, 'utf8');
const sampleJson = () => JSON.parse(sampleText) as Record<string, unknown>;

describe('data access: loading the file (T6 criterion 1)', () => {
  it('reads the file named by MYSPACE_DATA_FILE and validates it', () => {
    const doc = loadSiteDocument({ [DATA_FILE_ENV]: SAMPLE });
    expect(doc.build.mode).toBe('public');
    expect(doc.build.sampleData).toBe(true);
    expect(doc.projects.length).toBeGreaterThan(0);
  });

  it('defaults to .generated/public/site.json, with no other fallback', () => {
    expect(resolveDataFile({}, '/repo').absolute).toBe(`/repo/${PUBLIC_DATA_FILE}`);
    // The default file is missing here: the error names it and says what to do, and never reads the fixture.
    const read = vi.fn(() => {
      throw Object.assign(new Error('missing'), { code: 'ENOENT' });
    });
    expect(() => loadSiteDocument({}, '/repo', read)).toThrow(DataFileError);
    expect(() => loadSiteDocument({}, '/repo', read)).toThrow(
      /\.generated\/public\/site\.json.*does not exist/s,
    );
    expect(() => loadSiteDocument({}, '/repo', read)).toThrow(/npm run publish/);
    for (const [path] of read.mock.calls as unknown as [string][]) {
      expect(path).toBe('/repo/.generated/public/site.json');
    }
  });

  it('fails clearly for a file that does not exist', () => {
    expect(() => loadSiteDocument({ [DATA_FILE_ENV]: 'fixtures/published/nope.json' })).toThrow(
      /fixtures\/published\/nope\.json does not exist/,
    );
  });

  it('refuses an empty variable instead of guessing', () => {
    expect(() => loadSiteDocument({ [DATA_FILE_ENV]: '  ' })).toThrow(/set but empty/);
  });

  it('fails clearly for text that is not JSON', () => {
    expect(() => loadSiteDocument({}, '/repo', () => '{ not json')).toThrow(/not valid JSON/);
  });

  it('fails clearly for JSON that is not the published shape, listing where', () => {
    const broken = sampleJson();
    delete broken['site'];
    expect(() => loadSiteDocument({}, '/repo', () => JSON.stringify(broken))).toThrow(
      /does not match the published data shape[\s\S]*site/,
    );
    expect(() => loadSiteDocument({}, '/repo', () => '[]')).toThrow(/does not match/);
  });

  it('rejects a public document that carries a draft marker', () => {
    const doc = sampleJson() as { projects: Record<string, unknown>[] };
    doc.projects[0] = { ...doc.projects[0], state: 'draft' };
    expect(() => loadSiteDocument({}, '/repo', () => JSON.stringify(doc))).toThrow(
      /does not match/,
    );
  });
});

describe('data access: the accessors hand out slices', () => {
  beforeEach(() => {
    vi.stubEnv(DATA_FILE_ENV, SAMPLE);
    resetDataCache();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    resetDataCache();
  });

  it('gives the frame only the build flags, the site values and the five tabs', () => {
    expect(Object.keys(getFrame()).sort()).toEqual(['build', 'sections', 'site']);
  });

  it('gives each section its own slice and each project and trip its own page', () => {
    expect(getSectionPage('workbench').meta.path).toBe('/workbench');
    expect(getSectionPage('home').meta.path).toBe('/');
    expect(getNotFoundPage().headline.length).toBeGreaterThan(0);
    const [projectId] = getProjectIds();
    const [tripId] = getTripIds();
    expect(getProjectPage(projectId ?? '')?.project.id).toBe(projectId);
    expect(getTripPage(tripId ?? '')?.trip.id).toBe(tripId);
    expect(getProjectPage('no-such-project')).toBeUndefined();
    expect(getTripPage('no-such-trip')).toBeUndefined();
  });

  it('lists the canonical pages: five sections, then projects, then trips', () => {
    const pages = getCanonicalPages();
    expect(pages.slice(0, 5).map((page) => page.path)).toEqual([
      '/',
      '/workbench',
      '/timeline',
      '/beyond-work',
      '/whats-next',
    ]);
    expect(pages.filter((page) => page.kind === 'project')).toHaveLength(getProjectIds().length);
    expect(pages.filter((page) => page.kind === 'trip')).toHaveLength(getTripIds().length);
  });
});
