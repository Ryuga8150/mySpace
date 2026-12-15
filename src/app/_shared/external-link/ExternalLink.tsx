import type { ReactNode } from 'react';

/**
 * A link to an address outside the site: a plain anchor. `https://` gets `rel="noopener noreferrer"`. It has
 * its own folder, apart from SiteLink, because one folder holds one component (D-155).
 */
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
