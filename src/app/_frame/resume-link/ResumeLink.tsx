import { VisuallyHidden } from '../../_shared/visually-hidden/index.ts';
import styles from './resume-link.module.scss';

/**
 * "Résumé (PDF)" (FR-GLB-03): one action, in the header of every page, that opens the public, phone-free PDF in
 * a new tab. It is a plain link (no embedded viewer). In tidy mode the stylesheet makes it the most prominent
 * thing in the header, because the résumé view is what a recruiter came for.
 */
export function ResumeLink({ href }: Readonly<{ href: string }>) {
  return (
    <a
      className={styles.resume}
      href={href}
      target="_blank"
      {...(/^https:/i.test(href) ? { rel: 'noopener noreferrer' } : {})}
    >
      Résumé (PDF)
      <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
    </a>
  );
}
