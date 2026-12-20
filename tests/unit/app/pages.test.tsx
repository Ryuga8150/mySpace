import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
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
import { DATA_FILE_ENV, loadSiteDocument } from '@/app/_data/load.ts';

const doc = loadSiteDocument({ [DATA_FILE_ENV]: 'fixtures/published/sample-site.json' });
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

const html = (element: ReactElement) => renderToStaticMarkup(element);
const ids = (markup: string) =>
  [...markup.matchAll(/ id="([^"]+)"/g)].map((match) => match[1] ?? '');
const headingLevels = (markup: string) =>
  [...markup.matchAll(/<h([1-6])[\s>]/g)].map((match) => Number(match[1]));

describe('every page shows its slice (T6 criterion 2)', () => {
  it.each(rendered)('$name: one h1, no skipped heading levels, unique ids', ({ element }) => {
    const markup = html(element);
    const levels = headingLevels(markup);
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.forEach((level, index) => {
      if (index > 0) expect(level).toBeLessThanOrEqual((levels[index - 1] ?? 0) + 1);
    });
    const seen = ids(markup);
    expect(new Set(seen).size).toBe(seen.length);
  });

  it.each(rendered.filter((entry) => entry.name !== 'not-found'))(
    '$name: the styled section header, inside one settling section with its own valid key',
    ({ name, element }) => {
      const markup = html(element);
      // The header is the styled one (its own classes), and it holds the page's one h1.
      expect(markup).toMatch(/<div class="[^"]*"><h1 class="[^"]*">/);
      const keys = [...markup.matchAll(/data-settle-key="([^"]*)"/g)].map((match) => match[1]);
      const expected = name.startsWith('project')
        ? 'project'
        : name.startsWith('trip')
          ? 'trip'
          : name;
      expect(keys).toEqual([`settle:${expected}`]);
      // It wraps the whole page: the header is its first child.
      expect(markup).toMatch(
        /^(?:<link[^>]*>)*<div class="[^"]*" data-settle="pending" data-settle-key=/,
      );
    },
  );

  it('Home: headline, hero, three exhibits, teaser and Now, with the hero photo as the only priority image', () => {
    const markup = html(rendered[0]?.element as ReactElement);
    expect(markup).toMatch(new RegExp(`<h1[^>]*>${pages.home.headline}</h1>`));
    expect(markup).toContain(pages.home.hero.identityLine);
    for (const key of ['work', 'project', 'academic'] as const) {
      expect(markup).toContain(pages.home.exhibits[key].headline);
      expect(markup).toContain(`href="${pages.home.exhibits[key].entry.href}"`);
    }
    for (const item of pages.home.teaser) expect(markup).toContain(`href="${item.href}"`);
    for (const line of pages.home.now) expect(markup).toContain(line.text);
    // React also adds a preload link for it; exactly one <img> carries the priority.
    expect(markup.match(/<img[^>]*fetchPriority="high"/gi)).toHaveLength(1);
    expect(markup).toContain(pages.home.hero.photo.url);
  });

  it('no page other than Home loads a photo with priority (criterion 7)', () => {
    for (const { name, element } of rendered.slice(1)) {
      expect(html(element), name).not.toMatch(/fetchPriority/i);
    }
  });

  it('Timeline: every anchored entry has id = anchor; projects and trips are links to their pages', () => {
    const markup = html(<TimelineView page={pages.timeline} />);
    for (const row of pages.timeline.rows) {
      if (row.type === 'role') {
        expect(markup).toContain(` id="${row.anchor}"`);
        for (const study of row.caseStudies) expect(markup).toContain(` id="${study.anchor}"`);
      } else if (row.type === 'education' || row.type === 'moment') {
        expect(markup).toContain(` id="${row.anchor}"`);
      } else {
        expect(markup).toContain(`href="${row.href}"`);
        expect(markup).not.toContain(` id="${row.id}"`);
      }
    }
    for (const group of pages.timeline.toolbox) expect(markup).toContain(group.name);
  });

  it("What's Next: every ticket is at its anchor, in order of number", () => {
    const markup = html(<WhatsNextView page={pages['whats-next']} />);
    let last = -1;
    for (const ticket of pages['whats-next'].tickets) {
      const at = markup.indexOf(` id="${ticket.anchor}"`);
      expect(at).toBeGreaterThan(last);
      last = at;
      expect(markup).toContain(`#${String(ticket.number).padStart(2, '0')}`);
    }
  });

  it('Project page: every build-log entry is at its anchor; the Workbench does not repeat the anchors', () => {
    for (const page of doc.projects) {
      const markup = html(<ProjectView page={page} />);
      for (const entry of page.buildLog) expect(markup).toContain(` id="${entry.anchor}"`);
    }
    const workbench = html(<WorkbenchView page={pages.workbench} />);
    for (const entry of pages.workbench.featured.buildLog) {
      expect(workbench).not.toContain(` id="${entry.anchor}"`);
      expect(workbench).toContain(`href="${entry.href}"`);
    }
  });

  it('Workbench: the "Open this entry" links are told apart by the entry title', () => {
    const markup = html(<WorkbenchView page={pages.workbench} />);
    const labels = [...markup.matchAll(/Open this entry<span[^>]*>: ([^<]*)<\/span>/g)].map(
      (match) => match[1],
    );
    expect(labels).toHaveLength(pages.workbench.featured.buildLog.length);
    expect(new Set(labels).size).toBe(labels.length);
    for (const entry of pages.workbench.featured.buildLog) {
      expect(labels).toContain(entry.title ?? entry.date);
    }
  });

  it('Workbench: shelves in order, each project linking to its page', () => {
    const markup = html(<WorkbenchView page={pages.workbench} />);
    for (const shelf of pages.workbench.shelves) {
      for (const project of shelf.projects) expect(markup).toContain(`href="${project.href}"`);
    }
  });

  it('Beyond Work and the trip page show trips, places, photos with their alt text', () => {
    const beyond = html(<BeyondWorkView page={pages['beyond-work']} />);
    for (const trip of pages['beyond-work'].trips) expect(beyond).toContain(`href="${trip.href}"`);
    for (const place of pages['beyond-work'].places) expect(beyond).toContain(place.name);
    for (const page of doc.trips) {
      const markup = html(<TripView page={page} />);
      for (const photo of page.photos) {
        expect(markup).toContain(photo.url);
        if (photo.alt !== undefined && !photo.decorative) expect(markup).toContain(photo.alt);
      }
    }
  });
});

