import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * A link to an address inside the site: a `next/link` with prefetching off (D-142: only the Home trigger
 * prefetches). It has its own folder, apart from ExternalLink, because one folder holds one component (D-155).
 */
export function SiteLink({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <Link href={href} prefetch={false}>
      {children}
    </Link>
  );
}
