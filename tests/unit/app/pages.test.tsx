import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { Frame } from '@/app/_frame/frame/index.ts';
import { BeyondWorkView } from '@/app/_sections/beyond-work-view/index.ts';
import { HomeView } from '@/app/_sections/home-view/index.ts';
import { NotFoundView } from '@/app/_sections/not-found-view/index.ts';
import { ProjectView } from '@/app/_sections/project-view/index.ts';
import { TimelineView } from '@/app/_sections/timeline-view/index.ts';
import { TripView } from '@/app/_sections/trip-view/index.ts';
import { WhatsNextView } from '@/app/_sections/whats-next-view/index.ts';
import { WorkbenchView } from '@/app/_sections/workbench-view/index.ts';
import { childElements, elementsOf, render, sample as doc, textOf } from './sections/support.ts';

/**
 * The rules that hold for EVERY page (T6, M2 T7): one h1, heading order, unique ids, the styled section
 * header in one settling wrapper, at most one high-priority image, the frame's landmarks, and the source
 * rules of the app. Nothing here may depend on what a particular section shows.
 *
 * What one section or page shows is checked in its own file, tests/unit/app/sections/<name>.test.tsx, so a
 * section's change edits only that file (D-160, D-162). Add a page to `rendered` and every rule applies.
 */

const { pages } = doc;

/** Every page of the sample, rendered as its view, with the name of the page. */
const rendered: { name: string; element: ReactElement }[] = [
  { name: 'home', element: <HomeView page={pages.home} site={doc.site} /> },
  { name: 'workbench', element: <WorkbenchView page={pages.workbench} /> },
  { name: 'timeline', element: <TimelineView page={pages.timeline} /> },
  { name: 'beyond-work', element: <BeyondWorkView page={pages['beyond-work']} /> },
  { name: 'whats-next', element: <WhatsNextView page={pages['whats-next']} /> },
  ...doc.projects.map((page) => ({
    name: `project ${page.project.id}`,
    element: <ProjectView page={page} />,
  })),
  ...doc.trips.map((page) => ({ name: `trip ${page.trip.id}`, element: <TripView page={page} /> })),
  { name: 'not-found', element: <NotFoundView page={doc.notFound} sections={doc.sections} /> },
];

describe('every page shows its slice (T6 criterion 2)', () => {
  it.each(rendered)('$name: one h1, no skipped heading levels, unique ids', ({ element }) => {
    const markup = render(element);
    const levels = markup.headingLevels();
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.forEach((level, index) => {
      if (index > 0) expect(level).toBeLessThanOrEqual((levels[index - 1] ?? 0) + 1);
    });
    const seen = markup.ids();
    expect(new Set(seen).size).toBe(seen.length);
  });

  it.each(rendered.filter((entry) => entry.name !== 'not-found'))(
    '$name: the styled section header, inside one settling section with its own valid key',
    ({ name, element }) => {
      const markup = render(element);
      // The page is one settling wrapper (the preload links React adds for photos come before it).
      const content = childElements(markup.root).filter((child) => child.tag !== 'link');
      expect(content).toHaveLength(1);
      const wrapper = content[0];
      // Nothing comes before the wrapper at the root but those links: no stray text or element.
      const before = markup.root.children.slice(0, markup.root.children.indexOf(wrapper!));
      expect(before.every((node) => typeof node !== 'string' && node.tag === 'link')).toBe(true);
      expect(wrapper?.tag).toBe('div');
      expect(wrapper?.attrs['class']).toBeTruthy();
      expect(wrapper?.attrs['data-settle']).toBe('pending');
      const keys = markup.all.flatMap((el) =>
        el.attrs['data-settle-key'] === undefined ? [] : [el.attrs['data-settle-key']],
      );
      const expected = name.startsWith('project')
        ? 'project'
        : name.startsWith('trip')
          ? 'trip'
          : name;
      expect(keys).toEqual([`settle:${expected}`]);
      // ...and the key is on the wrapper itself, not on something inside it.
      expect(wrapper?.attrs['data-settle-key']).toBe(`settle:${expected}`);
      // The header is the styled one (its own classes), and it holds the page's one h1.
      const h1 = markup.tag('h1');
      expect(h1).toHaveLength(1);
      expect(h1[0]?.attrs['class']).toBeTruthy();
      expect(h1[0]?.parent?.tag).toBe('div');
      expect(h1[0]?.parent?.attrs['class']).toBeTruthy();
      expect(h1[0]?.parent?.children[0]).toBe(h1[0]);
      // The wrapper holds the whole page, and the header is its first child.
      expect(childElements(wrapper!)[0]).toBe(h1[0]?.parent);
    },
  );

  it.each(rendered)(
    '$name: at most one image asks for high priority (criterion 7)',
    ({ element }) => {
      // React also adds a preload link for it; exactly one <img> carries the priority.
      expect(render(element).priorityImages().length).toBeLessThanOrEqual(1);
    },
  );
});

