import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { published } from '../contract/index.ts';
import type { NextBuild } from './build.ts';
import { runPipeline, type PipelineDeps } from './run.ts';
import { NO_FLAGS, type SourceFlags } from './source.ts';
import { tempRoot, validFiles, validFilesWith } from './test-support.ts';
import type { LinkFetch } from './links.ts';

/** A fake `next build`: records what it was given and writes a small, valid static export. */
function fakeNext(
  options: { html?: string; status?: number; extra?: Record<string, string> } = {},
) {
  const calls: { root: string; dataFile: string | undefined; dataExisted: boolean }[] = [];
  const next: NextBuild = (root, env) => {
    const dataFile = env['MYSPACE_DATA_FILE'];
    calls.push({ root, dataFile, dataExisted: dataFile !== undefined && existsSync(dataFile) });
    if (options.status && options.status !== 0) return { status: options.status };
    const html = options.html ?? '<!doctype html><html><body><p>Hello</p></body></html>';
    mkdirSync(join(root, 'out'), { recursive: true });
    writeFileSync(join(root, 'out/index.html'), html);
    writeFileSync(join(root, 'out/404.html'), html);
    for (const [path, text] of Object.entries(options.extra ?? {})) {
      mkdirSync(join(root, 'out', path, '..'), { recursive: true });
      writeFileSync(join(root, 'out', path), text);
    }
    return { status: 0 };
  };
  return { next, calls };
}

function ci(workflow: string, ref: string, extra: Record<string, string> = {}, event = 'push') {
  const jobs: Record<string, string> = {
    'checks.yml': 'checks',
    'content-build.yml': 'build',
    'release.yml': 'release',
  };
  const job = jobs[workflow] ?? '';
  return {
    GITHUB_ACTIONS: 'true',
    GITHUB_EVENT_NAME: event,
    GITHUB_REF: ref,
    GITHUB_WORKFLOW_REF: `o/r/.github/workflows/${workflow}@${ref}`,
    GITHUB_JOB: job,
    ...extra,
  };
}

async function run(
  command: 'check' | 'publish' | 'verify',
  root: string,
  options: {
    env?: Record<string, string>;
    flags?: Partial<SourceFlags>;
    next?: NextBuild;
    fetchLink?: LinkFetch;
    deps?: Partial<PipelineDeps>;
  } = {},
) {
  const lines: string[] = [];
  const result = await runPipeline(command, {
    root,
    env: options.env ?? {},
    flags: { ...NO_FLAGS, ...options.flags },
    log: (line) => lines.push(line),
    ...(options.next ? { next: options.next } : {}),
    ...(options.fetchLink ? { fetchLink: options.fetchLink } : {}),
    ...options.deps,
  });
  return { ...result, lines, text: lines.join('\n') };
}

