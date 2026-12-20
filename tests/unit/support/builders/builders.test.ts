import { describe, expect, it } from 'vitest';
import {
  buildLogItemSchema,
  projectCardSchema,
  projectPageSchema,
  tripCardSchema,
  tripPageSchema,
} from '@/contract/published/index.ts';
import { buildLogItem } from './build-log-entry.ts';
import { projectCard, projectPage } from './project.ts';
import { tripCard, tripPage } from './trip.ts';

/** The builders must keep producing what the published contract accepts (D-160). */

describe('test builders: the defaults parse', () => {
  it('projectCard', () => {
    const card = projectCard();
    expect(projectCardSchema.safeParse(card).success).toBe(true);
    expect(card.href).toBe('/projects/sample-project');
  });

  it('projectPage, with its build log on its own project', () => {
    const page = projectPage();
    expect(projectPageSchema.safeParse(page).success).toBe(true);
    expect(page.meta.path).toBe(page.project.href);
    expect(page.buildLog[0]?.href.startsWith(`${page.project.href}#`)).toBe(true);
  });

  it('buildLogItem', () => {
    const item = buildLogItem();
    expect(buildLogItemSchema.safeParse(item).success).toBe(true);
    expect(item.anchor).toBe(item.id);
  });

  it('tripCard', () => {
    expect(tripCardSchema.safeParse(tripCard()).success).toBe(true);
  });

  it('tripPage', () => {
    const page = tripPage();
    expect(tripPageSchema.safeParse(page).success).toBe(true);
    expect(page.meta.path).toBe(page.trip.href);
  });

  it('every default is plain JSON: nothing undefined', () => {
    for (const value of [projectCard(), projectPage(), buildLogItem(), tripCard(), tripPage()]) {
      expect(JSON.parse(JSON.stringify(value))).toEqual(value);
    }
  });
});

describe('test builders: overrides', () => {
  it('apply on top of the defaults, and addresses follow the id', () => {
    const card = projectCard({ id: 'sample-other', status: 'rough-cut', progress: 40 });
    expect(card).toMatchObject({
      status: 'rough-cut',
      progress: 40,
      href: '/projects/sample-other',
    });
    const entry = buildLogItem({ id: 'sample-entry' }, { projectId: 'sample-other' });
    expect(entry.href).toBe('/projects/sample-other#sample-entry');
    const trip = tripPage({ trip: { id: 'sample-away', places: [{ name: 'A', country: 'B' }] } });
    expect(trip.meta.path).toBe('/trips/sample-away');
  });

  it('refuse an override that breaks the contract, naming the builder', () => {
    expect(() => projectCard({ progress: 40 })).toThrow(/projectCard builder.*Progress/s);
    expect(() => tripCard({ places: [] })).toThrow(/tripCard builder/);
    expect(() => buildLogItem({ date: '2024-05' })).toThrow(/buildLogItem builder/);
  });

  it('can skip the check to build a deliberately invalid shape', () => {
    expect(projectCard({ progress: 40 }, { validate: false }).progress).toBe(40);
  });
});
