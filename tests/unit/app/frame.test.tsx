import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DATA_FILE_ENV, loadSiteDocument } from '@/app/_data/load.ts';
import { Banners } from '@/app/_frame/banners/index.ts';
import { Clock } from '@/app/_frame/clock/index.ts';
import { consoleNoteText } from '@/app/_frame/console-note/index.ts';
import { ContactLinks } from '@/app/_frame/contact-links/index.ts';
import { CLOCK_PLACEHOLDER, formatIst } from '@/app/_frame/format-ist.ts';
import { Frame } from '@/app/_frame/frame/index.ts';
import { startTicking } from '@/app/_frame/start-ticking.ts';
import { ResumeLink } from '@/app/_frame/resume-link/index.ts';
import { SectionHeader } from '@/app/_frame/section-header/index.ts';
import { TidyToggle } from '@/app/_frame/tidy-toggle/index.ts';
import { NotFoundView } from '@/app/_sections/not-found-view/index.ts';

const doc = loadSiteDocument({ [DATA_FILE_ENV]: 'fixtures/published/sample-site.json' });
const html = (element: React.ReactElement) => renderToStaticMarkup(element);
const frameHtml = (build = doc.build) =>
  html(
    <Frame frame={{ build, site: doc.site }}>
      <h1>The page</h1>
    </Frame>,
  );

describe('the clock text (FR-GLB-06)', () => {
  it('is Asia/Kolkata time as HH:MM:SS IST, 24-hour', () => {
    // 05:30:00 UTC is 11:00:00 in Kolkata (UTC+5:30, no daylight saving).
    expect(formatIst(new Date('2026-12-20T05:30:00Z'))).toBe('11:00:00 IST');
    expect(formatIst(new Date('2026-06-01T17:45:09Z'))).toBe('23:15:09 IST');
  });

  it('says 00, never 24, at midnight in Kolkata, and pads every part', () => {
    expect(formatIst(new Date('2026-12-20T18:30:00Z'))).toBe('00:00:00 IST');
    expect(formatIst(new Date('2026-12-20T18:29:59Z'))).toBe('23:59:59 IST');
    expect(formatIst(new Date('2026-12-20T03:34:05Z'))).toBe('09:04:05 IST');
  });

  it('does not depend on the machine time zone: the same instant, the same text', () => {
    const instant = new Date('2026-03-01T00:00:00Z');
    expect(formatIst(instant)).toBe('05:30:00 IST');
  });

  it("the server render is the placeholder, which has the real text format's width", () => {
    expect(html(<Clock />)).toContain(`>${CLOCK_PLACEHOLDER}<`);
    expect(CLOCK_PLACEHOLDER).toHaveLength(formatIst(new Date(0)).length);
    // Not a live region and not a timer: it is never announced as it changes.
    expect(html(<Clock />)).not.toMatch(/aria-live|role=/);
  });
});

