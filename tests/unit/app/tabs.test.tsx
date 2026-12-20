import { describe, expect, it } from 'vitest';
import { isCurrent } from '@/app/_frame/tabs/index.ts';
import { TABS } from '@/app/_frame/tab-labels.ts';

const current = (pathname: string) =>
  TABS.filter((tab) => isCurrent(tab.path, pathname)).map((tab) => tab.id);

describe('the current tab (FR-GLB-01)', () => {
  it('marks a section tab on an exact match', () => {
    expect(current('/')).toEqual(['home']);
    expect(current('/workbench')).toEqual(['workbench']);
    expect(current('/timeline')).toEqual(['timeline']);
    expect(current('/beyond-work')).toEqual(['beyond-work']);
    expect(current('/whats-next')).toEqual(['whats-next']);
  });

  it('marks Workbench on a project page and Beyond Work on a trip page', () => {
    expect(current('/projects/sample-project-featured')).toEqual(['workbench']);
    expect(current('/trips/sample-trip')).toEqual(['beyond-work']);
  });

  it('marks nothing on an unknown address (the 404)', () => {
    expect(current('/nope')).toEqual([]);
    expect(current('')).toEqual([]);
    expect(current('/projectsx/a')).toEqual([]);
  });
});
