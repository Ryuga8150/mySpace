'use client';

import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { PageFade } from '@/design-system/page-fade/index.ts';

/**
 * The page-fade behaviour (D-079, FR-GLB-11): decides WHEN page content fades in. It does that on in-app page
 * navigation, that is, when the page's address path changes, and nowhere else:
 *  - not on the first load (step 0: a fade would delay the largest contentful paint),
 *  - not on a fragment-only change (opening an entry changes the fragment, never the path),
 *  - not under reduced motion (the stylesheet switches it off).
 *
 * It sits in the root layout around the page, so the frame is outside it and is never remounted; the fade
 * restarts by changing an attribute, not by remounting anything. It knows nothing of focus, history or
 * announcements: that is Navigation's job (T6), and this works the same whatever Navigation does.
 */
export function FadeOnNavigation({ children }: Readonly<{ children: ReactNode }>) {
  const pathname = usePathname();
  const [seen, setSeen] = useState(pathname);
  const [step, setStep] = useState(0);
  // A new path is a new page: take the next step. (Adjusting state while rendering is React's own pattern for
  // "reset when a value changes": no effect, no extra paint.)
  if (pathname !== seen) {
    setSeen(pathname);
    setStep(step + 1);
  }
  return <PageFade step={step}>{children}</PageFade>;
}
