import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { published } from '../contract/index.ts';
import type { NextBuild } from './build.ts';
import { runPipeline, type PipelineDeps } from './run.ts';
import { NO_FLAGS, type SourceFlags } from './source.ts';
import { normalise } from './phone.ts';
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
    const root = tempRoot({ origin: 'https://sample-owner.internal' });
    await run('publish', root, { next: fakeNext().next });
    expect(readJson(root, '.generated/public/site.json').build.origin).toBe(
      'https://sample-owner.internal',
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
    expect(result.text).toContain('NON-BLOCKING');
    expect(result.text).toContain('[non-blocking]   error   STRUCT-REQUIRED-FIELD');
    // counted on their own: the main findings are clean, and the closing line says what was set aside
    expect(result.findings).toEqual([]);
    expect(result.nonBlocking.map((f) => f.code)).toEqual(['STRUCT-REQUIRED-FIELD']);
    expect(result.text).toMatch(/Real content, non-blocking: 1 error, 0 warnings/);
    // The built site is the fixtures, not the real content.
    expect(readJson(root, '.generated/public/site.json').build.sampleData).toBe(true);
  });

  it('checks in pre-content with no real content yet: says so and passes', async () => {
    const root = tempRoot({});
    const result = await run('check', root, { env: ci('checks.yml', 'refs/heads/feature/x') });
    expect(result.exitCode).toBe(0);
    expect(result.text).toContain('no content files yet');
  });

  it('checks in the content phase with an empty content/ fails', async () => {
    const root = tempRoot({ phase: 'content' });
    const result = await run('check', root, { env: ci('checks.yml', 'refs/heads/feature/x') });
    expect(result.exitCode).toBe(1);
    expect(result.findings.map((f) => f.code)).toEqual(['PIPELINE-CONTENT-MISSING']);
    // and a content/ with only a README or dotfiles is empty too
    mkdirSync(join(root, 'content'), { recursive: true });
    writeFileSync(join(root, 'content/README.md'), '# notes');
    expect((await run('check', root, { env: ci('checks.yml', 'refs/heads/x') })).exitCode).toBe(1);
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
      origin: 'https://sample-owner.internal',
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
      origin: 'https://sample-owner.internal',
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
      origin: 'https://sample-owner.internal',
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

describe('failed outputs are removed, and a main run in pre-content leaves nothing', () => {
  const leave = (root: string) => {
    mkdirSync(join(root, 'out'), { recursive: true });
    writeFileSync(join(root, 'out/index.html'), 'stale');
    mkdirSync(join(root, '.generated/public'), { recursive: true });
    writeFileSync(join(root, '.generated/public/site.json'), '{}');
  };
  const gone = (root: string) =>
    !existsSync(join(root, 'out')) && !existsSync(join(root, '.generated/public'));

  it('a failed verify inside publish removes out/ and .generated/public', async () => {
    const root = tempRoot({});
    const result = await run('publish', root, {
      next: fakeNext({ html: '<html><body><p>Call 98765 43210</p></body></html>' }).next,
    });
    expect(result.exitCode).toBe(1);
    expect(new Set(result.findings.map((f) => f.code))).toEqual(new Set(['SAFE-PHONE-LIKE']));
    expect(gone(root)).toBe(true);
    expect(result.text).toContain('out/ was removed');
  });

  it('a failed verify command removes them too', async () => {
    const root = tempRoot({});
    await run('publish', root, { next: fakeNext().next });
    expect(existsSync(join(root, 'out/index.html'))).toBe(true);
    writeFileSync(join(root, 'out/sneaky.png'), 'x');
    const failed = await run('verify', root);
    expect(failed.exitCode).toBe(1);
    expect(gone(root)).toBe(true);
  });

  it('a passing verify leaves them', async () => {
    const root = tempRoot({});
    await run('publish', root, { next: fakeNext().next });
    expect((await run('verify', root)).exitCode).toBe(0);
    expect(existsSync(join(root, 'out/index.html'))).toBe(true);
  });

  it('main in pre-content removes a stale out/ so none is ever deployed', async () => {
    const root = tempRoot({});
    leave(root);
    const result = await run('publish', root, { env: ci('content-build.yml', 'refs/heads/main') });
    expect(result.exitCode).toBe(0);
    expect(gone(root)).toBe(true);
  });
});

describe('symbolic links in the content folder stop the run cleanly', () => {
  const noStack = (text: string) => expect(text).not.toMatch(/\n\s+at /);

  it('a symlinked content/ root fails closed with exit 2', async () => {
    const root = tempRoot({ content: validFiles() });
    rmSync(join(root, 'content'), { recursive: true });
    symlinkSync(join(root, 'fixtures/content/valid'), join(root, 'content'));
    const result = await run('check', root, { flags: { content: true } });
    expect(result.exitCode).toBe(2);
    expect(result.text).toContain('content/ is a symbolic link');
    noStack(result.text);
    // the same in CI, where content/ is read for the real-content check
    const inCi = await run('check', root, { env: ci('checks.yml', 'refs/heads/feature/x') });
    expect(inCi.exitCode).toBe(2);
    expect(inCi.text).toContain('symbolic link');
  });

  it('a symlink inside content/ fails closed with exit 2', async () => {
    const root = tempRoot({ content: validFiles() });
    symlinkSync(join(root, 'fixtures/content/valid/blocks/hero.md'), join(root, 'content/link.md'));
    const result = await run('publish', root, { flags: { content: true }, next: fakeNext().next });
    expect(result.exitCode).toBe(2);
    expect(result.text).toContain('content/link.md is a symbolic link');
    noStack(result.text);
    expect(existsSync(join(root, 'out'))).toBe(false);
  });

  it('a symlinked fixtures folder fails closed too', async () => {
    const root = tempRoot({});
    rmSync(join(root, 'fixtures/content/valid'), { recursive: true });
    mkdirSync(join(root, 'elsewhere'));
    symlinkSync(join(root, 'elsewhere'), join(root, 'fixtures/content/valid'));
    const result = await run('check', root);
    expect(result.exitCode).toBe(2);
    noStack(result.text);
  });
});

describe('no log line or finding ever repeats a phone number (D-010)', () => {
  const SEED = '9876543210';
  const leaks = (text: string) => /98765|43210|9876543/.test(normalise(text));
  const brokenWith = (path: string, edit: (text: string) => string) =>
    validFilesWith({ replace: { [path]: edit } });
  const everything = (result: Awaited<ReturnType<typeof run>>) =>
    `${result.text}\n${JSON.stringify(result.findings)}`;

  const cases: Record<string, { files: ReturnType<typeof validFiles>; code: string }> = {
    'LINK-URL-SYNTAX (an http: address with a number in it)': {
      files: brokenWith('sample-role-now.md', (t) =>
        t.replace('https://example.com/sample-company', `http://example.com/call/${SEED}`),
      ),
      code: 'LINK-URL-SYNTAX',
    },
    'SAFE-PHONE-LIKE (a tel: link)': {
      files: brokenWith('sample-role-now.md', (t) =>
        t.replace('https://example.com/sample-company', `tel:+91${SEED}`),
      ),
      code: 'SAFE-PHONE-LIKE',
    },
    'LINK-URL-SYNTAX (a whatsapp: address in contact links)': {
      files: brokenWith('contact-links.md', (t) =>
        t.replace('https://example.com/sample-linkedin', `whatsapp://send?phone=91${SEED}`),
      ),
      code: 'SAFE-PHONE-LIKE',
    },
    'LINK-URL-SYNTAX (an ftp: address in contact links)': {
      files: brokenWith('contact-links.md', (t) =>
        t.replace('https://example.com/sample-github', `ftp://host/${SEED}`),
      ),
      code: 'LINK-URL-SYNTAX',
    },
    'prose tel: link': {
      files: brokenWith('sample-case-study-one.md', (t) =>
        t.replace(
          'A synthetic problem statement for the sample case study.',
          `[call](tel:+91${SEED})`,
        ),
      ),
      code: 'SAFE-PHONE-LIKE',
    },
    'prose sms: reference link': {
      files: brokenWith('sample-case-study-one.md', (t) =>
        t.replace(
          'A synthetic problem statement for the sample case study.',
          `[text me][1]\n\n[1]: sms:+91${SEED}`,
        ),
      ),
      code: 'SAFE-PHONE-LIKE',
    },
    'prose whatsapp: autolink': {
      files: brokenWith('sample-case-study-one.md', (t) =>
        t.replace(
          'A synthetic problem statement for the sample case study.',
          `<whatsapp://send?phone=91${SEED}>`,
        ),
      ),
      code: 'SAFE-PHONE-LIKE',
    },
    'prose address that is not allowed': {
      files: brokenWith('sample-case-study-one.md', (t) =>
        t.replace(
          'A synthetic problem statement for the sample case study.',
          `[x](ftp://host/${SEED}) and ${SEED}`,
        ),
      ),
      code: 'LINK-URL-SYNTAX',
    },
    'LIST-NOT-IN-LIST (a skill name and a tag name)': {
      files: brokenWith('moments.md', (t) =>
        t.replace(
          '    tags:\n      - sample personal',
          `    skills:\n      - Phone ${SEED.slice(0, 5)} ${SEED.slice(5)}\n    tags:\n      - sample personal\n      - ９８７６５４３２１０`,
        ),
      ),
      code: 'LIST-NOT-IN-LIST',
    },
    'REF-UNRESOLVED (an ID with a number in it)': {
      files: brokenWith('sample-role-now.md', (t) =>
        t.replace('related: []', `related:\n  - ref-${SEED}`),
      ),
      code: 'REF-UNRESOLVED',
    },
    'a structural error echoing a value': {
      files: brokenWith('sample-role-now.md', (t) =>
        t.replace('start: "2024-06"', `start: "${SEED}"`),
      ),
      code: 'STRUCT-DATE-INVALID',
    },
    'SAFE-PHONE-LIKE in text': {
      files: brokenWith('moments.md', (t) =>
        t.replace('A synthetic one-liner for a life moment.', `Call ${SEED}`),
      ),
      code: 'SAFE-PHONE-LIKE',
    },
  };

  for (const [name, { files, code }] of Object.entries(cases)) {
    it(`${name}`, async () => {
      const root = tempRoot({ fixtures: files });
      const result = await run('check', root);
      expect(result.exitCode).toBe(1);
      expect(
        result.findings.map((f) => f.code),
        name,
      ).toContain(code);
      expect(leaks(everything(result)), everything(result)).toBe(false);
    });
  }

  it('a file name with a number in it', async () => {
    const files = brokenWith('sample-role-now.md', (t) =>
      t.replace('company: Sample Company\n', ''),
    );
    const root = tempRoot({});
    const result = await run('check', root, {
      deps: {
        readFiles: () =>
          files.map((file) =>
            file.path.endsWith('sample-role-now.md')
              ? { ...file, path: `fixtures/content/valid/roles/call-${SEED}.md` }
              : file,
          ),
      },
    });
    expect(result.exitCode).toBe(1);
    expect(result.findings.length).toBeGreaterThan(0);
    expect(leaks(everything(result))).toBe(false);
  });

  it('a number in the real content, reported as non-blocking in pre-content', async () => {
    const root = tempRoot({
      content: brokenWith('moments.md', (t) =>
        t.replace('A synthetic one-liner for a life moment.', `Call ${SEED}`),
      ),
    });
    const result = await run('check', root, { env: ci('checks.yml', 'refs/heads/feature/x') });
    expect(result.exitCode).toBe(0);
    expect(result.text).toContain('SAFE-PHONE-LIKE');
    expect(leaks(`${result.text}${JSON.stringify(result.nonBlocking)}`)).toBe(false);
  });

  it('a number in the verified output', async () => {
    const root = tempRoot({});
    const result = await run('publish', root, {
      next: fakeNext({ html: `<p>Call ${SEED}</p>`, extra: { [`call-${SEED}.html`]: 'x' } }).next,
    });
    expect(result.exitCode).toBe(1);
    expect(leaks(everything(result))).toBe(false);
  });

  it('a log line with a number is redacted even when a rule did not mean to echo it', async () => {
    const lines: string[] = [];
    await runPipeline('check', {
      root: tempRoot({}),
      env: {},
      flags: NO_FLAGS,
      log: (line) => lines.push(line),
      readFiles: () => {
        throw new Error('never');
      },
    }).catch(() => undefined);
    expect(lines.join('\n')).not.toContain(SEED);
  });
});
