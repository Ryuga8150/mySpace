/**
 * Module:        Fade on navigation (behaviour)
 * Purpose:       Plays the 150 ms page fade when the visitor navigates to another page in the app (D-079).
 * Exposes:       `FadeOnNavigation` (wraps the page; used once, in the root layout).
 * May depend on: The design system's PageFade styles, Next's `usePathname`, React.
 * Announcements: None sent, none heard. It watches the address path itself and is independent of Navigation (T6).
 * Owns:          The decision of when to fade. Not the look (design system).
 */
export { FadeOnNavigation } from './FadeOnNavigation.tsx';
