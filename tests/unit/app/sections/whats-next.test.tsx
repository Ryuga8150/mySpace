import { describe, expect, it } from 'vitest';
import { WhatsNextView } from '@/app/_sections/whats-next-view/index.ts';
import { render, sample } from './support.ts';

/** What's Next: what this section shows. The rules for every page are in ../pages.test.tsx. */

const page = sample.pages['whats-next'];
const markup = render(<WhatsNextView page={page} />);

describe("What's Next", () => {
  it('loads no photo with priority (criterion 7)', () => {
    expect(markup.withFetchPriority()).toHaveLength(0);
  });

  it('every ticket is at its anchor, in order of number', () => {
    const ids = markup.ids();
    let last = -1;
    for (const ticket of page.tickets) {
      const at = ids.indexOf(ticket.anchor);
      expect(at).toBeGreaterThan(last);
      last = at;
      expect(markup.text).toContain(`#${String(ticket.number).padStart(2, '0')}`);
    }
  });
});
