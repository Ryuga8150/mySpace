import { readFileSync } from 'node:fs';
import path from 'node:path';
import { BLOCK_NAMES, ENTRY_TYPES } from '../../src/contract/index.ts';
import { PUBLIC_DATA_FILE } from '../../src/contract/published/index.ts';
import { readOrigin, readPhase } from '../../src/pipeline/config.ts';
import { checkFiles } from '../../src/pipeline/check.ts';
import { FIXTURES_DIR, readContentFiles } from '../../src/pipeline/load.ts';
import { resolveContent } from '../../src/pipeline/resolve.ts';
import { expect, test } from './support/test.ts';
import { repoRoot, site } from './support/site.ts';
import { squeeze } from './support/strings.ts';

/**
 * The content-only check (D-094, modules.md §10, NFR-MAINT-01): the sample entries of every existing type and
 * every block (`fixtures/content/valid/`) are published through the real pipeline and shown by the real app
 * with no code change, and every one of them appears on its page.
 *
 * Nothing here names a sample entry. The tests read whatever the fixtures hold, so adding an entry of an
 * existing type to the content is all it takes for it to be checked; if it does not show, this fails.
 * The stage that built out/ was the suite's `npm run publish` (check, resolve, build, verify).
 */

const checked = checkFiles(readContentFiles(repoRoot, FIXTURES_DIR));
const { entries, blocks } = checked.set;

type Fields = Record<string, unknown>;
const fieldsOf = (value: unknown): Fields => value as Fields;
const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;
const list = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

test.describe('the fixtures and the build', () => {
  test('the fixtures are valid, and hold at least one entry of every type and every block', () => {
    expect(checked.findings.filter((finding) => finding.severity === 'error')).toEqual([]);
    expect(new Set(entries.map((item) => item.entry.type))).toEqual(new Set(ENTRY_TYPES));
    expect(new Set(blocks.map((item) => item.block.block))).toEqual(new Set(BLOCK_NAMES));
  });

  test('the built site is what the pipeline makes of those fixtures today (not a stale build)', () => {
    const resolved = resolveContent(checked.set, {
      mode: 'public',
      origin: readOrigin(repoRoot),
      sampleData: true,
      phase: readPhase(repoRoot),
    });
    expect(resolved.findings.filter((finding) => finding.severity === 'error')).toEqual([]);
    const built: unknown = JSON.parse(readFileSync(path.join(repoRoot, PUBLIC_DATA_FILE), 'utf8'));
    expect(built).toEqual(JSON.parse(JSON.stringify(resolved.document)));
    expect(site.build.sampleData).toBe(true);
  });
});

test.describe('every entry appears on its page', () => {
  for (const { entry, projectId } of entries) {
    const fields = fieldsOf(entry);
    const id = entry.id;
    const title = text(fields['title']);
    const summary = text(fields['summary']);
    const skills = list(fields['skills']);
    const tags = list(fields['tags']);

    switch (entry.type) {
      case 'project':
      case 'trip': {
        const base = entry.type === 'project' ? '/projects' : '/trips';
        const listing = entry.type === 'project' ? '/workbench' : '/beyond-work';
        test(`${entry.type} ${id}: has its own page, and a link to it on ${listing}`, async ({
          page,
        }) => {
          const response = await page.goto(`${base}/${id}`);
          expect(response?.status()).toBe(200);
          await expect(page.locator('h1')).toHaveText(title ?? '');
          if (summary) await expect(page.locator('main')).toContainText(summary);
          for (const value of [...skills, ...tags])
            await expect(page.locator('main')).toContainText(value);

          await page.goto(listing);
          await expect(page.locator(`main a[href="${base}/${id}"]`).first()).toBeVisible();
        });
        break;
      }
      case 'build-log-entry': {
        test(`build-log entry ${id}: appears on its project's page, at its own address`, async ({
          page,
        }) => {
          const response = await page.goto(`/projects/${projectId}#${id}`);
          expect(response?.status()).toBe(200);
          const element = page.locator(`[id="${id}"]`);
          await expect(element).toBeVisible();
          await expect(page.locator(':target')).toHaveAttribute('id', id);
          for (const value of [...skills, ...tags]) await expect(element).toContainText(value);
          if (title) await expect(element).toContainText(title);
        });
        break;
      }
      default: {
        // role, education, case study, moment, ticket: anchored entries on their containing page.
        const where = entry.type === 'ticket' ? '/whats-next' : '/timeline';
        test(`${entry.type} ${id}: appears on ${where}, at its own address`, async ({ page }) => {
          const response = await page.goto(`${where}#${id}`);
          expect(response?.status()).toBe(200);
          const element = page.locator(`[id="${id}"]`);
          await expect(element).toBeVisible();
          await expect(page.locator(':target')).toHaveAttribute('id', id);
          if (title) await expect(element).toContainText(title);
          if (summary) await expect(element).toContainText(summary);
          for (const extra of ['company', 'institution']) {
            const value = text(fields[extra]);
            if (value) await expect(element).toContainText(value);
          }
          for (const value of [...skills, ...tags]) await expect(element).toContainText(value);
        });
      }
    }
  }
});

