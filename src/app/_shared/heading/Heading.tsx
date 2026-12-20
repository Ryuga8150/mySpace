import type { ReactNode } from 'react';

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A heading of a chosen level (clamped to 1 to 6), so a section can say how deep it sits. */
export function Heading({ level, children }: Readonly<{ level: number; children: ReactNode }>) {
  const clamped = Math.min(6, Math.max(1, Math.round(level)));
  const Tag = `h${clamped}` as `h${HeadingLevel}`;
  return <Tag>{children}</Tag>;
}
