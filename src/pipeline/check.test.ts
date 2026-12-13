import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RULES } from '../contract/index.ts';
import { checkFiles } from './check.ts';
import { externalLinks, unreachableLinkWarnings } from './links.ts';
import { verifyOutput } from './verify.ts';
import { ruleSets, validFiles, validFilesWith } from './test-support.ts';

const codesOf = (outcome: { findings: readonly { code: string }[] }) =>
  new Set(outcome.findings.map((f) => f.code));

describe('the valid fixture set', () => {
  it('passes every check with nothing to report', () => {
    const outcome = checkFiles(validFiles());
    expect(outcome.findings).toEqual([]);
    expect(outcome.ok).toBe(true);
    expect(outcome.fileCount).toBe(26);
  });
});

/** The rules whose fixtures are content sets. The three output-stage rules are proven at the end of this file. */
const OUTPUT_RULES = ['DRAFT-IN-OUTPUT', 'MEDIA-OUTPUT-COPY', 'WARN-LINK-UNREACHABLE'];
const CASES: Record<string, 'content' | 'output'> = Object.fromEntries(
  RULES.map((rule) => [rule.id, rule.stage === 'output' ? 'output' : 'content']),
);

describe('rule fixtures: every content rule is proven by an isolated content set', () => {
  for (const rule of RULES) {
    if (CASES[rule.id] !== 'content') continue;
    describe(rule.id, () => {
      // The schema warnings are run as whole sets with the shared baseline featured project.
      const sets = ruleSets(rule.id, {
        withBaseline: rule.owner !== 'T5' && rule.severity === 'warning',
      });
      it('has at least one content set', () => {
        expect(sets.length).toBeGreaterThan(0);
      });
      for (const set of sets) {
        it(`${set.name}: triggers ${rule.id} and nothing else, as a ${rule.severity}`, () => {
          // Rules the pipeline owns are checked as a whole set. Rules the contract enforces file by file
          // are checked file by file, as T2 and T3 defined them.
          // A warning is always run as a whole set (with its baseline featured project), so the set as a
          // whole is shown to trigger only that warning.
          const wholeSet = rule.owner === 'T5' || rule.severity === 'warning';
          const subjects = wholeSet ? [set.files] : set.files.map((file) => [file]);
          for (const files of subjects) {
            const outcome = checkFiles(files, { crossEntry: wholeSet });
            expect(codesOf(outcome), files.map((f) => f.path).join(', ')).toEqual(
              new Set([rule.id]),
            );
            for (const finding of outcome.findings) expect(finding.severity).toBe(rule.severity);
            // An error blocks publishing; a warning never does.
            expect(outcome.ok).toBe(rule.severity === 'warning');
          }
        });
      }
    });
  }

  it('every warning set passes the check: publishing goes ahead', () => {
    for (const rule of RULES.filter((r) => r.severity === 'warning' && r.stage !== 'output')) {
      for (const set of ruleSets(rule.id, { withBaseline: rule.owner !== 'T5' })) {
        const outcome = checkFiles(set.files);
        expect(outcome.ok, set.name).toBe(true);
        expect(outcome.errors, set.name).toEqual([]);
        expect(
          outcome.warnings.map((w) => w.code),
          set.name,
        ).toEqual([rule.id]);
        // every warning set holds the featured baseline project, so no whole-site rule is involved
        expect(
          set.files.some((f) => f.path.endsWith('baseline-featured-project.md')),
          set.name,
        ).toBe(true);
      }
    }
  });

  it('SITE-FEATURED-PROJECT is triggered by both none and two', () => {
    const messages = ruleSets('SITE-FEATURED-PROJECT').map(
      (set) => checkFiles(set.files).errors[0]?.message ?? '',
    );
    expect(messages[0]).toMatch(/No published project is featured/);
    expect(messages[1]).toMatch(/2 published projects are featured/);
  });

  it('ID-DUPLICATE reports the second use, naming the file of the first', () => {
    const [two] = ruleSets('ID-DUPLICATE').filter((s) => s.name.endsWith('two-projects'));
    const finding = checkFiles(two!.files).errors[0]!;
    expect(finding.message).toContain('sample-project-a');
    expect(finding.message).toContain('project-a');
  });

  it('REF-DRAFT also covers a published build-log entry inside a draft project', () => {
    const [set] = ruleSets('REF-DRAFT').filter((s) =>
      s.name.endsWith('build-log-in-draft-project'),
    );
    expect(
      checkFiles(set!.files)
        .errors.map((e) => e.message)
        .join(' '),
    ).toMatch(/build-log entry/);
  });

  it('cross-entry rules wait until every file is understood', () => {
    const broken = validFilesWith({
      replace: { 'sample-role-now.md': (text) => text.replace('company: Sample Company\n', '') },
    });
    const outcome = checkFiles(broken);
    expect(outcome.crossEntrySkipped).toBe(true);
    expect(codesOf(outcome)).toEqual(new Set(['STRUCT-REQUIRED-FIELD']));
  });
});