test.describe('every block appears where it belongs', () => {
  // The not-found section page is shown on an address that does not exist, which Chrome logs as a 404.
  test.use({ expectedConsoleErrors: [/the server responded with a status of 404/] });

  for (const { block } of blocks) {
    const fields = fieldsOf(block);
    switch (block.block) {
      case 'site-settings':
        test('site-settings: the owner on every page, the title, the résumé link and the preview card', async ({
          page,
        }) => {
          await page.goto('/');
          await expect(page.locator('header')).toContainText(String(fields['ownerName']));
          await expect(page).toHaveTitle(new RegExp(`${String(fields['siteTitle'])}$`));
          await expect(page.locator('header a[target="_blank"]')).toHaveAttribute(
            'href',
            String(fields['resumeUrl']),
          );
          await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
          const card = fieldsOf(fields['previewImage'])['url'];
          await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute(
            'content',
            String(card),
          );
          await page.goto('/beyond-work');
          await expect(page.locator('main')).toContainText(String(fields['homeLocation']));
        });
        break;
      case 'section-page': {
        const section = String(fields['section']);
        test(`section-page ${section}: headline and intro`, async ({ page }) => {
          if (section === 'not-found') {
            const response = await page.goto('/there-is-no-such-page');
            expect(response?.status()).toBe(404);
          } else {
            await page.goto(section === 'home' ? '/' : `/${section}`);
          }
          await expect(page.locator('h1')).toHaveText(String(fields['headline']));
          await expect(page.locator('main')).toContainText(String(fields['intro']));
          await expect(page.locator('meta[name="description"]').first()).toHaveAttribute(
            'content',
            String(fields['searchDescription']),
          );
        });
        break;
      }
      case 'hero':
        test('hero: the identity line and the photo on Home', async ({ page }) => {
          await page.goto('/');
          await expect(page.locator('main')).toContainText(String(fields['identityLine']));
          const photo = fieldsOf(fields['photo']);
          await expect(page.locator(`main img[src="${String(photo['url'])}"]`)).toHaveAttribute(
            'alt',
            String(photo['alt'] ?? ''),
          );
        });
        break;
      case 'now-receipt':
        test('now-receipt: every line on Home', async ({ page }) => {
          await page.goto('/');
          for (const line of fields['lines'] as Fields[]) {
            await expect(page.locator('main')).toContainText(squeeze(String(line['label'])));
            await expect(page.locator('main')).toContainText(squeeze(String(line['text'])));
          }
        });
        break;
      case 'exhibits':
        test('exhibits: all three, with their key results, on Home', async ({ page }) => {
          await page.goto('/');
          for (const slot of Object.values(fields['slots'] as Record<string, Fields>)) {
            await expect(page.locator('main')).toContainText(String(slot['headline']));
            await expect(page.locator('main')).toContainText(String(slot['keyResult']));
          }
        });
        break;
      case 'pad-thai-ledger':
      case 'badminton-score-sheet':
        test(`${block.block}: every row on Beyond Work`, async ({ page }) => {
          await page.goto('/beyond-work');
          for (const row of fields['rows'] as Fields[]) {
            await expect(
              page.locator('main dt', { hasText: String(row['label']) }).first(),
            ).toBeVisible();
            await expect(
              page.locator('main dd', { hasText: String(row['value']) }).first(),
            ).toBeVisible();
          }
        });
        break;
      case 'contact-links':
        test('contact-links: all four, in the footer of every page and on Home', async ({
          page,
        }) => {
          for (const where of ['/', '/timeline']) {
            await page.goto(where);
            for (const [name, key] of [
              ['Email', 'email'],
              ['LinkedIn', 'linkedin'],
              ['GitHub', 'github'],
              ['LeetCode', 'leetcode'],
            ] as const) {
              await expect(page.locator('footer').getByRole('link', { name })).toHaveAttribute(
                'href',
                String(fields[key]),
              );
            }
          }
          await page.goto('/');
          await expect(page.locator('main').getByRole('link', { name: 'GitHub' })).toHaveAttribute(
            'href',
            String(fields['github']),
          );
        });
        break;
      case 'toolbox-order':
        test('toolbox-order: every group and skill on the Timeline', async ({ page }) => {
          await page.goto('/timeline');
          for (const group of fields['groups'] as Fields[]) {
            await expect(page.locator('main dt', { hasText: String(group['name']) })).toBeVisible();
            for (const skill of list(group['skills'])) {
              await expect(page.locator('main dd', { hasText: skill }).first()).toBeVisible();
            }
          }
        });
        break;
      case 'skills-list':
      case 'tags-list':
        // These two are vocabularies: the allowed skills and tags. They have no place of their own on a page;
        // the entries that use them show them (checked above, entry by entry).
        test(`${block.block}: is a vocabulary, shown through the entries that use it`, () => {
          const values = list(fields[block.block === 'skills-list' ? 'skills' : 'tags']);
          expect(values.length).toBeGreaterThan(0);
          const used = entries.flatMap(({ entry }) =>
            list(fieldsOf(entry)[block.block === 'skills-list' ? 'skills' : 'tags']),
          );
          expect(used.length).toBeGreaterThan(0);
          for (const value of used) expect(values).toContain(value);
        });
        break;
    }
  }
});
