/**
 * Small checks on the order and uniqueness of lists, shared by the page schemas. The shape enforces only the
 * orders that follow from a fixed rule (tickets by number, shelves by status, build logs newest first); how
 * the Timeline, the teaser and the trip cards are ordered is the pipeline's job and is not checked here.
 */

/** True when no value appears twice. */
export function allUnique(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

/** True when each value is strictly greater than the one before it. */
export function strictlyAscending(values: readonly number[]): boolean {
  return values.every((value, index) => index === 0 || value > (values[index - 1] as number));
}

/** True when dates written to the day (`2024-04-12`) run newest first (equal days may follow each other). */
export function newestFirst(dates: readonly string[]): boolean {
  return dates.every((date, index) => index === 0 || date <= (dates[index - 1] as string));
}