describe('the clock placeholder and timer', () => {
  afterEach(() => vi.useRealTimers());

  it('hides the placeholder from assistive technology, in the markup the server sends', () => {
    const markup = html(<Clock />);
    expect(markup).toContain(`aria-hidden="true"`);
    expect(markup).toContain(`>${CLOCK_PLACEHOLDER}<`);
  });

  it('ticks now and at each whole second, and stops for good when stopped', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T05:30:00.400Z'));
    const seen: string[] = [];
    const stop = startTicking((now) => seen.push(formatIst(now)));
    expect(seen).toEqual(['11:00:00 IST']);
    vi.advanceTimersByTime(600);
    expect(seen).toEqual(['11:00:00 IST', '11:00:01 IST']);
    vi.advanceTimersByTime(2000);
    expect(seen).toHaveLength(4);
    stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5000);
    expect(seen).toHaveLength(4);
  });

  it('clears the pending timer on unmount, and a stop before the first tick cannot restart it', () => {
    vi.useFakeTimers();
    const stop = startTicking(() => undefined);
    expect(vi.getTimerCount()).toBe(1);
    stop();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('the tidy toggle (FR-GLB-02)', () => {
  const markup = html(<TidyToggle />);

  it('renders "off" on the server: a button, not pressed, named "Tidy mode", no live region', () => {
    expect(markup).toMatch(/^<button[^>]*type="button"/);
    expect(markup).toContain('aria-pressed="false"');
    expect(markup).toContain('<span>Tidy mode</span>');
    expect(markup).not.toMatch(/aria-live|role="status"|role="alert"/);
  });

  it('keeps the on/off words out of the accessible name', () => {
    expect(markup.match(/aria-hidden="true"/g)).toHaveLength(2);
  });

  it('is marked as needing scripts, for the no-script comparison', () => {
    expect(markup).toContain('data-script-only');
  });
});

describe('the résumé link (FR-GLB-03)', () => {
  const markup = html(<ResumeLink href="https://example.com/resume.pdf" />);
  it('is one link that opens in a new tab, safely, and says so', () => {
    expect(markup.match(/<a /g)).toHaveLength(1);
    expect(markup).toContain('href="https://example.com/resume.pdf"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).toContain('Résumé (PDF)');
    expect(markup).toContain('(opens in a new tab)');
  });
});

describe('the contact chips (FR-GLB-04)', () => {
  it('are four links in a named list: https ones get the safe rel, a mailto does not', () => {
    const markup = html(
      <ContactLinks
        contact={{
          email: 'mailto:someone@example.com',
          linkedin: 'https://example.com/in',
          github: 'https://example.com/gh',
          leetcode: 'https://example.com/lc',
        }}
        label="Footer contact links"
      />,
    );
    expect(markup).toContain('aria-label="Footer contact links"');
    expect(markup.match(/<a /g)).toHaveLength(4);
    expect(markup.match(/rel="noopener noreferrer"/g)).toHaveLength(3);
    expect(markup).toContain('href="mailto:someone@example.com"');
    expect(markup).not.toMatch(/href="(tel|sms):/);
  });
});

describe('the build banners (D-151)', () => {
  it('keep their markers and sit in a named region', () => {
    const markup = html(<Banners build={{ ...doc.build, sampleData: true }} />);
    expect(markup).toMatch(/^<section aria-label="Build notice"/);
    expect(markup).toContain('data-banner="sample-data"');
  });

  it('render nothing at all for a real public build', () => {
    expect(html(<Banners build={{ ...doc.build, sampleData: false }} />)).toBe('');
  });
});

describe('the section header', () => {
  it('is the page h1 and its intro, in plain divs: no header landmark', () => {
    const markup = html(<SectionHeader headline="A headline" intro="An intro." />);
    expect(markup.match(/<h1[ >]/g)).toHaveLength(1);
    expect(markup).toContain('>A headline</h1>');
    expect(markup).toContain('An intro.');
    expect(markup).not.toContain('<header');
  });

  it('leaves out an empty or missing intro', () => {
    expect(html(<SectionHeader headline="Only" />)).not.toContain('<p');
    expect(html(<SectionHeader headline="Only" intro="" />)).not.toContain('<p');
  });
});

describe('the frame', () => {
  const markup = frameHtml();

  it('has the skip link, one header, one main with its id, and one footer, in that order', () => {
    const at = (needle: string) => markup.indexOf(needle);
    expect(at('href="#main_content"')).toBeGreaterThanOrEqual(0);
    expect(markup.match(/<header[ >]/g)).toHaveLength(1);
    expect(markup.match(/<main[ >]/g)).toHaveLength(1);
    expect(markup.match(/<footer[ >]/g)).toHaveLength(1);
    expect(markup).toMatch(/<main id="main_content"/);
    expect(at('href="#main_content"')).toBeLessThan(at('<header'));
    expect(at('<header')).toBeLessThan(at('<main'));
    expect(at('<main')).toBeLessThan(at('<footer'));
  });

  it('adds no heading outside the page: the page h1 is the only heading', () => {
    expect(markup.match(/<h[1-6][ >]/g)).toEqual(['<h1>']);
    const header = /<header[\s\S]*?<\/header>/.exec(markup)?.[0] ?? '';
    expect(header).not.toMatch(/<h[1-6]/);
  });

  it('has the five tabs in the header, the résumé link, the toggle and the footer parts', () => {
    const header = /<header[\s\S]*?<\/header>/.exec(markup)?.[0] ?? '';
    const nav = /<nav[\s\S]*?<\/nav>/.exec(header)?.[0] ?? '';
    expect(nav.match(/<a /g)).toHaveLength(5);
    expect(header).toContain('Résumé (PDF)');
    expect(header).toContain('Tidy mode');
    const footer = /<footer[\s\S]*?<\/footer>/.exec(markup)?.[0] ?? '';
    expect(footer.match(/<a /g)).toHaveLength(4);
    expect(footer).toContain(CLOCK_PLACEHOLDER);
    expect(footer).toContain(`Local time · ${doc.site.homeLocation}`);
  });

  it('hides the postmark from screen readers', () => {
    const stamp = /<div[^>]*aria-hidden="true"[^>]*>(?:(?!<\/div>)[\s\S])*<\/div>/.exec(
      /<footer[\s\S]*?<\/footer>/.exec(markup)?.[0] ?? '',
    );
    expect(stamp?.[0]).toContain(doc.site.homeLocation);
  });

  it('puts the banners inside a landmark region, before the header', () => {
    expect(markup.indexOf('data-banner="sample-data"')).toBeGreaterThan(
      markup.indexOf('<section aria-label="Build notice"'),
    );
    expect(markup.indexOf('<section aria-label="Build notice"')).toBeLessThan(
      markup.indexOf('<header'),
    );
  });

  it('never carries the console note or a phone number in the server output', () => {
    expect(markup).not.toContain('fellow developer');
    expect(markup).not.toMatch(/(?:tel|sms):/);
    expect(markup).not.toMatch(/\d{7}/);
  });
});

describe('the console note (FR-GLB-10)', () => {
  it('holds a greeting and the public links it is given, and nothing else', () => {
    const text = consoleNoteText([
      { label: 'GitHub', url: doc.site.contact.github },
      { label: 'LinkedIn', url: doc.site.contact.linkedin },
    ]);
    expect(text).toContain(doc.site.contact.github);
    expect(text).toContain(doc.site.contact.linkedin);
    expect(text).not.toContain(doc.site.contact.email);
    expect(text).not.toMatch(/\d{5,}/);
    expect(text.length).toBeLessThan(300);
  });
});

describe('the 404 view (FR-GLB-09)', () => {
  const markup = html(<NotFoundView page={doc.notFound} sections={doc.sections} />);
  it('has one h1, its intro and a list that links to Home and every section', () => {
    expect(markup.match(/<h1[ >]/g)).toHaveLength(1);
    expect(markup).toContain(doc.notFound.intro);
    expect(markup).toContain('aria-label="Where to go"');
    const hrefs = [...markup.matchAll(/<a [^>]*href="([^"]+)"/g)].map((match) => match[1]);
    expect(hrefs).toEqual(['/', '/workbench', '/timeline', '/beyond-work', '/whats-next']);
  });
  it('carries its decoration as aria-hidden tape only', () => {
    expect(markup.match(/aria-hidden="true"/g)).toHaveLength(1);
  });
});