const readJson = (root: string, path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const brokenRole = (text: string) => text.replace('company: Sample Company\n', '');

describe('publish: a local run', () => {
  it('runs check, resolve, build and verify and writes the public data and out/', async () => {
    const root = tempRoot({});
    const { next, calls } = fakeNext();
    const result = await run('publish', root, { next });
    expect(result.exitCode).toBe(0);
    expect(result.stages).toEqual(['check', 'resolve', 'build', 'verify']);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.dataFile).toBe(join(root, '.generated/public/site.json'));
    expect(calls[0]!.dataExisted).toBe(true);
    const data = readJson(root, '.generated/public/site.json');
    expect(published.publishedSiteSchema.safeParse(data).success).toBe(true);
    expect(data.build).toEqual({
      mode: 'public',
      origin: 'https://example.com',
      sampleData: true,
      phase: 'pre-content',
    });
    expect(existsSync(join(root, 'out/404.html'))).toBe(true);
    expect(existsSync(join(root, '.generated/preview'))).toBe(false);
  });

  it('overrides a pre-set MYSPACE_DATA_FILE locally', async () => {
    const root = tempRoot({});
    const { next, calls } = fakeNext();
    await run('publish', root, { next, env: { MYSPACE_DATA_FILE: '/somewhere/else.json' } });
    expect(calls[0]!.dataFile).toBe(join(root, '.generated/public/site.json'));
  });

  it('an error in the content blocks: exit 1, no build, no public output left behind', async () => {
    const root = tempRoot({
      fixtures: validFilesWith({ replace: { 'sample-role-now.md': brokenRole } }),
    });
    mkdirSync(join(root, 'out'));
    writeFileSync(join(root, 'out/index.html'), 'stale');
    mkdirSync(join(root, '.generated/public'), { recursive: true });
    writeFileSync(join(root, '.generated/public/site.json'), '{}');
    const { next, calls } = fakeNext();
    const result = await run('publish', root, { next });
    expect(result.exitCode).toBe(1);
    expect(calls).toHaveLength(0);
    expect(result.stages).toEqual(['check']);
    expect(existsSync(join(root, 'out'))).toBe(false);
    expect(existsSync(join(root, '.generated/public'))).toBe(false);
    expect(result.text).toContain('STRUCT-REQUIRED-FIELD');
  });

  it('warnings are reported and publishing goes ahead', async () => {
    const files = validFilesWith({
      replace: { 'sample-role-now.md': (t) => t.replace('  - sample-case-study-two\n', '') },
    });
    // The role now lists one case study, outside the 2 to 4 guideline: a warning.
    const root = tempRoot({ fixtures: files });
    const { next, calls } = fakeNext();
    const result = await run('publish', root, { next });
    expect(result.exitCode).toBe(0);
    expect(result.findings.map((f) => f.code)).toContain('WARN-ROLE-CASE-STUDY-COUNT');
    expect(calls).toHaveLength(1);
  });

  it('a failing next build is a failure', async () => {
    const root = tempRoot({});
    const result = await run('publish', root, { next: fakeNext({ status: 1 }).next });
    expect(result.exitCode).toBe(1);
    expect(result.stages).toEqual(['check', 'resolve', 'build']);
  });

  it('verify failures fail the publish (an image copied into out/)', async () => {
    const root = tempRoot({});
    const result = await run('publish', root, {
      next: fakeNext({ extra: { 'photos/a.jpg': 'x' } }).next,
    });
    expect(result.exitCode).toBe(1);
    expect(result.findings.map((f) => f.code)).toContain('MEDIA-OUTPUT-COPY');
  });

  it('stops at resolve when the content is incomplete', async () => {
    const root = tempRoot({ fixtures: validFilesWith({ remove: ['hero.md'] }) });
    const { next, calls } = fakeNext();
    const result = await run('publish', root, { next });
    expect(result.exitCode).toBe(1);
    expect(calls).toHaveLength(0);
    expect(result.findings.map((f) => f.code)).toContain('PIPELINE-MISSING-BLOCK');
  });

  it('uses the owner content with --content', async () => {
    const root = tempRoot({ content: validFiles() });
    const { next } = fakeNext();
    const result = await run('publish', root, { next, flags: { content: true } });
    expect(result.exitCode).toBe(0);
    expect(readJson(root, '.generated/public/site.json').build.sampleData).toBe(false);
  });

  it('reads the origin from config/site.json', async () => {
    const root = tempRoot({ origin: 'https://parasrawat.dev' });
    await run('publish', root, { next: fakeNext().next });
    expect(readJson(root, '.generated/public/site.json').build.origin).toBe(
      'https://parasrawat.dev',
    );
  });
});

