'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Project pages belong to the Workbench tab and trip pages to the Beyond Work tab; sections match exactly. */
export function isCurrent(tabPath: string, pathname: string): boolean {
  if (pathname === tabPath) return true;
  if (tabPath === '/workbench') return pathname.startsWith('/projects/');
  if (tabPath === '/beyond-work') return pathname.startsWith('/trips/');
  return false;
}

/**
 * The five tabs (FR-GLB-01) as plain links. `prefetch={false}`: the tabs never prefetch on view (D-142).
 * The current tab is marked with `aria-current="page"` (see isCurrent). This is a client component only to know the current
 * address; its markup is in every page's static HTML.
 */
export function Tabs({
  tabs,
}: Readonly<{ tabs: readonly { id: string; label: string; path: string }[] }>) {
  // A host may add a trailing slash to the address; the tab's own path never has one.
  const pathname = usePathname()?.replace(/(.)\/$/, '$1') ?? '';
  return (
    <nav aria-label="Main">
      <ul>
        {tabs.map((tab) => (
          <li key={tab.id}>
            <Link
              href={tab.path}
              prefetch={false}
              aria-current={isCurrent(tab.path, pathname) ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
