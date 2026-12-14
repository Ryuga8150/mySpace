import type { z } from 'zod';
import { ruleCheck } from './check.ts';

/** A record that carries temp markers. */
interface HasTemp {
  readonly temp: readonly string[];
}

/**
 * SAFE-TEMP-MARKER: a temp marker blocks publishing. `isPublic` says whether the record is part of the
 * published site: published entries always, and every block (blocks have no draft state, D-054).
 */
export function blockTempWhenPublic<T extends z.ZodType<HasTemp>>(
  schema: T,
  isPublic: (value: z.output<T>) => boolean,
): T {
  return ruleCheck(
    schema,
    'SAFE-TEMP-MARKER',
    'A temp marker blocks publishing. Replace the placeholder and clear the marker, or keep this as a draft.',
    (value) => !isPublic(value) || value.temp.length === 0,
    ['temp'],
  );
}