describe('publish: a preview', () => {
  const draftTrip = () =>
    validFilesWith({
      add: [
        {
          path: 'fixtures/content/valid/trips/sample-trip-draft.md',
          text: validFiles()
            .find((f) => f.path.endsWith('sample-trip.md'))!
            .text.replace('id: sample-trip', 'id: sample-trip-draft')
            .replace('state: published', 'state: draft'),
        },
      ],
    });

  it('keeps preview and public apart: its own data, its own folder, out/ left as it was', async () => {
    const root = tempRoot({ fixtures: draftTrip() });
    mkdirSync(join(root, 'out'));
    writeFileSync(join(root, 'out/index.html'), 'PUBLIC BUILD');
    const { next, calls } = fakeNext();
    const result = await run('publish', root, { next, flags: { preview: true } });
    expect(result.exitCode).toBe(0);
    expect(calls[0]!.dataFile).toBe(join(root, '.generated/preview/site.json'));
    const data = readJson(root, '.generated/preview/site.json');
    expect(data.build.mode).toBe('preview');
    expect(data.preview.drafts).toEqual(['sample-trip-draft']);
    expect(published.previewSiteSchema.safeParse(data).success).toBe(true);
    expect(readFileSync(join(root, 'out/index.html'), 'utf8')).toBe('PUBLIC BUILD');
    expect(existsSync(join(root, '.generated/preview/out/index.html'))).toBe(true);
    expect(existsSync(join(root, '.generated/public'))).toBe(false);
    expect(result.stages).toEqual(['check', 'resolve', 'build']);
  });

  it('leaves no out/ behind when there was none', async () => {
    const root = tempRoot({});
    await run('publish', root, { next: fakeNext().next, flags: { preview: true } });
    expect(existsSync(join(root, 'out'))).toBe(false);
  });

  it('puts the public out/ back even when the preview build fails', async () => {
    const root = tempRoot({});
    mkdirSync(join(root, 'out'));
    writeFileSync(join(root, 'out/index.html'), 'PUBLIC BUILD');
    const result = await run('publish', root, {
      next: fakeNext({ status: 1 }).next,
      flags: { preview: true },
    });
    expect(result.exitCode).toBe(1);
    expect(readFileSync(join(root, 'out/index.html'), 'utf8')).toBe('PUBLIC BUILD');
  });

  it('is never verified, and verify refuses --preview', async () => {
    const root = tempRoot({});
    const result = await run('verify', root, { flags: { preview: true } });
    expect(result.exitCode).toBe(2);
  });
});

describe('verify and check commands', () => {
  it('verify checks an existing out/', async () => {
    const root = tempRoot({});
    await run('publish', root, { next: fakeNext().next });
    expect((await run('verify', root)).exitCode).toBe(0);
    writeFileSync(join(root, 'out/sneaky.png'), 'x');
    const failed = await run('verify', root);
    expect(failed.exitCode).toBe(1);
    expect(failed.findings.map((f) => f.code)).toEqual(['MEDIA-OUTPUT-COPY']);
  });

  it('verify without out/ fails', async () => {
    const result = await run('verify', tempRoot({}));
    expect(result.exitCode).toBe(1);
    expect(result.findings.map((f) => f.code)).toEqual(['PIPELINE-OUTPUT-MISSING']);
  });

  it('check only checks: no build, no data file', async () => {
    const root = tempRoot({});
    const { next, calls } = fakeNext();
    const result = await run('check', root, { next });
    expect(result.exitCode).toBe(0);
    expect(result.stages).toEqual(['check']);
    expect(calls).toHaveLength(0);
    expect(existsSync(join(root, '.generated'))).toBe(false);
  });

  it('check exits 1 on an error', async () => {
    const root = tempRoot({
      fixtures: validFilesWith({ replace: { 'sample-role-now.md': brokenRole } }),
    });
    expect((await run('check', root)).exitCode).toBe(1);
  });

  it('exits 2 when the config is missing or wrong', async () => {
    const root = tempRoot({});
    writeFileSync(join(root, 'config/content-phase.json'), '{"phase":"later"}');
    expect((await run('check', root)).exitCode).toBe(2);
    writeFileSync(join(root, 'config/content-phase.json'), '{"phase":"pre-content"}');
    writeFileSync(join(root, 'config/site.json'), '{"origin":"http://example.com"}');
    expect((await run('check', root)).exitCode).toBe(2);
  });
});