describe('the catalogue is fully covered', () => {
  it('has 28 rules: 22 errors and 6 warnings', () => {
    expect(RULES).toHaveLength(28);
    expect(RULES.filter((r) => r.severity === 'error')).toHaveLength(22);
    expect(RULES.filter((r) => r.severity === 'warning')).toHaveLength(6);
  });

  it('has exactly three output-stage rules, each proven below', () => {
    expect(
      RULES.filter((r) => r.stage === 'output')
        .map((r) => r.id)
        .sort(),
    ).toEqual(OUTPUT_RULES);
  });

  it('has a fixture folder for every content rule', () => {
    for (const rule of RULES) {
      if (rule.stage === 'output') continue;
      expect(ruleSets(rule.id).length, rule.id).toBeGreaterThan(0);
    }
  });
});

describe('rule coverage: the three output-stage rules', () => {
  const tempOut = (files: Record<string, string>): string => {
    const dir = mkdtempSync(join(tmpdir(), 'myspace-out-'));
    for (const [path, text] of Object.entries(files)) {
      const full = join(dir, path);
      mkdirSync(join(full, '..'), { recursive: true });
      writeFileSync(full, text);
    }
    return dir;
  };
  const verify = (
    files: Record<string, string>,
    leaks = { draftIds: [] as string[], tempValues: [] as string[] },
  ) =>
    verifyOutput({
      outDir: tempOut({ '404.html': '<p>x</p>', ...files }),
      releaseMode: false,
      numberExceptions: [],
      leaks,
    });

  it('MEDIA-OUTPUT-COPY (error): an image in out/ is reported', () => {
    const result = verify({ 'photos/trip.jpg': 'x' });
    expect(result.findings.map((f) => [f.code, f.severity])).toEqual([
      ['MEDIA-OUTPUT-COPY', 'error'],
    ]);
  });

  it('DRAFT-IN-OUTPUT (error): a draft ID is reported', () => {
    const result = verify(
      { 'index.html': '<a href="/projects/sample-draft-one">x</a>' },
      { draftIds: ['sample-draft-one'], tempValues: [] },
    );
    expect(result.findings.map((f) => [f.code, f.severity])).toEqual([
      ['DRAFT-IN-OUTPUT', 'error'],
    ]);
  });

  it('WARN-LINK-UNREACHABLE (warning): reported, and it does not block', async () => {
    const links = externalLinks(checkFiles(validFiles()).set);
    expect(links.length).toBeGreaterThan(0);
    const fetched: string[] = [];
    const warnings = await unreachableLinkWarnings(links, {
      fetch: async (url) => {
        fetched.push(url);
        return { status: 404 };
      },
    });
    expect(warnings.length).toBe(new Set(links.map((l) => l.url)).size);
    for (const warning of warnings) {
      expect(warning).toMatchObject({ code: 'WARN-LINK-UNREACHABLE', severity: 'warning' });
    }
    // Each unique link is tried with HEAD, then GET; a link that answers is not reported.
    const live = await unreachableLinkWarnings(links, { fetch: async () => ({ status: 200 }) });
    expect(live).toEqual([]);
    const rejected = await unreachableLinkWarnings(links.slice(0, 1), {
      fetch: async () => {
        throw new Error('offline');
      },
    });
    expect(rejected).toHaveLength(1);
    expect(fetched.length).toBeGreaterThan(0);
  });
});
