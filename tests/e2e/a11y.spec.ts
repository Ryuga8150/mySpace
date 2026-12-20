import AxeBuilder from '@axe-core/playwright';
import type { Result } from 'axe-core';
import type { Page } from '@playwright/test';
import { expect, test } from './support/test.ts';
import { pages, site } from './support/site.ts';

/**
 * NFR-A11Y-01 (the automated part): axe-core on every page type, in a real browser, at a phone width and a
 * desktop width, in normal and tidy mode. Any violation fails the build. Automated checks are never enough to pass accessibility on their own (the manual
 * keyboard and screen-reader passes belong to the milestones that build the interface).
 */

const WIDTHS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1366, height: 768 },
] as const;

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const describe = (violations: Result[]) =>
  violations
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.help}\n` +
        violation.nodes.map((node) => `    ${node.target.join(' ')}`).join('\n'),
    )
    .join('\n');

/**
 * Every finding fails, whatever its impact: there is no allowlist (M2 removed the last two entries,
 * `target-size` and `region`, once the frame and the section shells were styled). Findings are fixed in the
 * component they belong to, never listed here.
 */
async function audit(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(violations, `${label}\n${describe(violations)}`).toEqual([]);
}

const MODES = [
  { name: 'normal', tidy: false },
  { name: 'tidy', tidy: true },
] as const;

for (const { name, width, height } of WIDTHS) {
  for (const mode of MODES) {
    test.describe(`axe-core at ${name} width (${width} px), ${mode.name} mode`, () => {
      test.use({ viewport: { width, height } });

      test.beforeEach(async ({ page }) => {
        if (mode.tidy) await page.addInitScript(() => sessionStorage.setItem('myspace:tidy', 'on'));
      });

      for (const entry of pages) {
        test(`${entry.path} has no accessibility violations`, async ({ page }) => {
          await page.goto(entry.path);
          await expect(page.locator('h1')).toBeVisible();
          if (mode.tidy) await expect(page.locator('html')).toHaveAttribute('data-tidy', 'on');
          await audit(page, entry.path);
        });
      }

      test.describe('the 404 view', () => {
        test.use({ expectedConsoleErrors: [/the server responded with a status of 404/] });

        test('has no accessibility violations', async ({ page }) => {
          await page.goto('/this-page-does-not-exist');
          await expect(page.locator('h1')).toHaveText(site.notFound.headline);
          await audit(page, '404 view');
        });
      });
    });
  }
}

test.describe('page structure', () => {
  for (const entry of pages) {
    test(`${entry.path}: one h1, one main landmark, a skip link, headings in order`, async ({
      page,
    }) => {
      await page.goto(entry.path);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('a[href="#main_content"]').first()).toHaveText(/skip to content/i);
      await expect(page.locator('main#main_content')).toHaveCount(1);
      // Heading levels never jump down by more than one (h2 straight to h4 is a hole in the outline).
      const levels = await page
        .locator('h1, h2, h3, h4, h5, h6')
        .evaluateAll((list) => list.map((heading) => Number(heading.tagName.slice(1))));
      expect(levels[0]).toBe(1);
      for (let i = 1; i < levels.length; i++) {
        expect(
          levels[i]! - levels[i - 1]!,
          `heading ${i} follows heading ${i - 1} in ${levels.join(',')}`,
        ).toBeLessThanOrEqual(1);
      }
    });
  }
});
