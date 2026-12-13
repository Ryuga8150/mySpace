import type { DateOrRange } from '@/contract/shared/dates.ts';
import type { PROJECT_STATUSES } from '@/contract/entries/project.ts';
import type {
  TICKET_PRIORITIES,
  TICKET_QUESTS,
  TICKET_STATUSES,
} from '@/contract/entries/ticket.ts';

/**
 * Plain-text formatting for the skeleton. Dates stay as the contract's text (`2024`, `2024-03`,
 * `2024-04-12`); a range reads `start to end` (the end may be `now`). M2 styles and may refine this.
 */

export function formatDate(value: DateOrRange): string {
  return typeof value === 'string' ? value : `${value.start} to ${value.end}`;
}

export const STATUS_LABELS: Record<(typeof PROJECT_STATUSES)[number], string> = {
  'final-cut': 'Final cut',
  'rough-cut': 'Rough cut',
  'test-footage': 'Test footage',
  drawer: 'The drawer',
};

export const TICKET_STATUS_LABELS: Record<(typeof TICKET_STATUSES)[number], string> = {
  open: 'Open',
  'in-progress': 'In progress',
  closed: 'Closed',
  'never-closes': 'Never closes',
};

export const TICKET_QUEST_LABELS: Record<(typeof TICKET_QUESTS)[number], string> = {
  main: 'Main quest',
  side: 'Side quest',
};

export const TICKET_PRIORITY_LABELS: Record<(typeof TICKET_PRIORITIES)[number], string> = {
  high: 'High priority',
  medium: 'Medium priority',
  low: 'Low priority',
};

/** A ticket's number as shown: `#01`. */
export function ticketNumber(number: number): string {
  return `#${String(number).padStart(2, '0')}`;
}

/** The fixed slot shape of each kind of photo (D-080): one ratio per slot, never from content. */
export const PHOTO_RATIOS = {
  hero: '4 / 5',
  projectCover: '16 / 10',
  tripCover: '3 / 2',
  caseStudyCover: '16 / 9',
  diagram: '16 / 9',
  gallery: '4 / 3',
} as const;
