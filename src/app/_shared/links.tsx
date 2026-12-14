import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Links. An address inside the site is a `next/link` with prefetching off (D-142: only the Home trigger
 * prefetches). An address outside the site is a plain anchor: `https://` gets `rel="noopener noreferrer"`.
 */

export function SiteLink({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <Link href={href} prefetch={false}>
      {children}
    </Link>
  );
}

export function ExternalLink({
  href,
  children,
  newTab = false,
}: Readonly<{ href: string; children: ReactNode; newTab?: boolean }>) {
  const isHttps = /^https:/i.test(href);
  return (
    <a
      href={href}
      {...(isHttps ? { rel: 'noopener noreferrer' } : {})}
      {...(newTab ? { target: '_blank' } : {})}
    >
      {children}
    </a>
  );
}
