import { describe, expect, it } from 'vitest';
import { TimelineView } from '@/app/_sections/timeline-view/index.ts';
import { render, sample } from './support.ts';

/** Timeline: what this section shows. The rules for every page are in ../pages.test.tsx. */

const page = sample.pages.timeline;
const markup = render(<TimelineView page={page} />);

describe('Timeline', () => {
  it('loads no photo with priority (criterion 7)', () => {
    expect(markup.withFetchPriority()).toHaveLength(0);
  });

  it('every anchored entry has id = anchor; projects and trips are links to their pages', () => {
    for (const row of page.rows) {
      if (row.type === 'role') {
        expect(markup.withId(row.anchor)).toHaveLength(1);
        for (const study of row.caseStudies) expect(markup.withId(study.anchor)).toHaveLength(1);
      } else if (row.type === 'education' || row.type === 'moment') {
        expect(markup.withId(row.anchor)).toHaveLength(1);
      } else {
        expect(markup.hrefs()).toContain(row.href);
        expect(markup.withId(row.id)).toHaveLength(0);
      }
    }
    for (const group of page.toolbox) expect(markup.text).toContain(group.name);
  });
});
