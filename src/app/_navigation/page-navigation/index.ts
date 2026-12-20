/**
 * Module:        Page navigation (Navigation)
 * Purpose:       Mounts Navigation's page behaviour once, in the root layout: on each page change it scrolls,
 *                moves focus to the page's heading, sends *page viewed* and announces the title politely.
 * Exposes:       `PageNavigation` (takes the site's published `origin`).
 * May depend on: Navigation's own modules (`../*.ts`), Next's `usePathname`, React.
 * Announcements: Sends *page viewed*; hears none.
 * Owns:          The polite live region, and nothing the page's own content renders.
 */
export { PageNavigation } from './PageNavigation.tsx';
