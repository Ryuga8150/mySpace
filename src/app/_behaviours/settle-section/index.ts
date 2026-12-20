/**
 * Module:        Settle section (behaviour)
 * Purpose:       Decides when the scraps in a section settle into place: once per section per browser tab, when
 *                the section scrolls into view (D-079, FR-GLB-07).
 * Exposes:       `SettleSection` (props: `sectionKey`, `children`).
 * May depend on: App state's public face (asks "should it play?", then marks it played), the design system's
 *                Settling styles, React.
 * Announcements: None.
 * Owns:          The timing decision only. Not the record (App state) and not the look (design system).
 *
 * Internal helpers, shared by the behaviours and used by nothing else, sit beside this folder: `settle-state.ts`
 * (which state a section shows), `when-visible.ts`, `scraps-shown.ts`, `hydration.ts`, `reduced-motion.ts`.
 *
 * Who uses it: each section wraps its page content, or a long page wraps each part, with its own key. The scraps
 * inside come from the scrap layer (T3) and carry `data-scrap` and `--scrap-index`.
 */
export { SettleSection } from './SettleSection.tsx';