describe('the frame (T6 criterion 4)', () => {
  const markup = html(
    <Frame frame={{ build: doc.build, site: doc.site }}>
      <p>page</p>
    </Frame>,
  );

  it('has the landmarks, five tabs in order, the résumé link, the owner name and a footer', () => {
    expect(markup).toMatch(/<header[ >]/);
    expect(markup).toMatch(/<nav aria-label="Main"[ >]/);
    expect(markup).toMatch(/<main id="main_content"[^>]*><p>page<\/p><\/main>/);
    expect(markup).toMatch(/<footer[ >]/);
    const nav = /<nav aria-label="Main"[\s\S]*?<\/nav>/.exec(markup)?.[0] ?? '';
    const tabs = [...nav.matchAll(/<a [^>]*href="(\/[a-z-]*)"/g)].map((match) => match[1]);
    expect(tabs.slice(0, 5)).toEqual([
      '/',
      '/workbench',
      '/timeline',
      '/beyond-work',
      '/whats-next',
    ]);
    expect(markup).toContain(doc.site.ownerName);
    expect(markup).toMatch(
      new RegExp(
        `<a [^>]*href="${doc.site.resumeUrl}"[^>]*target="_blank"`.replace(/[.?]/g, '\\$&'),
      ),
    );
    expect(markup).toMatch(/Résumé \(PDF\)<span[^>]*> \(opens in a new tab\)<\/span><\/a>/);
    for (const url of Object.values(doc.site.contact)) expect(markup).toContain(`href="${url}"`);
  });

  it('gives the two contact-link lists (Home and the footer) different names', () => {
    const home = html(<HomeView page={pages.home} site={doc.site} />);
    const names = [...(home + markup).matchAll(/aria-label="([^"]*contact links)"/gi)].map(
      (match) => match[1],
    );
    expect(names).toEqual(['Contact links', 'Footer contact links']);
  });

  it('has no heading of its own, so each page keeps exactly one h1', () => {
    expect(headingLevels(markup)).toEqual([]);
  });
});

describe('the 404 view (FR-GLB-09)', () => {
  it('links to Home and every section', () => {
    const markup = html(<NotFoundView page={doc.notFound} sections={doc.sections} />);
    for (const path of ['/', '/workbench', '/timeline', '/beyond-work', '/whats-next']) {
      expect(markup).toContain(`href="${path}"`);
    }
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
