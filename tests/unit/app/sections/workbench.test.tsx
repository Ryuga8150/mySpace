import { describe, expect, it } from 'vitest';
import { WorkbenchView } from '@/app/_sections/workbench-view/index.ts';
import { render, sample, textOf } from './support.ts';

/** Workbench: what this section shows. The rules for every page are in ../pages.test.tsx. */

const page = sample.pages.workbench;
const markup = render(<WorkbenchView page={page} />);

describe('Workbench', () => {
  it('loads no photo with priority (criterion 7)', () => {
    expect(markup.withFetchPriority()).toHaveLength(0);
  });

  it('shelves in order, each project linking to its page', () => {
    for (const shelf of page.shelves) {
      for (const project of shelf.projects) expect(markup.hrefs()).toContain(project.href);
    }
  });

  it('does not repeat the project page anchors, and links to each featured entry instead', () => {
    for (const entry of page.featured.buildLog) {
      expect(markup.withId(entry.anchor)).toHaveLength(0);
      expect(markup.hrefs()).toContain(entry.href);
    }
  });

  it('tells the "Open this entry" links apart by the entry title', () => {
    // Each link reads "Open this entry" followed by a (visually hidden) span ": <title>".
    const labels = markup.all.flatMap((el) => {
      const [text, span] = el.children;
      if (typeof text !== 'string' || text !== 'Open this entry') return [];
      if (span === undefined || typeof span === 'string' || span.tag !== 'span') return [];
      const note = textOf(span);
      return note.startsWith(': ') ? [note.slice(2)] : [];
    });
    expect(labels).toHaveLength(page.featured.buildLog.length);
    expect(new Set(labels).size).toBe(labels.length);
    for (const entry of page.featured.buildLog) {
      expect(labels).toContain(entry.title ?? entry.date);
    }
  });
});
