'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { CSSProperties } from 'react';
import styles from './tabs.module.scss';

/** Project pages belong to the Workbench tab and trip pages to the Beyond Work tab; sections match exactly. */
export function isCurrent(tabPath: string, pathname: string): boolean {
  if (pathname === tabPath) return true;
  if (tabPath === '/workbench') return pathname.startsWith('/projects/');
  if (tabPath === '/beyond-work') return pathname.startsWith('/trips/');
  return false;
}

/**
 * The five tabs (FR-GLB-01) as plain links. `prefetch={false}`: the tabs never prefetch on view (D-142).
 * The current tab is marked with `aria-current="page"` (see isCurrent) and, for the eyes, by its raised, full-colour,
 * underlined look (never by colour alone). This is a client component only to know the current address; its
 * markup is in every page's static HTML.
 *
 * Each tab takes its colour from the role `--tab-<id>` by the tab's id, never by its position: the design
 * system lists the colours in a different order from the tabs (design-system.md §3.1).
 */
export function Tabs({
  tabs,
}: Readonly<{ tabs: readonly { id: string; label: string; path: string }[] }>) {
  // A host may add a trailing slash to the address; the tab's own path never has one.
  const pathname = usePathname()?.replace(/(.)\/$/, '$1') ?? '';
  return (
    <nav aria-label="Main" className={styles.nav}>
      {/* `role="list"` is explicit on purpose: WebKit stops announcing a list as a list when `list-style: none`
          is set, so the role puts the semantics back. */}
      <ul className={styles.tabs} role="list">
        {tabs.map((tab) => (
          <li key={tab.id} className={styles.item}>
            <Link
              className={styles.tab}
              style={{ '--tab': `var(--tab-${tab.id})` } as CSSProperties}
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
