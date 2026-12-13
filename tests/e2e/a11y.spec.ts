import AxeBuilder from '@axe-core/playwright';
import type { Result } from 'axe-core';
import type { Page, TestInfo } from '@playwright/test';
import { expect, test } from './support/test.ts';
import { pages, site } from './support/site.ts';

/**
 * NFR-A11Y-01 (the automated part): axe-core on every page type, in a real browser, at a phone width and a
 * desktop width. Serious and critical violations fail the build. Anything lesser is attached to the test
 * report so it is visible. Automated checks are never enough to pass accessibility on their own (the manual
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
 * Findings the unstyled M1 skeleton cannot avoid, each with its reason. They are still reported on every run
 * (attached to the test), and they must go when the design system gives the pieces their real styling (M2).
 * Anything not listed here fails.
 */
const UNSTYLED_SKELETON: Record<string, { reason: string; onlyOn: string }> = {
  'target-size': {
    // WCAG 2.2 SC 2.5.8 (AA): a stacked link needs 24 x 24 px, or space around it. That is padding and
    // spacing, which are styling; the skeleton has none by design (T6: unstyled).
    reason:
      'WCAG 2.5.8 needs touch-target size and spacing, which is styling the M1 skeleton does not have yet.',
    onlyOn: 'a',
  },
};

/** Moderate and minor findings tolerated for now (best practice, not a WCAG failure), with the proposal that removes them. */
const KNOWN_LESSER: Record<string, string> = {
  region:
    'The SAMPLE DATA banner sits outside every landmark (proposal for T6/M2: put it inside <header> or give it role="region" and a name).',
};

async function audit(page: Page, label: string, testInfo: TestInfo) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();

  const unexpected = violations.filter((violation) => {
    const exception = UNSTYLED_SKELETON[violation.id];
    if (exception !== undefined) {
      // The exception covers only the kind of element named, never anything else with the same rule.
      return !violation.nodes.every((node) => node.html.startsWith(`<${exception.onlyOn}`));
    }
    if (violation.impact === 'serious' || violation.impact === 'critical') return true;
    return !(violation.id in KNOWN_LESSER);
  });

  const tolerated = violations.filter((violation) => !unexpected.includes(violation));
  if (tolerated.length > 0) {
    await testInfo.attach(`${label}: findings tolerated in the M1 skeleton`, {
      body: describe(tolerated),
      contentType: 'text/plain',
    });
  }
  expect(unexpected, `${label}\n${describe(unexpected)}`).toEqual([]);
}

for (const { name, width, height } of WIDTHS) {
  test.describe(`axe-core at ${name} width (${width} px)`, () => {
    test.use({ viewport: { width, height } });

    for (const entry of pages) {
      test(`${entry.path} has no accessibility violations`, async ({ page }, testInfo) => {
        await page.goto(entry.path);
        await expect(page.locator('h1')).toBeVisible();
        await audit(page, entry.path, testInfo);
      });
    }

    test.describe('the 404 view', () => {
      test.use({ expectedConsoleErrors: [/the server responded with a status of 404/] });

      test('has no accessibility violations', async ({ page }, testInfo) => {
        await page.goto('/this-page-does-not-exist');
        await expect(page.locator('h1')).toHaveText(site.notFound.headline);
        await audit(page, '404 view', testInfo);
      });
    });
  });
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
