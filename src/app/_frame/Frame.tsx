import type { ReactNode } from 'react';
import type { SiteDocument } from '@/contract/published/index.ts';
import { ExternalLink, SiteLink } from '../_shared/links.tsx';
import { VisuallyHidden } from '../_shared/VisuallyHidden.tsx';
import { Banners } from './Banners.tsx';
import { ContactLinks } from './ContactLinks.tsx';
import { TABS } from './tab-labels.ts';
import { Tabs } from './Tabs.tsx';

/**
 * The frame skeleton, in the root layout so it never reloads between tabs: banners, the owner's name, the five
 * tabs, the résumé link, the page, and a footer with the contact links. The clock, postmark and tidy toggle
 * are M2. The page's own `<h1>` is the section headline; the name here is not a heading.
 */
export function Frame({
  frame,
  children,
}: Readonly<{
  frame: Pick<SiteDocument, 'build' | 'site'>;
  children: ReactNode;
}>) {
  const { build, site } = frame;
  return (
    <>
      <a href="#main_content">Skip to content</a>
      <Banners build={build} />
      <header>
        <p>
          <SiteLink href="/">{site.ownerName}</SiteLink>
        </p>
        <Tabs tabs={TABS} />
        <p>
          <ExternalLink href={site.resumeUrl} newTab>
            Résumé (PDF)
            <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
          </ExternalLink>
        </p>
      </header>
      <main id="main_content">{children}</main>
      <footer>
        <p>{site.ownerName}</p>
        <ContactLinks contact={site.contact} label="Footer contact links" />
      </footer>
    </>
  );
}
