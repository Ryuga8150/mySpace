import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { startServer } from '../../scripts/test-server/server.mjs';
import { expect, test } from './support/test.ts';
import { repoRoot } from './support/site.ts';

/**
 * The content-only check, the "adding" half (D-094, NFR-MAINT-01): new entries of existing types are added
 * as content files only, and the unchanged code publishes and shows them.
 *
 * It copies the code and the sample content to a throwaway folder, adds a project (with a build-log entry),
 * a trip and a ticket as new content files, runs the real pipeline there (`publish`: check, resolve, next
 * build, verify), serves the result with the test server, and looks at it in the browser. The copied `src/`
 * is compared byte for byte with the repository's, so "no code change" is a fact, not a promise.
 */

const ADDED = {
  project: 'sample-project-added',
  trip: 'sample-trip-added',
  ticket: 'sample-ticket-04',
  log: 'sample-project-added-log-2025-01-15',
  projectTitle: 'Content-only check project',
  tripTitle: 'Content-only check trip',
  ticketTitle: 'Content-only check ticket',
};

/** A hash of every file under `dir` (path and bytes), to compare two folders. */
function treeHash(dir: string): string {
  const hash = createHash('sha256');
  const walk = (folder: string) => {
    for (const name of readdirSync(folder).sort()) {
      const full = path.join(folder, name);
      if (statSync(full).isDirectory()) walk(full);
      else
        hash.update(path.relative(dir, full)).update('\0').update(readFileSync(full)).update('\0');
    }
  };
  walk(dir);
  return hash.digest('hex');
}

test('new entries added as content files only are published and shown, with no code change', async ({
  page,
  guards,
}) => {
  test.setTimeout(180_000);
  const work = mkdtempSync(path.join(tmpdir(), 'myspace-content-only-'));
  let server: Awaited<ReturnType<typeof startServer>> | undefined;
  try {
    // The code, byte for byte; the sample content; the settings.
    for (const folder of ['src', 'config', 'fixtures', 'templates']) {
      cpSync(path.join(repoRoot, folder), path.join(work, folder), { recursive: true });
    }
    mkdirSync(path.join(work, 'content'));
    for (const file of ['package.json', 'tsconfig.json', 'vercel.json']) {
      cpSync(path.join(repoRoot, file), path.join(work, file));
    }
    // Same configuration, except that Turbopack's root is widened so the shared node_modules (linked, not
    // copied: it is 600 MB) is inside it. Nothing about the app changes.
    const nextConfig = readFileSync(path.join(repoRoot, 'next.config.ts'), 'utf8');
    expect(nextConfig).toContain("output: 'export',");
    writeFileSync(
      path.join(work, 'next.config.ts'),
      nextConfig.replace("output: 'export',", "output: 'export', turbopack: { root: '/' },"),
    );
    symlinkSync(path.join(repoRoot, 'node_modules'), path.join(work, 'node_modules'));

    // The new content: three new files' worth, all of existing types and presentation patterns.
    const valid = path.join(work, 'fixtures/content/valid');
    const rename = (text: string, from: string, to: string, fromTitle: string, toTitle: string) =>
      text.replaceAll(from, to).replaceAll(fromTitle, toTitle);
    const learning = readFileSync(path.join(valid, 'projects/sample-project-learning.md'), 'utf8');
    writeFileSync(
      path.join(valid, 'projects/sample-project-added.md'),
      `${rename(learning, 'sample-project-learning', ADDED.project, 'Sample learning project', ADDED.projectTitle).trimEnd()}

## Build log

:::build-log
\`\`\`yaml
id: ${ADDED.log}
date: "2025-01-15"
state: published
title: Content-only check log entry
\`\`\`

### What changed

A new build-log entry, added as content only.
:::
`,
    );
    const trip = readFileSync(path.join(valid, 'trips/sample-trip.md'), 'utf8');
    writeFileSync(
      path.join(valid, 'trips/sample-trip-added.md'),
      rename(trip, 'sample-trip', ADDED.trip, 'Sample trip', ADDED.tripTitle),
    );
    // A collection file is front matter only: the new item goes before the closing fence.
    const tickets = path.join(valid, 'collections/tickets.md');
    const ticketsText = readFileSync(tickets, 'utf8').trimEnd();
    expect(ticketsText.endsWith('\n---')).toBe(true);
    writeFileSync(
      tickets,
      `${ticketsText.slice(0, -'---'.length)}  - id: ${ADDED.ticket}
    number: 4
    title: ${ADDED.ticketTitle}
    summary: A new ticket, added as content only.
    state: published
    quest: side
    status: never-closes
    priority: low
---
`,
    );

    // The real pipeline, as a developer would run it on a laptop (no CI variables).
    const env = Object.fromEntries(
      Object.entries(process.env).filter(
        ([name]) => !/^(GITHUB_|MYSPACE_|CI$|RUNNER_)/.test(name) && name !== 'NODE_ENV',
      ),
    ) as NodeJS.ProcessEnv;
    const run = spawnSync(process.execPath, ['src/pipeline/cli.ts', 'publish'], {
      cwd: work,
      env,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    expect(`${run.stdout}${run.stderr}`, 'the pipeline output').toContain(
      'publish: done. 0 errors',
    );
    expect(run.status).toBe(0);

    // No code change: the code that built it is the repository's own.
    expect(treeHash(path.join(work, 'src'))).toBe(treeHash(path.join(repoRoot, 'src')));
    expect(existsSync(path.join(work, 'out/404.html'))).toBe(true);

    // And the browser shows the new entries.
    server = await startServer({
      root: path.join(work, 'out'),
      port: 0,
      vercelJsonPath: path.join(work, 'vercel.json'),
    });
    guards.allow(new URL(server.url).origin);
    const base = server.url;

    const projectPage = await page.goto(`${base}/projects/${ADDED.project}`);
    expect(projectPage?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText(ADDED.projectTitle);
    await page.goto(`${base}/projects/${ADDED.project}#${ADDED.log}`);
    await expect(page.locator(`[id="${ADDED.log}"]`)).toBeVisible();
    await expect(page.locator(`[id="${ADDED.log}"]`)).toContainText('added as content only');

    const tripPage = await page.goto(`${base}/trips/${ADDED.trip}`);
    expect(tripPage?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText(ADDED.tripTitle);

    await page.goto(`${base}/whats-next#${ADDED.ticket}`);
    await expect(page.locator(`[id="${ADDED.ticket}"]`)).toContainText(ADDED.ticketTitle);

    await page.goto(`${base}/workbench`);
    await expect(page.locator(`main a[href="/projects/${ADDED.project}"]`).first()).toBeVisible();
    await page.goto(`${base}/beyond-work`);
    await expect(page.locator(`main a[href="/trips/${ADDED.trip}"]`).first()).toBeVisible();

    // They are in the sitemap, and an address that was never added still returns 404.
    const sitemap = await (await page.request.get(`${base}/sitemap.xml`)).text();
    expect(sitemap).toContain(`/projects/${ADDED.project}`);
    expect(sitemap).toContain(`/trips/${ADDED.trip}`);
    expect((await page.request.get(`${base}/projects/${ADDED.project}-never`)).status()).toBe(404);
  } finally {
    await server?.close();
    rmSync(work, { recursive: true, force: true });
  }
});
