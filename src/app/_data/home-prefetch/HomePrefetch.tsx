'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { PREFETCH_ROUTES, browserPrefetchEnv, schedulePrefetch } from '../prefetch.ts';

/**
 * The D-142 trigger. Rendered on Home only; renders nothing. After Home's `load` it prefetches the four
 * other sections (see prefetch.ts). Once it has fired it never runs again in this tab, so coming back to Home
 * doesn't repeat it.
 */
let fired = false;

export function HomePrefetch() {
  const router = useRouter();
  useEffect(() => {
    if (fired) return;
    return schedulePrefetch(
      PREFETCH_ROUTES,
      (route) => router.prefetch(route),
      browserPrefetchEnv(),
      () => {
        fired = true;
      },
    );
  }, [router]);
  return null;
}
