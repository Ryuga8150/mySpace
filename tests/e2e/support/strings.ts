/**
 * Collects text out of a published page slice, so tests can check that what the data holds is on the page.
 * Titles and headlines are what a visitor reads first, so those are what the tests look for.
 */

const TEXT_KEYS = new Set(['title', 'headline', 'name', 'institution', 'company']);

/** Every string stored under a key such as `title` or `headline`, anywhere in `value`. */
export function textsOf(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) textsOf(item, found);
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (TEXT_KEYS.has(key) && typeof child === 'string' && child.trim() !== '') found.push(child);
      else textsOf(child, found);
    }
  }
  return found;
}

/** Whitespace squeezed, so text from different elements compares the same way the eye reads it. */
export const squeeze = (text: string): string => text.replace(/\s+/g, ' ').trim();