describe('the CI contexts, end to end', () => {
  it('main in pre-content: exit 0, builds nothing, writes no out/ and no data', async () => {
    const root = tempRoot({});
    const { next, calls } = fakeNext();
    for (const command of ['check', 'publish', 'verify'] as const) {
      const result = await run(command, root, {
        next,
        env: ci('content-build.yml', 'refs/heads/main'),
      });
      expect(result.exitCode, command).toBe(0);
      expect(result.text).toContain('nothing');
    }
    expect(calls).toHaveLength(0);
    expect(existsSync(join(root, 'out'))).toBe(false);
    expect(existsSync(join(root, '.generated'))).toBe(false);
  });

  it('develop in pre-content: fixtures, banner flag set, out/ built', async () => {
    const root = tempRoot({});
    const result = await run('publish', root, {
      next: fakeNext().next,
      env: ci('content-build.yml', 'refs/heads/develop'),
    });
    expect(result.exitCode).toBe(0);
    expect(readJson(root, '.generated/public/site.json').build).toMatchObject({
      sampleData: true,
      phase: 'pre-content',
    });
    expect(existsSync(join(root, 'out/404.html'))).toBe(true);
  });

  it('a manual run on another branch is built like develop', async () => {
    const root = tempRoot({});
    const env = ci(
      'content-build.yml',
      'refs/heads/feature/pipeline_core',
      {},
      'workflow_dispatch',
    );
    const result = await run('publish', root, { next: fakeNext().next, env });
    expect(result.exitCode).toBe(0);
    expect(result.decision).toMatchObject({ context: 'develop', source: 'fixtures' });
  });

  it('develop in content phase builds the real content', async () => {
    const root = tempRoot({ phase: 'content', content: validFiles() });
    const result = await run('publish', root, {
      next: fakeNext().next,
      env: ci('content-build.yml', 'refs/heads/develop'),
    });
    expect(result.exitCode).toBe(0);
    expect(readJson(root, '.generated/public/site.json').build).toMatchObject({
      sampleData: false,
      phase: 'content',
    });
  });

  it('checks in pre-content: real content problems are reported and do not block', async () => {
    const root = tempRoot({
      content: validFilesWith({ replace: { 'sample-role-now.md': brokenRole } }),
    });
    const result = await run('publish', root, {
      next: fakeNext().next,
      env: ci('checks.yml', 'refs/heads/feature/x'),
    });
    expect(result.exitCode).toBe(0);
    expect(result.text).toContain('real content');
    expect(result.text).toContain('not blocking');
    expect(result.text).toContain('STRUCT-REQUIRED-FIELD');
    // The built site is the fixtures, not the real content.
    expect(readJson(root, '.generated/public/site.json').build.sampleData).toBe(true);
  });

  it('checks in pre-content with no real content yet: says so and passes', async () => {
    const root = tempRoot({});
    const result = await run('check', root, { env: ci('checks.yml', 'refs/heads/feature/x') });
    expect(result.exitCode).toBe(0);
    expect(result.text).toContain('no content files yet');
  });

  it('checks in content phase: real content problems block', async () => {
    const root = tempRoot({
      phase: 'content',
      content: validFilesWith({ replace: { 'sample-role-now.md': brokenRole } }),
    });
    const result = await run('check', root, { env: ci('checks.yml', 'refs/heads/feature/x') });
    expect(result.exitCode).toBe(1);
  });

  it('refuses a source flag or an override variable in CI with exit 2', async () => {
    const root = tempRoot({});
    const env = ci('content-build.yml', 'refs/heads/develop');
    expect((await run('publish', root, { env, flags: { content: true } })).exitCode).toBe(2);
    expect((await run('publish', root, { env, flags: { preview: true } })).exitCode).toBe(2);
    expect(
      (await run('publish', root, { env: { ...env, MYSPACE_DATA_FILE: '/x.json' } })).exitCode,
    ).toBe(2);
    expect(existsSync(join(root, 'out'))).toBe(false);
  });

  it('never tries a link in CI', async () => {
    const root = tempRoot({});
    const fetched: string[] = [];
    const fetchLink: LinkFetch = async (url) => {
      fetched.push(url);
      return { status: 200 };
    };
    const result = await run('check', root, { env: ci('checks.yml', 'refs/heads/x'), fetchLink });
    expect(fetched).toEqual([]);
    expect(result.text).toContain('links: not checked');
  });
});

