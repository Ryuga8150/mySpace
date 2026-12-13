'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * The five tabs (FR-GLB-01) as plain links. `prefetch={false}`: the tabs never prefetch on view (D-142).
 * The current tab is marked with `aria-current="page"`. This is a client component only to know the current
 * address; its markup is in every page's static HTML.
 */
export function Tabs({
  tabs,
}: Readonly<{ tabs: readonly { id: string; label: string; path: string }[] }>) {
  // A host may add a trailing slash to the address; the tab's own path never has one.
  const pathname = usePathname()?.replace(/(.)\/$/, '$1');
  return (
    <nav aria-label="Main">
      <ul>
        {tabs.map((tab) => (
          <li key={tab.id}>
            <Link
              href={tab.path}
              prefetch={false}
              aria-current={pathname === tab.path ? 'page' : undefined}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
