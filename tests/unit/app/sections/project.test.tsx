import { describe, expect, it } from 'vitest';
import { ProjectView } from '@/app/_sections/project-view/index.ts';
import { render, sample } from './support.ts';

/** The project pages: what they show. The rules for every page are in ../pages.test.tsx. */

describe('Project page', () => {
  it.each(sample.projects.map((page) => ({ id: page.project.id, page })))(
    '$id: loads no photo with priority (criterion 7)',
    ({ page }) => {
      expect(render(<ProjectView page={page} />).withFetchPriority()).toHaveLength(0);
    },
  );

  it('every build-log entry is at its anchor', () => {
    for (const page of sample.projects) {
      const markup = render(<ProjectView page={page} />);
      for (const entry of page.buildLog) expect(markup.withId(entry.anchor)).toHaveLength(1);
    }
  });
});