describe('release mode (main or release, content phase)', () => {
  const main = ci('content-build.yml', 'refs/heads/main');

  it('refuses the placeholder origin', async () => {
    const root = tempRoot({ phase: 'content', content: validFiles() });
    const { next, calls } = fakeNext();
    const result = await run('publish', root, { next, env: main });
    expect(result.exitCode).toBe(1);
    expect(result.findings.map((f) => f.code)).toEqual(['PIPELINE-RELEASE-MODE']);
    expect(calls).toHaveLength(0);
  });

  it('refuses any file under fixtures/', async () => {
    const root = tempRoot({
      phase: 'content',
      origin: 'https://parasrawat.dev',
      content: validFiles(),
    });
    const result = await run('publish', root, {
      next: fakeNext().next,
      env: main,
      deps: { readFiles: () => [{ path: 'fixtures/content/valid/blocks/hero.md', text: '' }] },
    });
    expect(result.exitCode).toBe(1);
    expect(result.text).toContain('refuses any file under fixtures/');
  });

  it('fails when the output holds a fixture ID or the banner marker', async () => {
    const root = tempRoot({
      phase: 'content',
      origin: 'https://parasrawat.dev',
      content: validFiles(),
    });
    const dirty = fakeNext({
      html: '<html><body><div data-banner="sample-data"></div><a href="/projects/sample-project-featured">x</a></body></html>',
    });
    const result = await run('publish', root, { next: dirty.next, env: main });
    expect(result.exitCode).toBe(1);
    expect(result.findings.map((f) => f.code)).toContain('PIPELINE-RELEASE-MODE');
  });

  it('passes with clean output, a real origin and real content', async () => {
    const root = tempRoot({
      phase: 'content',
      origin: 'https://parasrawat.dev',
      content: validFiles(),
    });
    const result = await run('publish', root, { next: fakeNext().next, env: main });
    expect(result.exitCode).toBe(0);
    expect(result.decision?.releaseMode).toBe(true);
  });

  it('a release in pre-content exits 2', async () => {
    const root = tempRoot({});
    expect(
      (await run('publish', root, { env: ci('release.yml', 'refs/heads/main') })).exitCode,
    ).toBe(2);
  });
});

describe('--check-links (local only)', () => {
  it('reports unreachable links as warnings that do not block', async () => {
    const root = tempRoot({});
    const fetched: string[] = [];
    const result = await run('check', root, {
      flags: { checkLinks: true },
      fetchLink: async (url) => {
        fetched.push(url);
        return { status: 404 };
      },
    });
    expect(result.exitCode).toBe(0);
    expect(fetched.length).toBeGreaterThan(0);
    expect(result.findings.every((f) => f.code === 'WARN-LINK-UNREACHABLE')).toBe(true);
  });

  it('does nothing with the network without the flag', async () => {
    const fetched: string[] = [];
    const result = await run('check', tempRoot({}), {
      fetchLink: async (url) => {
        fetched.push(url);
        return { status: 200 };
      },
    });
    expect(fetched).toEqual([]);
    expect(result.text).toContain('links: not checked');
  });
});