describe('the frame (T6 criterion 4)', () => {
  const markup = render(
    <Frame frame={{ build: doc.build, site: doc.site }}>
      <p>page</p>
    </Frame>,
  );

  it('has the landmarks, five tabs in order, the résumé link, the owner name and a footer', () => {
    expect(markup.tag('header')).toHaveLength(1);
    const nav = markup.tag('nav').filter((el) => el.attrs['aria-label'] === 'Main');
    expect(nav).toHaveLength(1);
    const main = markup.tag('main');
    expect(main).toHaveLength(1);
    expect(main[0]?.attrs['id']).toBe('main_content');
    // The page goes straight into <main>.
    expect(main[0]?.children).toHaveLength(1);
    expect(childElements(main[0]!)[0]?.tag).toBe('p');
    expect(textOf(main[0]!)).toBe('page');
    expect(markup.tag('footer')).toHaveLength(1);
    const tabs = elementsOf(nav[0]!)
      .filter((el) => el.tag === 'a' && /^\/[a-z-]*$/.test(el.attrs['href'] ?? ''))
      .map((el) => el.attrs['href']);
    expect(tabs.slice(0, 5)).toEqual([
      '/',
      '/workbench',
      '/timeline',
      '/beyond-work',
      '/whats-next',
    ]);
    expect(markup.text).toContain(doc.site.ownerName);
    const resume = markup.tag('a').filter((el) => el.attrs['href'] === doc.site.resumeUrl);
    expect(resume.length).toBeGreaterThan(0);
    expect(resume[0]?.attrs['target']).toBe('_blank');
    // The link says where it goes and that it opens in a new tab: the second part is read, not seen.
    const note = childElements(resume[0]!).at(-1);
    expect(textOf(resume[0]!).startsWith('Résumé (PDF)')).toBe(true);
    expect(resume[0]?.children.at(-1)).toBe(note);
    expect(note?.tag).toBe('span');
    expect(textOf(note!)).toBe(' (opens in a new tab)');
    for (const url of Object.values(doc.site.contact)) expect(markup.hrefs()).toContain(url);
  });

  it('has no heading of its own, so each page keeps exactly one h1', () => {
    expect(markup.headingLevels()).toEqual([]);
  });
});

describe('source rules of the app (T6 criteria 2, 5, 7, 8)', () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(ts|tsx)$/.test(name)) files.push(path);
    }
  };
  walk('src/app');
  const sources = files.map((file) => ({ file, text: readFileSync(file, 'utf8') }));

  it('finds the app files', () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it('imports from src/contract only through the published entry point (and its addresses file)', () => {
    const allowed = ['@/contract/published/index.ts', '@/contract/published/addresses.ts'];
    for (const { file, text } of sources) {
      for (const match of text.matchAll(/(?:from|import\()\s*['"]([^'"]+)['"]/g)) {
        const specifier = match[1] ?? '';
        if (specifier.includes('contract'))
          expect(allowed, `${file}: ${specifier}`).toContain(specifier);
        // No relative path may reach into the contract either.
        if (specifier.startsWith('.')) expect(specifier, file).not.toMatch(/contract/);
      }
    }
  });

  it('never uses dangerouslySetInnerHTML', () => {
    for (const { file, text } of sources)
      expect(text, file).not.toContain('dangerouslySetInnerHTML');
  });

  it('renders no image except through the Photo component (no <img>, no next/image)', () => {
    for (const { file, text } of sources) {
      expect(text, file).not.toMatch(/<img[\s>]/);
      expect(text, file).not.toContain('next/image');
    }
  });

  it('every internal Link has prefetch={false} (only the Home trigger prefetches, D-142)', () => {
    for (const { file, text } of sources) {
      for (const tag of text.match(/<Link\b[^>]*>/gs) ?? []) {
        expect(tag, file).toContain('prefetch={false}');
      }
    }
  });

  it('only the data access module reads files; only the Home trigger calls router.prefetch', () => {
    for (const { file, text } of sources) {
      if (!file.includes('/_data/')) expect(text, file).not.toMatch(/from 'node:fs'|readFileSync/);
      if (!file.endsWith('HomePrefetch.tsx')) expect(text, file).not.toContain('.prefetch(');
    }
  });
});
