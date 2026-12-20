import { expect, hydrated, tabs, test } from './support/test.ts';
import { fullTitle, pages, site } from './support/site.ts';
import {
  announcements,
  liveRegion,
  recordAnnouncements,
  recordRegionValues,
  regionValues,
} from './support/navigation.ts';

/**
 * D-062 / FR-GLB-11: a polite live region announces the new page's title after each page navigation, once, and
 * never on the first load; Next's own (assertive) route announcer is kept out of the accessibility tree so a
 * screen reader hears one announcement, not two.
 */

const titleOf = (path: string) => {
  const found = pages.find((entry) => entry.path === path);
  if (!found) throw new Error(`no page ${path}`);
  return fullTitle(found.meta.title);
};

test.describe('the live region', () => {
  test('is in every page’s HTML, empty, polite and atomic, and there is exactly one', async ({
    page,
    request,
  }) => {
    for (const entry of pages.slice(0, 7)) {
      const html = await (await request.get(entry.path)).text();
      const regions = html.match(
        /<div role="status" aria-live="polite" aria-atomic="true"[^>]*><\/div>/g,
      );
      expect(regions, `${entry.path}: one empty live region in the server's HTML`).toHaveLength(1);
    }
    await page.goto('/');
    await hydrated(page);
    await expect(liveRegion(page)).toHaveCount(1);
    await expect(liveRegion(page)).toHaveAttribute('aria-atomic', 'true');
    await expect(liveRegion(page)).toHaveText('');
  });

  test('says nothing on the first load', async ({ page }) => {
    await recordAnnouncements(page);
    await page.goto('/workbench');
    await hydrated(page);
    await page.waitForTimeout(700);
    expect(await announcements(page)).toEqual([]);
    await expect(liveRegion(page)).toHaveText('');
  });

  test('says each new page’s title once, after a tab click, a project page, Back and Forward', async ({
    page,
  }) => {
    const project = site.projects[0]!;
    await recordAnnouncements(page);
    await page.goto('/');
    await hydrated(page);

    const expected: string[] = [];
    for (const path of ['/workbench', '/timeline']) {
      await tabs(page)
        .and(page.locator(`[href="${path}"]`))
        .click();
      expected.push(titleOf(path));
      await expect(liveRegion(page)).toHaveText(titleOf(path));
    }
    await tabs(page).and(page.locator('[href="/workbench"]')).click();
    expected.push(titleOf('/workbench'));
    await expect(liveRegion(page)).toHaveText(titleOf('/workbench'));
    await page.locator(`main a[href="${project.meta.path}"]`).first().click();
    expected.push(fullTitle(project.meta.title));
    await expect(liveRegion(page)).toHaveText(fullTitle(project.meta.title));
    await page.goBack();
    expected.push(titleOf('/workbench'));
    await expect(liveRegion(page)).toHaveText(titleOf('/workbench'));
    await page.goForward();
    expected.push(fullTitle(project.meta.title));
    await expect(liveRegion(page)).toHaveText(fullTitle(project.meta.title));

    await page.waitForTimeout(700);
    // One message per navigation, in order, none repeated, none extra (a late second write would show here).
    expect(await announcements(page)).toEqual(expected);
  });

  test('empties the region before each message, so a repeated message is still a change', async ({
    page,
  }) => {
    await recordRegionValues(page);
    await page.goto('/');
    await hydrated(page);
    await tabs(page).and(page.locator('[href="/workbench"]')).click();
    await expect(liveRegion(page)).toHaveText(titleOf('/workbench'));
    await tabs(page).and(page.locator('[href="/timeline"]')).click();
    await expect(liveRegion(page)).toHaveText(titleOf('/timeline'));
    // Each message is preceded by an empty region (what makes two equal messages announce twice).
    expect(await regionValues(page)).toEqual([titleOf('/workbench'), '', titleOf('/timeline')]);
  });

  test('says nothing for a change of fragment alone', async ({ page }) => {
    await recordAnnouncements(page);
    await page.goto('/timeline');
    await hydrated(page);
    await page.evaluate(() => {
      location.hash = '#anything';
    });
    await page.evaluate(() => history.replaceState(history.state, '', '#anything-else'));
    await page.waitForTimeout(700);
    expect(await announcements(page)).toEqual([]);
  });
});

test.describe('the router’s own announcer', () => {
  test('is kept out of the accessibility tree, so the title is not read twice', async ({
    page,
  }) => {
    await page.goto('/');
    await hydrated(page);
    await tabs(page).and(page.locator('[href="/workbench"]')).click();
    await expect(liveRegion(page)).toHaveText(titleOf('/workbench'));
    // Next's announcer is a custom element with an assertive live region in its shadow root.
    const announcers = await page.evaluate(() =>
      [...document.getElementsByTagName('next-route-announcer')].map((host) => ({
        hidden: host.getAttribute('aria-hidden'),
        live: host.shadowRoot?.querySelector('[aria-live]')?.getAttribute('aria-live') ?? null,
      })),
    );
    // If Next ever stops adding it, there is nothing to hide: only a visible one is a problem.
    for (const announcer of announcers) expect(announcer.hidden).toBe('true');
    expect(announcers.length).toBeLessThanOrEqual(1);
  });

  test('one added later (a remounted router) is hidden too', async ({ page }) => {
    await page.goto('/');
    await hydrated(page);
    await page.evaluate(() => {
      document.getElementsByTagName('next-route-announcer')[0]?.remove();
      document.body.appendChild(document.createElement('next-route-announcer'));
    });
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.getElementsByTagName('next-route-announcer')].map((host) =>
            host.getAttribute('aria-hidden'),
          ),
        ),
      )
      .toEqual(['true']);
  });
});
